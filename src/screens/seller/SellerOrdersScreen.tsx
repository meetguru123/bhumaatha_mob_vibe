import React, { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { Field, TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { Notice, PrimaryButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { fetchSellerOrders, updateSellerOrder } from '../../services/shop/api';
import { SellerOrder, ShipmentStatus } from '../../services/shop/types';
import { formatINR } from '../../utils/money';

type Props = NativeStackScreenProps<AppStackParams, 'SellerOrders'>;
type Tab = 'new' | 'active' | 'shipped' | 'done';
const TAB_STATUS: Record<Tab, ShipmentStatus[]> = { new: ['pending'], active: ['accepted', 'packed'], shipped: ['shipped'], done: ['delivered', 'cancelled'] };

export const SellerOrdersScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>(route.params?.tab ?? 'new');
  const q = useQuery({ queryKey: ['seller', 'orders', 'all'], queryFn: () => fetchSellerOrders() });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [shipFor, setShipFor] = useState<SellerOrder | null>(null);
  const [cancelFor, setCancelFor] = useState<SellerOrder | null>(null);
  const [courier, setCourier] = useState('');
  const [trackingNo, setTrackingNo] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [reason, setReason] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { new: 0, active: 0, shipped: 0, done: 0 };
    for (const o of q.data ?? []) for (const k of Object.keys(TAB_STATUS) as Tab[]) if (TAB_STATUS[k].includes(o.status)) c[k]++;
    return c;
  }, [q.data]);
  const list = (q.data ?? []).filter(o => TAB_STATUS[tab].includes(o.status));

  const move = async (o: SellerOrder, input: Parameters<typeof updateSellerOrder>[1]) => {
    setBusyId(o.id);
    setModalError(null);
    try {
      await updateSellerOrder(o.id, input);
      await q.refetch();
      qc.invalidateQueries({ queryKey: ['seller', 'me'] });
      setShipFor(null);
      setCancelFor(null);
      return true;
    } catch (e) {
      if (shipFor || cancelFor) setModalError((e as Error).message); else toast.error((e as Error).message);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const action = (o: SellerOrder) => {
    switch (o.status) {
      case 'pending': return <PrimaryButton label={t('shop.seller.order.accept')} icon="check" onPress={() => move(o, { status: 'accepted' })} busy={busyId === o.id} style={styles.flex} />;
      case 'accepted': return <PrimaryButton label={t('shop.seller.order.pack')} icon="package-variant-closed" onPress={() => move(o, { status: 'packed' })} busy={busyId === o.id} style={styles.flex} />;
      case 'packed': return <PrimaryButton label={t('shop.seller.order.ship')} icon="truck-fast-outline" onPress={() => { setCourier(''); setTrackingNo(''); setTrackingUrl(''); setModalError(null); setShipFor(o); }} style={styles.flex} />;
      case 'shipped': return <PrimaryButton label={t('shop.seller.order.deliver')} icon="home-check-outline" variant="outline" onPress={() => move(o, { status: 'delivered' })} busy={busyId === o.id} style={styles.flex} />;
      default: return null;
    }
  };

  return (
    <View style={styles.root}>
      <TopBar title={t('shop.seller.orders')} onBack={() => navigation.goBack()} />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {(Object.keys(TAB_STATUS) as Tab[]).map(k => (
            <PressableScale key={k} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}>
              <Text style={[styles.tabText, tab === k && styles.tabTextOn]}>{t(`shop.seller.order.tabs.${k}`)}</Text>
              {counts[k] > 0 && <View style={[styles.count, tab === k && styles.countOn]}><Text style={[styles.countText, tab === k && styles.countTextOn]}>{counts[k]}</Text></View>}
            </PressableScale>
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={list}
        keyExtractor={o => o.id}
        contentContainerStyle={[styles.pad, { paddingBottom: 40 + insets.bottom }]}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={Colors.primary} colors={[Colors.primary]} />}
        ListEmptyComponent={q.isLoading
          ? <View>{[0, 1].map(i => <SkeletonBox key={i} width="100%" height={180} borderRadius={Radius.md} style={styles.mb} />)}</View>
          : <Text style={styles.empty}>{q.isError ? (q.error as Error).message : t('shop.seller.order.empty')}</Text>}
        renderItem={({ item: o }) => (
          <View style={styles.card}>
            <View style={styles.head}>
              <Text style={styles.orderNo}>#{o.order_display_id}</Text>
              {o.status === 'pending' && <Text style={styles.newBadge}>{t('shop.seller.order.newBadge')}</Text>}
              <Text style={styles.date}>{new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
            </View>
            <Text style={styles.ship}>{t('shop.seller.order.shipTo', { city: o.shipping_city ?? '', pin: o.shipping_pincode ?? '' })}{o.customer_name ? ` · ${o.customer_name}` : ''}</Text>
            {o.items.map(i => (
              <View key={i.line_item_id} style={styles.item}>
                <SmartImage uri={i.thumbnail ?? undefined} style={styles.thumb} />
                <Text style={styles.itemTitle} numberOfLines={2}>{i.title} · {i.variant_title}</Text>
                <Text style={styles.qty}>× {i.quantity}</Text>
              </View>
            ))}
            <View style={styles.earn}>
              <Text style={styles.earnText}>{t('shop.seller.order.youEarn', { amount: formatINR(o.payout_amount) })}</Text>
              <Text style={styles.fee}>{t('shop.seller.order.commission', { amount: formatINR(o.commission_amount), rate: o.commission_rate })}</Text>
            </View>
            {(o.courier || o.tracking_number) && (
              <Text style={styles.track}>🚚 {[o.courier, o.tracking_number].filter(Boolean).join(' · ')}</Text>
            )}
            {o.status === 'cancelled' && !!o.cancel_reason && <Notice tone="error" text={o.cancel_reason} style={styles.mtSm} />}
            {!['shipped', 'delivered', 'cancelled'].includes(o.status) ? (
              <View style={styles.actions}>
                {action(o)}
                <PressableScale style={styles.cancelBtn} onPress={() => { setReason(''); setModalError(null); setCancelFor(o); }} accessibilityLabel={t('shop.seller.order.cancel')}>
                  <Icon name="close" size={20} color={Colors.error} />
                </PressableScale>
              </View>
            ) : o.status === 'shipped' ? <View style={styles.actions}>{action(o)}</View> : null}
          </View>
        )}
      />

      <Modal visible={!!shipFor} transparent animationType="slide" onRequestClose={() => setShipFor(null)} statusBarTranslucent>
        <KeyboardAvoidingView style={styles.sheetWrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.sheetTitle}>{t('shop.seller.order.shipTitle')}</Text>
            <Field label={t('shop.seller.order.courier')} placeholder={t('shop.seller.order.courierPh')} value={courier} onChangeText={setCourier} />
            <Field label={t('shop.seller.order.trackingNo')} value={trackingNo} onChangeText={setTrackingNo} autoCapitalize="characters" />
            <Field label={t('shop.seller.order.trackingUrl')} value={trackingUrl} onChangeText={setTrackingUrl} autoCapitalize="none" keyboardType="url" />
            {!!modalError && <Notice tone="error" text={modalError} style={styles.mtSm} />}
            <View style={styles.sheetActions}>
              <PrimaryButton label={t('common.cancel', { defaultValue: 'Cancel' })} variant="outline" onPress={() => setShipFor(null)} style={styles.flex} />
              <PrimaryButton label={t('shop.seller.order.ship')} icon="truck-fast-outline" busy={busyId === shipFor?.id} style={styles.flex}
                onPress={() => shipFor && move(shipFor, { status: 'shipped', courier: courier.trim() || undefined, tracking_number: trackingNo.trim() || undefined, tracking_url: trackingUrl.trim() || undefined })} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={!!cancelFor} transparent animationType="slide" onRequestClose={() => setCancelFor(null)} statusBarTranslucent>
        <KeyboardAvoidingView style={styles.sheetWrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.sheetTitle}>{t('shop.seller.order.cancelTitle')}</Text>
            <Notice tone="warn" text={t('shop.seller.order.cancelNote')} />
            <Field label={t('shop.seller.order.cancelReason')} placeholder={t('shop.seller.order.cancelReasonPh')} value={reason} onChangeText={setReason} multiline />
            {!!modalError && <Notice tone="error" text={modalError} style={styles.mtSm} />}
            <View style={styles.sheetActions}>
              <PrimaryButton label={t('shop.orders.cancelKeep')} variant="outline" onPress={() => setCancelFor(null)} style={styles.flex} />
              <PrimaryButton label={t('shop.seller.order.cancel')} busy={busyId === cancelFor?.id} disabled={!reason.trim()} style={[styles.flex, { backgroundColor: Colors.error }]}
                onPress={() => cancelFor && move(cancelFor, { status: 'cancelled', cancel_reason: reason.trim() })} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { paddingHorizontal: Spacing.lg },
  mb: { marginBottom: 12 },
  mtSm: { marginTop: 10 },
  tabs: { paddingHorizontal: Spacing.lg, gap: 8, paddingBottom: 12 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  tabOn: { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  tabText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textSecondary },
  tabTextOn: { color: '#fff' },
  count: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  countOn: { backgroundColor: Colors.lime },
  countText: { fontSize: 11, fontWeight: '900', color: Colors.primaryDark },
  countTextOn: { color: Colors.primaryDark },
  empty: { textAlign: 'center', color: Colors.textMuted, padding: Spacing.xl, fontSize: FontSize.md },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 16, marginBottom: 12, ...Shadow.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  orderNo: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain },
  newBadge: { fontSize: 11, fontWeight: '900', color: Colors.primaryDark, backgroundColor: Colors.accent, paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.full, overflow: 'hidden' },
  date: { marginLeft: 'auto', fontSize: 12, color: Colors.textMuted },
  ship: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  thumb: { width: 44, height: 44, borderRadius: 10, overflow: 'hidden' },
  itemTitle: { flex: 1, fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMain },
  qty: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  earn: { marginTop: 12, padding: 10, borderRadius: Radius.sm, backgroundColor: '#E3F6EA' },
  earnText: { fontSize: FontSize.md, fontWeight: '900', color: Colors.success },
  fee: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  track: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 10, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  cancelBtn: { width: 54, height: 54, borderRadius: Radius.md, borderWidth: 1.5, borderColor: '#F5C2C4', alignItems: 'center', justifyContent: 'center' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(6,24,16,0.5)' },
  sheet: { backgroundColor: Colors.background, borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg, padding: Spacing.lg },
  sheetTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, marginBottom: 6 },
  sheetActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
});
