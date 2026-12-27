import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { PressableScale } from '../common/PressableScale';
import { formatINR } from '../../utils/money';

/** ₹399  ~~₹450~~  11% off */
export const PriceTag: React.FC<{ price: number | null; mrp?: number | null; size?: 'sm' | 'md' | 'lg'; style?: StyleProp<ViewStyle> }> = ({ price, mrp, size = 'md', style }) => {
  const { t } = useTranslation();
  const off = price && mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const fs = size === 'lg' ? FontSize.xxl : size === 'sm' ? FontSize.md : FontSize.lg;
  return (
    <View style={[styles.priceRow, style]}>
      <Text style={[styles.price, { fontSize: fs }]}>{formatINR(price)}</Text>
      {off > 0 && (
        <>
          <Text style={[styles.mrp, size === 'lg' && { fontSize: FontSize.md }]}>{formatINR(mrp ?? null)}</Text>
          <Text style={[styles.off, size === 'lg' && { fontSize: FontSize.md }]}>{t('shop.off', { n: off })}</Text>
        </>
      )}
    </View>
  );
};

export const Stars: React.FC<{ value: number; size?: number; count?: number }> = ({ value, size = 13, count }) => (
  <View style={styles.starsRow}>
    {[1, 2, 3, 4, 5].map(i => (
      <Icon key={i} size={size} color={Colors.accent} name={value >= i ? 'star' : value >= i - 0.5 ? 'star-half-full' : 'star-outline'} />
    ))}
    {count !== undefined && <Text style={[styles.starCount, { fontSize: size - 1 }]}>({count})</Text>}
  </View>
);

/** – 2 + stepper. Shows a spinner while the cart updates. */
export const QtyStepper: React.FC<{ value: number; onChange: (n: number) => void; max?: number | null; busy?: boolean; compact?: boolean }> = ({ value, onChange, max, busy, compact }) => {
  const atMax = max !== null && max !== undefined && value >= max;
  return (
    <View style={[styles.stepper, compact && styles.stepperCompact]}>
      <PressableScale onPress={() => onChange(value - 1)} disabled={busy} style={styles.stepBtn} hitSlop={8} accessibilityLabel="−">
        <Icon name={value <= 1 ? 'trash-can-outline' : 'minus'} size={compact ? 16 : 18} color="#fff" />
      </PressableScale>
      <View style={styles.stepValue}>
        {busy ? <ActivityIndicator size="small" color="#fff" /> : <Text style={[styles.stepText, compact && { fontSize: FontSize.sm }]}>{value}</Text>}
      </View>
      <PressableScale onPress={() => onChange(value + 1)} disabled={busy || atMax} style={[styles.stepBtn, atMax && { opacity: 0.4 }]} hitSlop={8} accessibilityLabel="+">
        <Icon name="plus" size={compact ? 16 : 18} color="#fff" />
      </PressableScale>
    </View>
  );
};

/** Header cart button with a count badge. */
export const CartButton: React.FC<{ count: number; onPress: () => void; light?: boolean }> = ({ count, onPress, light }) => {
  const { t } = useTranslation();
  return (
    <PressableScale onPress={onPress} style={[styles.cartBtn, light && styles.cartBtnLight]} accessibilityLabel={t('shop.cart.title')}>
      <Icon name="basket-outline" size={22} color={Colors.primaryDark} />
      {count > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
        </View>
      )}
    </PressableScale>
  );
};

export const PrimaryButton: React.FC<{ label: string; onPress: () => void; icon?: string; busy?: boolean; disabled?: boolean; variant?: 'solid' | 'outline' | 'sun'; style?: StyleProp<ViewStyle> }> = ({ label, onPress, icon, busy, disabled, variant = 'solid', style }) => (
  <PressableScale
    onPress={onPress}
    disabled={busy || disabled}
    style={[styles.btn, variant === 'outline' && styles.btnOutline, variant === 'sun' && styles.btnSun, (disabled && !busy) && styles.btnDisabled, style]}
    accessibilityRole="button"
    accessibilityState={{ disabled: !!disabled, busy: !!busy }}>
    {busy ? (
      <ActivityIndicator color={variant === 'outline' ? Colors.primary : variant === 'sun' ? Colors.primaryDark : '#fff'} />
    ) : (
      <>
        {icon && <Icon name={icon} size={20} color={variant === 'outline' ? Colors.primary : variant === 'sun' ? Colors.primaryDark : '#fff'} />}
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.btnText, variant === 'outline' && { color: Colors.primary }, variant === 'sun' && { color: Colors.primaryDark }]}>{label}</Text>
      </>
    )}
  </PressableScale>
);

