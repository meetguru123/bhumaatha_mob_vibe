import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { AppliedCoupon, checkCoupon, CouponScope, fetchCouponOffers } from '../../services/api/coupons';
import { formatINR } from '../../utils/money';
import { PressableScale } from './PressableScale';

/**
 * Coupon code entry for event tickets and farm stays. The server checks the code; the
 * final discount is applied again on the server when the booking is made.
 */
export const CouponBox: React.FC<{
  scope: CouponScope;
  targetId: string;
  amount: number;
  value: AppliedCoupon | null;
  onChange: (c: AppliedCoupon | null) => void;
  disabled?: boolean;
}> = ({ scope, targetId, amount, value, onChange, disabled }) => {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const offersQ = useQuery({ queryKey: ['couponOffers', scope, targetId], queryFn: () => fetchCouponOffers(scope, targetId), staleTime: 5 * 60_000 });

  const apply = async (raw: string) => {
    const c = raw.trim().toUpperCase();
    if (!c || busy) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await checkCoupon(c, scope, targetId, amount));
      setCode('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // Re-check when the amount changes (more people, more rooms) so the discount stays right.
  const lastAmount = useRef(amount);
  useEffect(() => {
    if (!value || lastAmount.current === amount) return;
    lastAmount.current = amount;
    checkCoupon(value.code, scope, targetId, amount)
      .then(onChange)
      .catch(e => { onChange(null); setError((e as Error).message); });
  }, [amount, value, scope, targetId, onChange]);

  if (value) {
    return (
      <View style={[styles.applied]}>
        <Icon name="ticket-percent" size={22} color={Colors.primary} />
        <View style={styles.flex}>
          <Text style={styles.appliedTitle}>{t('cp.applied', { code: value.code })}</Text>
          <Text style={styles.appliedSub}>{t('cp.youSave', { amount: formatINR(value.discount) })}</Text>
        </View>
        {!disabled && (
          <PressableScale onPress={() => { onChange(null); setError(null); }} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.remove}>{t('cp.remove')}</Text>
          </PressableScale>
        )}
      </View>
    );
  }

  const offers = (offersQ.data ?? []).slice(0, 3);
  return (
    <View>
      <View style={[styles.row, !!error && styles.rowError]}>
        <Icon name="ticket-percent-outline" size={20} color={Colors.primary} />
        <TextInput
          value={code}
          onChangeText={s => { setCode(s.toUpperCase().replace(/[^A-Z0-9_-]/g, '')); setError(null); }}
          placeholder={t('cp.placeholder')}
          placeholderTextColor={Colors.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={30}
          editable={!disabled}
          onSubmitEditing={() => apply(code)}
          returnKeyType="done"
          style={styles.input}
          accessibilityLabel={t('cp.placeholder')}
        />
        <PressableScale onPress={() => apply(code)} disabled={!code || busy || disabled} accessibilityRole="button">
          {busy ? <ActivityIndicator size="small" color={Colors.primary} /> : <Text style={[styles.applyText, !code && styles.applyOff]}>{t('cp.apply')}</Text>}
        </PressableScale>
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
      {offers.length > 0 && !disabled && (
        <View style={styles.offers}>
          <Text style={styles.offersTitle}>{t('cp.offers')}</Text>
          {offers.map(o => (
            <PressableScale key={o.code} style={styles.offer} onPress={() => apply(o.code)} accessibilityRole="button">
              <Text style={styles.offerCode}>{o.code}</Text>
              <View style={styles.flex}>
                {!!o.title && <Text style={styles.offerTitle} numberOfLines={1}>{o.title}</Text>}
                {!!o.description && <Text style={styles.offerDesc} numberOfLines={1}>{o.description}</Text>}
              </View>
              <Text style={styles.applyText}>{t('cp.apply')}</Text>
            </PressableScale>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm,
    paddingHorizontal: 12, minHeight: 48, backgroundColor: Colors.surface,
  },
  rowError: { borderColor: Colors.error },
  input: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, letterSpacing: 1, paddingVertical: 10 },
  applyText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primary, paddingHorizontal: 4 },
  applyOff: { color: Colors.textMuted },
  error: { color: Colors.error, fontSize: FontSize.sm, marginTop: 6 },
  applied: {
    flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: Radius.sm, padding: 12,
    backgroundColor: Colors.primaryLight, borderWidth: 1, borderColor: `${Colors.primary}40`, borderStyle: 'dashed',
  },
  appliedTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.primaryDark },
  appliedSub: { fontSize: FontSize.sm, color: Colors.primary, marginTop: 2 },
  remove: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.error },
  offers: { marginTop: Spacing.sm, gap: 6 },
  offersTitle: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6 },
  offer: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: Radius.sm,
    borderWidth: 1, borderColor: Colors.border, borderStyle: 'dashed',
  },
  offerCode: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.primaryDark, letterSpacing: 0.8 },
  offerTitle: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textMain },
  offerDesc: { fontSize: FontSize.xs, color: Colors.textSecondary },
});
