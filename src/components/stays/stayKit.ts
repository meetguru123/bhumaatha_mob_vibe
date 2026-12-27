import type { TFunction } from 'i18next';
import { Colors } from '../../constants/theme';
import type { BookingStatus, CancellationPreset, PaymentStatus } from '../../services/api/stays';

/** Amenity keys stored in the database, with their icons. Labels come from `st.am.<key>`. */
export const AMENITIES: { key: string; icon: string }[] = [
  { key: 'wifi', icon: 'wifi' },
  { key: 'parking', icon: 'parking' },
  { key: 'meals', icon: 'silverware-fork-knife' },
  { key: 'organic_food', icon: 'leaf' },
  { key: 'hot_water', icon: 'water-boiler' },
  { key: 'ac', icon: 'snowflake' },
  { key: 'fan', icon: 'fan' },
  { key: 'attached_bath', icon: 'shower' },
  { key: 'campfire', icon: 'campfire' },
  { key: 'farm_tour', icon: 'tractor' },
  { key: 'cow_milking', icon: 'cow' },
  { key: 'trekking', icon: 'hiking' },
  { key: 'kids_friendly', icon: 'human-male-child' },
  { key: 'pet_friendly', icon: 'paw' },
  { key: 'power_backup', icon: 'flash' },
  { key: 'swimming', icon: 'pool' },
];
export const amenityIcon = (k: string) => AMENITIES.find(a => a.key === k)?.icon ?? 'check-circle-outline';
export const amenityLabel = (t: TFunction, k: string) => t(`st.am.${k}`, { defaultValue: k.replace(/_/g, ' ') });

export const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/** Plain-language refund rules for each preset (must match stay_refund_pct in migration 016). */
export const policyLines = (t: TFunction, p: CancellationPreset): string[] =>
  p === 'flexible' ? [t('st.policy.flexible1'), t('st.policy.flexible2')]
    : p === 'strict' ? [t('st.policy.strict1'), t('st.policy.strict2'), t('st.policy.strict3')]
      : [t('st.policy.moderate1'), t('st.policy.moderate2'), t('st.policy.moderate3')];

export const STATUS_PILL: Record<BookingStatus, { icon: string; fg: string; bg: string }> = {
  pending: { icon: 'timer-sand', fg: Colors.warning, bg: '#FFF1DB' },
  confirmed: { icon: 'check-circle-outline', fg: Colors.primaryDark, bg: Colors.primaryLight },
  checked_in: { icon: 'home-account', fg: '#1C6FB8', bg: '#E8F4FD' },
  completed: { icon: 'check-decagram', fg: Colors.success, bg: '#DDF5E6' },
  cancelled: { icon: 'close-circle-outline', fg: Colors.error, bg: '#FDE4E4' },
  no_show: { icon: 'account-off-outline', fg: Colors.warning, bg: '#FFF1DB' },
  expired: { icon: 'timer-off-outline', fg: Colors.textMuted, bg: Colors.separator },
};

/** One line about money for a booking: paid, refund on its way, refunded… */
export const moneyLine = (t: TFunction, b: { status: BookingStatus; total: number; amountPaid: number; paymentStatus: PaymentStatus; refundAmount: number }) => {
  switch (b.paymentStatus) {
    case 'paid': return b.status === 'cancelled' ? t('st.money.noRefund', { amount: inr(b.amountPaid) }) : t('st.money.paid', { amount: inr(b.amountPaid) });
    case 'not_required': return t('st.money.free');
    case 'refund_pending': return t('st.money.refundPending', { amount: inr(b.refundAmount) });
    case 'refunded': return t('st.money.refunded', { amount: inr(b.refundAmount) });
    case 'partially_refunded': return t('st.money.refunded', { amount: inr(b.refundAmount) });
    default: return b.status === 'pending' ? t('st.money.unpaid', { amount: inr(b.total) }) : t('st.money.notCharged');
  }
};
