import RazorpayCheckout from 'react-native-razorpay';
import { Colors } from '../constants/theme';
import { PaymentSession } from '../services/shop/types';

export type RazorpayResult =
  | { ok: true; paymentId: string; orderId: string; signature: string }
  | { ok: false; cancelled: boolean; message: string };

/**
 * Opens Razorpay's native checkout (UPI, cards, netbanking, wallets) for the Razorpay order the
 * backend created. The backend later re-checks the payment with Razorpay before placing the order,
 * so nothing here is trusted on its own.
 */
export async function payWithRazorpay(
  session: PaymentSession,
  prefill: { name?: string; email?: string; contact?: string },
  description: string,
): Promise<RazorpayResult> {
  const d = session.data;
  if (!d.key_id || !d.razorpay_order_id) {
    return { ok: false, cancelled: false, message: 'Payment could not be started. Please try again.' };
  }
  try {
    const res = await RazorpayCheckout.open({
      key: d.key_id,
      order_id: d.razorpay_order_id,
      amount: String(d.amount_in_minor ?? ''),
      currency: (d.currency_code ?? 'inr').toUpperCase(),
      name: d.merchant_name ?? 'BHUMAATHA',
      description,
      prefill: {
        name: prefill.name ?? '',
        // Placeholder emails for phone-only accounts are not real; let Razorpay ask instead.
        email: prefill.email && !prefill.email.endsWith('@phone.bhumata.app') ? prefill.email : '',
        contact: prefill.contact ?? '',
      },
      notes: { session_id: d.session_id ?? '' },
      theme: { color: Colors.primary },
    });
    return { ok: true, paymentId: res.razorpay_payment_id, orderId: res.razorpay_order_id, signature: res.razorpay_signature };
  } catch (e) {
    const err = e as { code?: number; description?: string; error?: { description?: string; reason?: string } };
    // code 0 / "payment_cancelled" = the customer closed the sheet.
    const cancelled = err.code === 0 || err.error?.reason === 'payment_cancelled' || /cancel/i.test(err.description ?? '');
    let message = err.error?.description ?? err.description ?? 'Payment failed. No money was taken.';
    try { message = JSON.parse(message).error?.description ?? message; } catch { /* plain text */ }
    return { ok: false, cancelled, message };
  }
}

/** Opens Razorpay checkout for an order created by our own server (farm stays). */
export async function openRazorpayOrder(o: {
  keyId: string; orderId: string; amountPaise: number; description: string;
  prefill: { name?: string; contact?: string };
}): Promise<RazorpayResult> {
  try {
    const res = await RazorpayCheckout.open({
      key: o.keyId,
      order_id: o.orderId,
      amount: String(o.amountPaise),
      currency: 'INR',
      name: 'BHUMAATHA',
      description: o.description,
      prefill: { name: o.prefill.name ?? '', email: '', contact: o.prefill.contact ?? '' },
      theme: { color: Colors.primary },
    });
    return { ok: true, paymentId: res.razorpay_payment_id, orderId: res.razorpay_order_id, signature: res.razorpay_signature };
  } catch (e) {
    const err = e as { code?: number; description?: string; error?: { description?: string; reason?: string } };
    const cancelled = err.code === 0 || err.error?.reason === 'payment_cancelled' || /cancel/i.test(err.description ?? '');
    let message = err.error?.description ?? err.description ?? 'Payment failed. No money was taken.';
    try { message = JSON.parse(message).error?.description ?? message; } catch { /* plain text */ }
    return { ok: false, cancelled, message };
  }
}
