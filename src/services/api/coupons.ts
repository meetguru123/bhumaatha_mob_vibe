import { supabase } from '../../lib/supabase';

export type CouponScope = 'events' | 'stays';
export interface AppliedCoupon { code: string; discount: number; title: string | null }
export interface CouponOffer { code: string; title: string | null; description: string | null }

/** Checks a code for this event / stay and amount. Throws a readable message if it can't be used. */
export const checkCoupon = async (code: string, scope: CouponScope, targetId: string, amount: number): Promise<AppliedCoupon> => {
  const { data, error } = await supabase.rpc('check_coupon', { p_code: code.trim(), p_scope: scope, p_target: targetId, p_amount: amount });
  if (error) throw new Error(error.message);
  const r = (data as { code: string; discount: number; title: string | null }[])[0];
  if (!r) throw new Error('This coupon code is not valid');
  return { code: r.code, discount: Number(r.discount), title: r.title };
};

/** Listed offers that apply to this event / stay. */
export const fetchCouponOffers = async (scope: CouponScope, targetId: string): Promise<CouponOffer[]> => {
  const col = scope === 'events' ? 'event_id' : 'stay_id';
  const { data, error } = await supabase
    .from('coupons')
    .select('code, title, description')
    .eq('scope', scope)
    .or(`${col}.is.null,${col}.eq.${targetId}`)
    .limit(5);
  if (error) return [];
  return (data ?? []) as CouponOffer[];
};
