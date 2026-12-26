import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Colors, FontSize, Radius } from '../../constants/theme';
import { PressableScale } from '../common/PressableScale';
import { checkPincode } from '../../services/shop/api';
import { PincodeInfo } from '../../services/shop/types';
import { useShopStore } from '../../store/useShopStore';

/** "Check delivery" box: remembers the PIN and shows the delivery estimate. */
export const PincodeCheck: React.FC = () => {
  const { t, i18n } = useTranslation();
  const saved = useShopStore(s => s.pincode);
  const setPincode = useShopStore(s => s.setPincode);
  const [editing, setEditing] = useState(!saved);
  const [text, setText] = useState(saved ?? '');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<PincodeInfo | null>(null);

  const check = async (pin = text) => {
    if (!/^[1-9][0-9]{5}$/.test(pin)) {
      setInfo({ pincode: pin, valid: false, serviceable: false, message: t('shop.address.invalidPin') });
      return;
    }
    setBusy(true);
    try {
      const res = await checkPincode(pin);
      setInfo(res);
      if (res.valid) {
        setPincode(pin, res.city ? `${res.city} ${pin}` : pin);
        setEditing(false);
      }
    } catch (e) {
      setInfo({ pincode: pin, valid: false, serviceable: false, message: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  // Show the estimate for a remembered PIN without making the user tap again.
  React.useEffect(() => {
    if (saved && !info) check(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  const date = info?.deliver_by
    ? new Date(info.deliver_by).toLocaleDateString(i18n.language === 'en' ? 'en-IN' : `${i18n.language}-IN`, { weekday: 'short', day: 'numeric', month: 'short' })
    : null;

  return (
    <View style={styles.box}>
      <Text style={styles.title}>{t('shop.checkDelivery')}</Text>
      {editing ? (
        <View style={styles.row}>
          <Icon name="map-marker-outline" size={20} color={Colors.primary} />
          <TextInput
            value={text}
            onChangeText={v => setText(v.replace(/\D/g, '').slice(0, 6))}
            placeholder={t('shop.enterPincode')}
            placeholderTextColor={Colors.textMuted}
            keyboardType="number-pad"
            maxLength={6}
            style={styles.input}
            onSubmitEditing={() => check()}
            returnKeyType="done"
          />
          <PressableScale onPress={() => check()} disabled={busy} hitSlop={8}>
            {busy ? <ActivityIndicator color={Colors.primary} /> : <Text style={styles.action}>{t('shop.check')}</Text>}
          </PressableScale>
        </View>
      ) : (
        <View style={styles.row}>
          <Icon name="map-marker-check" size={20} color={Colors.success} />
          <Text style={styles.pin} numberOfLines={1}>{useShopStore.getState().pincodeLabel ?? saved}</Text>
          <PressableScale onPress={() => setEditing(true)} hitSlop={8}><Text style={styles.action}>{t('shop.change')}</Text></PressableScale>
        </View>
      )}
      {info && (
        <View style={styles.result}>
          <Icon name={info.serviceable ? 'truck-check-outline' : 'alert-circle-outline'} size={18} color={info.serviceable ? Colors.success : Colors.error} />
          <Text style={[styles.resultText, !info.serviceable && { color: Colors.error }]}>
            {info.serviceable && date ? `${t('shop.deliveryBy', { date })} · ` : ''}{info.serviceable ? info.message : info.valid ? t('shop.notServiceable') : info.message}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 14, borderWidth: 1, borderColor: Colors.border, marginTop: 8 },
  title: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.textMain, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, borderRadius: Radius.sm, backgroundColor: Colors.surfaceSecondary, paddingHorizontal: 12 },
  input: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, padding: 0, letterSpacing: 2, fontWeight: '700' },
  pin: { flex: 1, fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  action: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.primary },
  result: { flexDirection: 'row', gap: 8, marginTop: 10, alignItems: 'flex-start' },
  resultText: { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 19 },
});
