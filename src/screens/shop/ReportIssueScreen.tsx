import React, { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { BottomBar, Notice, PrimaryButton, QtyStepper } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { reportOrderIssue } from '../../services/shop/api';
import { IssueReason } from '../../services/shop/types';
import { pickAndUploadPhotos } from '../../lib/upload';
import { formatINR } from '../../utils/money';

const REASONS: { key: IssueReason; icon: string }[] = [
  { key: 'damaged', icon: 'glass-fragile' },
  { key: 'missing', icon: 'magnify-close' },
  { key: 'wrong_item', icon: 'swap-horizontal' },
  { key: 'quality', icon: 'emoticon-sad-outline' },
  { key: 'expired', icon: 'calendar-remove-outline' },
  { key: 'other', icon: 'dots-horizontal-circle-outline' },
];
const MAX_PHOTOS = 4;

/** "Something was wrong with my delivery": pick the items, say what happened, add photos. */
export const ReportIssueScreen: React.FC<NativeStackScreenProps<AppStackParams, 'ReportIssue'>> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { orderId, shipment, issues } = route.params;

  // Quantity already covered by earlier reports (that weren't rejected), per line.
  const claimed = useMemo(() => {
    const m = new Map<string, number>();
    for (const iss of issues.filter(i => i.status !== 'rejected')) for (const it of iss.items) m.set(it.line_item_id, (m.get(it.line_item_id) ?? 0) + it.quantity);
    return m;
  }, [issues]);
  const lines = shipment.items
    .map(i => ({ ...i, left: i.quantity - (claimed.get(i.line_item_id) ?? 0) }))
    .filter(i => i.left > 0);

  const [picked, setPicked] = useState<Record<string, number>>(() => (lines.length === 1 ? { [lines[0].line_item_id]: lines[0].left } : {}));
  const [reason, setReason] = useState<IssueReason | null>(null);
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);

  const refund = lines.reduce((sum, l) => sum + (picked[l.line_item_id] ? (l.total / l.quantity) * picked[l.line_item_id] : 0), 0);

  const toggle = (id: string, left: number) =>
    setPicked(p => {
      const next = { ...p };
      if (next[id]) delete next[id];
      else next[id] = left;
      return next;
    });

  const addPhotos = async () => {
    setUploading(true);
    try {
      const urls = await pickAndUploadPhotos('order-issues', MAX_PHOTOS - photos.length);
      setPhotos(p => [...p, ...urls].slice(0, MAX_PHOTOS));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    const items = Object.entries(picked).map(([line_item_id, quantity]) => ({ line_item_id, quantity }));
    if (!items.length) return toast.error(t('shop.issue.pickItems'));
    if (!reason) return toast.error(t('shop.issue.pickReason'));
    setSending(true);
    try {
      await reportOrderIssue(orderId, { seller_order_id: shipment.id, reason, description: description.trim() || undefined, photos, items });
      await qc.invalidateQueries({ queryKey: ['shop', 'issues', orderId] });
      toast.success(t('shop.issue.sent'));
      navigation.goBack();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.root}>
      <TopBar title={t('shop.issue.title')} subtitle={shipment.farm.name} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.pad, { paddingBottom: 120 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.h}>{t('shop.issue.which')}</Text>
        <View style={styles.card}>
          {lines.map((l, idx) => {
            const on = !!picked[l.line_item_id];
            return (
              <PressableScale key={l.line_item_id} style={[styles.itemRow, idx > 0 && styles.itemBorder]} onPress={() => toggle(l.line_item_id, l.left)}
                accessibilityRole="checkbox" accessibilityState={{ checked: on }} to={0.99}>
                <Icon name={on ? 'checkbox-marked' : 'checkbox-blank-outline'} size={24} color={on ? Colors.primary : Colors.textMuted} />
                <SmartImage uri={l.thumbnail ?? undefined} style={styles.thumb} />
                <View style={styles.flex}>
                  <Text style={styles.itemTitle} numberOfLines={2}>{l.title}</Text>
                  <Text style={styles.muted}>{l.variant_title} × {l.left}</Text>
                </View>
                {on && l.left > 1 && (
                  <QtyStepper compact value={picked[l.line_item_id]} max={l.left}
                    onChange={n => setPicked(p => (n < 1 ? (({ [l.line_item_id]: _, ...rest }) => rest)(p) : { ...p, [l.line_item_id]: n }))} />
                )}
              </PressableScale>
            );
          })}
        </View>

        <Text style={styles.h}>{t('shop.issue.what')}</Text>
        <View style={styles.reasons}>
          {REASONS.map(r => {
            const on = reason === r.key;
            return (
              <PressableScale key={r.key} style={[styles.reason, on && styles.reasonOn]} onPress={() => setReason(r.key)} accessibilityRole="radio" accessibilityState={{ selected: on }}>
                <Icon name={r.icon} size={20} color={on ? '#fff' : Colors.primaryDark} />
                <Text style={[styles.reasonText, on && styles.reasonTextOn]}>{t(`shop.issue.reasons.${r.key}`)}</Text>
              </PressableScale>
            );
          })}
        </View>

        <Text style={styles.h}>{t('shop.issue.describe')}</Text>
        <TextInput value={description} onChangeText={setDescription} placeholder={t('shop.issue.describePh')} placeholderTextColor={Colors.textMuted}
          multiline maxLength={1000} style={styles.input} textAlignVertical="top" />

        <Text style={styles.h}>{t('shop.issue.photos')}</Text>
        <View style={styles.photos}>
          {photos.map(uri => (
            <View key={uri}>
              <SmartImage uri={uri} style={styles.photo} />
              <PressableScale style={styles.photoX} onPress={() => setPhotos(p => p.filter(x => x !== uri))} hitSlop={6}>
                <Icon name="close" size={14} color="#fff" />
              </PressableScale>
            </View>
          ))}
          {photos.length < MAX_PHOTOS && (
            <PressableScale style={[styles.photo, styles.addPhoto]} onPress={addPhotos} disabled={uploading}>
              {uploading ? <ActivityIndicator color={Colors.primary} /> : <Icon name="camera-plus-outline" size={26} color={Colors.primary} />}
              <Text style={styles.addPhotoText}>{t('shop.issue.addPhoto')}</Text>
            </PressableScale>
          )}
        </View>

        <Notice icon="information-outline" text={t('shop.issue.window')} style={styles.note} />
      </ScrollView>

      <BottomBar bottomInset={insets.bottom}>
        <Text style={[styles.flex, styles.refund]} numberOfLines={2}>{t('shop.issue.refundUpTo', { amount: formatINR(refund) })}</Text>
        <PrimaryButton label={t('shop.issue.submit')} icon="send" onPress={submit} busy={sending} disabled={uploading} style={styles.flex} />
      </BottomBar>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { paddingHorizontal: Spacing.lg },
  h: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain, marginTop: 18, marginBottom: 10 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, paddingHorizontal: 12, ...Shadow.sm },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  itemBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border },
  thumb: { width: 48, height: 48, borderRadius: 8, backgroundColor: Colors.primaryLight },
  itemTitle: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain },
  muted: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reason: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  reasonOn: { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  reasonText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textSecondary },
  reasonTextOn: { color: '#fff' },
  input: { minHeight: 96, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 12, fontSize: FontSize.md, color: Colors.textMain, borderWidth: 1, borderColor: Colors.border },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photo: { width: 78, height: 78, borderRadius: 10, backgroundColor: Colors.primaryLight },
  photoX: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  addPhoto: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.primary, gap: 2 },
  addPhotoText: { fontSize: 10, fontWeight: '800', color: Colors.primary },
  note: { marginTop: 18 },
  refund: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
});