export const Notice: React.FC<{ tone?: 'info' | 'warn' | 'error' | 'success'; icon?: string; text: string; style?: StyleProp<ViewStyle> }> = ({ tone = 'info', icon, text, style }) => {
  const c = { info: ['#E8F4FD', '#1C6FB8', 'information-outline'], warn: ['#FFF4E0', '#A66300', 'alert-outline'], error: ['#FDE8E8', Colors.error, 'alert-circle-outline'], success: ['#E3F6EA', Colors.success, 'check-circle-outline'] }[tone];
  return (
    <View style={[styles.notice, { backgroundColor: c[0] }, style]}>
      <Icon name={icon ?? c[2]} size={18} color={c[1]} />
      <Text style={[styles.noticeText, { color: c[1] }]}>{text}</Text>
    </View>
  );
};

/** Sticky bottom action bar for detail / cart / checkout screens. */
export const BottomBar: React.FC<{ children: React.ReactNode; bottomInset: number }> = ({ children, bottomInset }) => (
  <View style={[styles.bottomBar, { paddingBottom: Math.max(bottomInset, 12) + 4 }]}>{children}</View>
);

export const Row: React.FC<{ label: string; value: string; strong?: boolean; tone?: 'green' | 'muted' }> = ({ label, value, strong, tone }) => (
  <View style={styles.row}>
    <Text style={[styles.rowLabel, strong && styles.rowStrong]}>{label}</Text>
    <Text style={[styles.rowValue, strong && styles.rowStrong, tone === 'green' && { color: Colors.success }, tone === 'muted' && { color: Colors.textMuted }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 },
  price: { fontWeight: '900', color: Colors.textMain, letterSpacing: -0.3 },
  mrp: { fontSize: FontSize.sm, color: Colors.textMuted, textDecorationLine: 'line-through' },
  off: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.success },
  starsRow: { flexDirection: 'row', alignItems: 'center', gap: 1 },
  starCount: { color: Colors.textMuted, marginLeft: 4, fontWeight: '600' },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.primary, borderRadius: Radius.sm, height: 44, overflow: 'hidden' },
  stepperCompact: { height: 36 },
  stepBtn: { width: 40, height: '100%', alignItems: 'center', justifyContent: 'center' },
  stepValue: { minWidth: 28, alignItems: 'center' },
  stepText: { color: '#fff', fontWeight: '900', fontSize: FontSize.md },
  cartBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  cartBtnLight: { backgroundColor: 'rgba(255,255,255,0.92)' },
  badge: { position: 'absolute', top: -2, right: -2, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.surface },
  badgeText: { fontSize: 10, fontWeight: '900', color: Colors.primaryDark },
  btn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', height: 54, borderRadius: Radius.md, backgroundColor: Colors.primary, paddingHorizontal: Spacing.lg },
  btnOutline: { backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.primary },
  btnSun: { backgroundColor: Colors.accent },
  btnDisabled: { opacity: 0.45 },
  btnText: { color: '#fff', fontSize: FontSize.md, fontWeight: '900' },
  notice: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 12, borderRadius: Radius.sm },
  noticeText: { flex: 1, fontSize: FontSize.sm, lineHeight: 19, fontWeight: '600' },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 12, alignItems: 'center', paddingHorizontal: Spacing.lg, paddingTop: 12, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border, ...Shadow.lg },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  rowLabel: { fontSize: FontSize.md, color: Colors.textSecondary },
  rowValue: { fontSize: FontSize.md, color: Colors.textMain, fontWeight: '700' },
  rowStrong: { fontWeight: '900', color: Colors.textMain, fontSize: FontSize.lg },
});
