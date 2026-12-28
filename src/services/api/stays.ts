import { supabase } from '../../lib/supabase';
import { APP_API_URL } from '../../config/app';
import { openRazorpayOrder } from '../../lib/razorpay';

/**
 * Farm stays. Prices, free rooms, holds and refunds are decided by database functions
 * (migration 016); payments go through our server, which holds the Razorpay secret.
 */

export type CancellationPreset = 'flexible' | 'moderate' | 'strict';
export type BookingStatus = 'pending' | 'confirmed' | 'checked_in' | 'completed' | 'cancelled' | 'no_show' | 'expired';
export type PaymentStatus = 'unpaid' | 'paid' | 'not_required' | 'refund_pending' | 'refunded' | 'partially_refunded';

export interface Room {
  id: string;
  name: string;
  description: string;
  capacity: number;
  units: number;
  price: number;
  photos: string[];
  amenities: string[];
  active: boolean;
}

export interface Stay {
  id: string;
  name: string;
  description: string;
  cover?: string;
  photos: string[];
  /** Cover first, then the gallery, then room photos. */
  gallery: string[];
  /** Only the farm's own photos (cover first) — room photos are shown with each room. */
  farmPhotos: string[];
  address: string;
  lat?: number;
  lng?: number;
  amenities: string[];
  houseRules: string;
  checkInTime: string;
  checkOutTime: string;
  contactPhone: string | null;
  preset: CancellationPreset;
  farmId: string | null;
  farmName: string | null;
  ownerId: string | null;
  verified: boolean;
  active: boolean;
  rejectionReason: string | null;
  rooms: Room[];
  priceFrom: number;
  maxGuests: number;
}

const STAY_COLS =
  'id, name, description, cover_photo, photos, address, lat, long, amenities, house_rules, check_in_time, check_out_time, ' +
  'contact_phone, cancellation_preset, farm_id, owner_id, is_verified, is_active, rejection_reason, farms(name, address), ' +
  'stay_room_types(id, name, description, capacity, total_units, price_per_night, photos, amenities, is_active, created_at)';

type Row = Record<string, any>;

const toRoom = (r: Row): Room => ({
  id: r.id,
  name: r.name ?? '',
  description: r.description ?? '',
  capacity: r.capacity ?? 1,
  units: r.total_units ?? 1,
  price: Number(r.price_per_night ?? 0),
  photos: r.photos ?? [],
  amenities: r.amenities ?? [],
  active: r.is_active !== false,
});

function toStay(r: Row): Stay {
  const rooms = ((r.stay_room_types ?? []) as Row[])
    .sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? ''))
    .map(toRoom);
  const live = rooms.filter(x => x.active);
  const photos: string[] = r.photos ?? [];
  const cover: string | undefined = r.cover_photo ?? photos[0] ?? live.find(x => x.photos.length)?.photos[0];
  const gallery = Array.from(new Set([cover, ...photos, ...live.flatMap(x => x.photos)].filter(Boolean) as string[]));
  return {
    id: r.id,
    name: r.name ?? '',
    description: r.description ?? '',
    cover,
    photos,
    gallery,
    farmPhotos: Array.from(new Set([r.cover_photo, ...photos].filter(Boolean) as string[])),
    address: r.address ?? r.farms?.address ?? '',
    lat: r.lat ?? undefined,
    lng: r.long ?? undefined,
    amenities: r.amenities ?? [],
    houseRules: r.house_rules ?? '',
    checkInTime: r.check_in_time ?? '12:00',
    checkOutTime: r.check_out_time ?? '11:00',
    contactPhone: r.contact_phone ?? null,
    preset: (r.cancellation_preset ?? 'moderate') as CancellationPreset,
    farmId: r.farm_id ?? null,
    farmName: r.farms?.name ?? null,
    ownerId: r.owner_id ?? null,
    verified: !!r.is_verified,
    active: r.is_active !== false,
    rejectionReason: r.rejection_reason ?? null,
    rooms,
    priceFrom: live.length ? Math.min(...live.map(x => x.price)) : 0,
    maxGuests: live.reduce((n, x) => n + x.capacity * x.units, 0),
  };
}

const myUserId = async () => (await supabase.auth.getSession()).data.session?.user.id ?? null;

/** 'YYYY-MM-DD' for a local calendar day. */
export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseDay = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const fmtDay = (s: string) => parseDay(s).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
export const nightsBetween = (a: string, b: string) => Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 864e5);
export const fmtClock = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
};

// ── Browse ──────────────────────────────────────────────────────────────────
export const fetchStays = async (): Promise<Stay[]> => {
  const { data, error } = await supabase.from('farm_stays').select(STAY_COLS)
    .eq('is_verified', true).eq('is_active', true).order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as Row[]).map(toStay).filter(s => s.rooms.some(r => r.active));
};

export const fetchStay = async (id: string): Promise<Stay | null> => {
  const { data, error } = await supabase.from('farm_stays').select(STAY_COLS).eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toStay(data as Row) : null;
};

export interface Quote { nights: number; total: number; unitsLeft: number; minNights: number }
export const quoteStay = async (roomId: string, checkIn: string, checkOut: string, rooms: number): Promise<Quote> => {
  const { data, error } = await supabase.rpc('stay_quote', { p_room: roomId, p_in: checkIn, p_out: checkOut, p_rooms: rooms });
  if (error) throw new Error(error.message);
  const r = (data as Row[])[0];
  return { nights: r.nights, total: Number(r.total ?? 0), unitsLeft: r.units_left, minNights: r.min_nights };
};

// ── Book & pay ──────────────────────────────────────────────────────────────
export interface NewBooking { id: string; code: string; total: number; status: BookingStatus }

export const createStayBooking = async (p: {
  roomId: string; checkIn: string; checkOut: string; guests: number; rooms: number; name: string; phone: string; notes?: string; coupon?: string | null;
}): Promise<NewBooking> => {
  const { data, error } = await supabase.rpc('create_stay_booking', {
    p_room: p.roomId, p_in: p.checkIn, p_out: p.checkOut, p_guests: p.guests, p_rooms: p.rooms,
    p_name: p.name.trim(), p_phone: p.phone.trim(), p_notes: p.notes?.trim() || null,
    p_coupon: p.coupon ?? null,
  });
  if (error) throw new Error(error.message);
  const b = data as Row;
  return { id: b.id, code: b.booking_code, total: Number(b.total_price), status: b.status };
};

async function appApi<T>(path: string, body: unknown): Promise<T> {
  const token = (await supabase.auth.getSession()).data.session?.access_token;
  if (!token) throw new Error('Please sign in again.');
  let res: Response;
  try {
    res = await fetch(`${APP_API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach BHUMAATHA. Check your internet and try again.');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? 'Something went wrong. Please try again.');
  return json as T;
}

export type PayOutcome =
  | { kind: 'paid'; code: string }
  | { kind: 'refunded'; message: string }
  | { kind: 'closed' }
  | { kind: 'failed'; message: string };

/** Razorpay checkout for a pending booking, then server-side verification. */
export async function payForBooking(bookingId: string, description: string): Promise<PayOutcome> {
  const order = await appApi<{ key_id: string; order_id: string; amount: number; prefill: { name: string; contact: string } }>(
    '/api/app/stays/pay', { booking_id: bookingId });
  const res = await openRazorpayOrder({ keyId: order.key_id, orderId: order.order_id, amountPaise: order.amount, description, prefill: order.prefill });
  if (!res.ok) return res.cancelled ? { kind: 'closed' } : { kind: 'failed', message: res.message };
  const v = await appApi<{ booking: { status: BookingStatus; booking_code: string; payment_status: PaymentStatus } }>('/api/app/stays/verify', {
    booking_id: bookingId, razorpay_order_id: res.orderId, razorpay_payment_id: res.paymentId, razorpay_signature: res.signature,
  });
  if (v.booking.status === 'confirmed') return { kind: 'paid', code: v.booking.booking_code };
  return { kind: 'refunded', message: 'Sorry — the room was booked by someone else while you were paying. Your money is being refunded in full.' };
}

// ── My bookings ─────────────────────────────────────────────────────────────
export interface MyStayBooking {
  id: string;
  code: string;
  stayId: string;
  stayName: string;
  cover?: string;
  address: string;
  contactPhone: string | null;
  roomName: string;
  checkIn: string;
  checkOut: string;
  checkInTime: string;
  checkOutTime: string;
  nights: number;
  guests: number;
  rooms: number;
  total: number;
  amountPaid: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  holdExpiresAt: string | null;
  cancelledBy: string | null;
  cancelReason: string | null;
  refundAmount: number;
  preset: CancellationPreset;
}

export const fetchMyStayBookings = async (): Promise<MyStayBooking[]> => {
  const uid = await myUserId();
  if (!uid) return [];
  const { data, error } = await supabase
    .from('bookings')
    .select('id, booking_code, stay_id, check_in, check_out, guests_count, rooms_count, total_price, amount_paid, status, payment_status, hold_expires_at, cancelled_by, cancellation_reason, refund_amount, ' +
      'farm_stays(name, cover_photo, photos, address, contact_phone, check_in_time, check_out_time, cancellation_preset), stay_room_types(name)')
    .eq('guest_id', uid)
    .neq('status', 'expired')
    .order('check_in', { ascending: false });
  if (error) throw new Error(error.message);
  const now = Date.now();
  return ((data ?? []) as Row[])
    // An unpaid booking whose hold ran out never existed for the guest.
    .filter(b => !(b.status === 'pending' && (!b.hold_expires_at || new Date(b.hold_expires_at).getTime() < now)))
    .map(b => ({
      id: b.id,
      code: b.booking_code,
      stayId: b.stay_id,
      stayName: b.farm_stays?.name ?? '',
      cover: b.farm_stays?.cover_photo ?? b.farm_stays?.photos?.[0],
      address: b.farm_stays?.address ?? '',
      contactPhone: b.farm_stays?.contact_phone ?? null,
      roomName: b.stay_room_types?.name ?? '',
      checkIn: String(b.check_in).slice(0, 10),
      checkOut: String(b.check_out).slice(0, 10),
      checkInTime: b.farm_stays?.check_in_time ?? '12:00',
      checkOutTime: b.farm_stays?.check_out_time ?? '11:00',
      nights: nightsBetween(String(b.check_in), String(b.check_out)),
      guests: b.guests_count ?? 1,
      rooms: b.rooms_count ?? 1,
      total: Number(b.total_price ?? 0),
      amountPaid: Number(b.amount_paid ?? 0),
      status: b.status,
      paymentStatus: b.payment_status,
      holdExpiresAt: b.hold_expires_at ?? null,
      cancelledBy: b.cancelled_by ?? null,
      cancelReason: b.cancellation_reason ?? null,
      refundAmount: Number(b.refund_amount ?? 0),
      preset: (b.farm_stays?.cancellation_preset ?? 'moderate') as CancellationPreset,
    }));
};

export const refundPreview = async (bookingId: string): Promise<{ refund: number; pct: number }> => {
  const { data, error } = await supabase.rpc('stay_refund_preview', { p_booking: bookingId });
  if (error) throw new Error(error.message);
  const r = (data as Row[])[0] ?? { refund: 0, pct: 0 };
  return { refund: Number(r.refund), pct: Number(r.pct) };
};

/** Cancels as guest or host; the server refunds whatever the policy allows. */
export const cancelStayBooking = (bookingId: string, reason: string | null) =>
  appApi<{ booking: { refund_amount: number; payment_status: PaymentStatus }; refund_error: string | null }>(
    '/api/app/stays/cancel', { booking_id: bookingId, reason });

// ── Hosting ─────────────────────────────────────────────────────────────────
export const fetchMyStays = async (): Promise<Stay[]> => {
  const uid = await myUserId();
  if (!uid) return [];
  const { data, error } = await supabase.from('farm_stays').select(STAY_COLS).eq('owner_id', uid).order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as Row[]).map(toStay);
};

export const fetchMyFarmsForStay = async (): Promise<{ id: string; name: string }[]> => {
  const uid = await myUserId();
  if (!uid) return [];
  const { data } = await supabase.from('farms').select('id, name').eq('owner1', uid).order('name');
  return (data ?? []) as { id: string; name: string }[];
};

export interface StayInput {
  name: string; description: string; address: string; cover: string | null; photos: string[]; amenities: string[];
  houseRules: string; checkInTime: string; checkOutTime: string; contactPhone: string; preset: CancellationPreset;
  farmId: string | null; active: boolean;
}
export interface RoomInput {
  id?: string; name: string; description: string; capacity: number; units: number; price: number; photos: string[]; amenities: string[]; active: boolean;
}

const stayRow = (s: StayInput, rooms: RoomInput[]) => ({
  name: s.name.trim(), description: s.description.trim(), address: s.address.trim(), cover_photo: s.cover,
  photos: s.photos, amenities: s.amenities, house_rules: s.houseRules.trim() || null, check_in_time: s.checkInTime,
  check_out_time: s.checkOutTime, contact_phone: s.contactPhone.trim(), cancellation_preset: s.preset, farm_id: s.farmId,
  is_active: s.active,
  max_guests: Math.max(1, rooms.filter(r => r.active).reduce((n, r) => n + r.capacity * r.units, 0)),
});

/** Saves a stay and its rooms. New stays wait for admin approval. */
export async function saveStay(stayId: string | undefined, s: StayInput, rooms: RoomInput[]): Promise<string> {
  let id = stayId;
  if (id) {
    const { error } = await supabase.from('farm_stays').update(stayRow(s, rooms)).eq('id', id);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await supabase.from('farm_stays').insert(stayRow(s, rooms)).select('id').single();
    if (error) throw new Error(error.message);
    id = (data as Row).id;
  }
  for (const r of rooms) {
    const row = {
      stay_id: id, name: r.name.trim(), description: r.description.trim() || null, capacity: r.capacity,
      total_units: r.units, price_per_night: r.price, photos: r.photos, amenities: r.amenities, is_active: r.active,
    };
    const { error } = r.id
      ? await supabase.from('stay_room_types').update(row).eq('id', r.id)
      : await supabase.from('stay_room_types').insert(row);
    if (error) throw new Error(error.message);
  }
  return id!;
}

/** Removes a room; one that has bookings is hidden instead, so past bookings keep their details. */
export async function removeRoom(roomId: string): Promise<'deleted' | 'hidden'> {
  const { error } = await supabase.from('stay_room_types').delete().eq('id', roomId);
  if (!error) return 'deleted';
  if (error.code === '23503') {
    const { error: e2 } = await supabase.from('stay_room_types').update({ is_active: false }).eq('id', roomId);
    if (e2) throw new Error(e2.message);
    return 'hidden';
  }
  throw new Error(error.message);
}

export interface HostBooking {
  id: string; code: string; roomName: string; checkIn: string; checkOut: string; nights: number; guests: number; rooms: number;
  total: number; amountPaid: number; status: BookingStatus; paymentStatus: PaymentStatus; guestName: string; guestPhone: string | null;
  notes: string | null; cancelReason: string | null; cancelledBy: string | null; refundAmount: number;
}

export const fetchStayBookings = async (stayId: string): Promise<HostBooking[]> => {
  const { data, error } = await supabase.rpc('stay_bookings', { p_stay: stayId });
  if (error) throw new Error(error.message);
  return ((data ?? []) as Row[]).map(b => ({
    id: b.id, code: b.booking_code, roomName: b.room_name ?? '', checkIn: String(b.check_in).slice(0, 10), checkOut: String(b.check_out).slice(0, 10),
    nights: nightsBetween(String(b.check_in), String(b.check_out)), guests: b.guests_count, rooms: b.rooms_count,
    total: Number(b.total_price), amountPaid: Number(b.amount_paid), status: b.status, paymentStatus: b.payment_status,
    guestName: b.guest_name ?? 'Guest', guestPhone: b.guest_phone ?? null, notes: b.notes ?? null,
    cancelReason: b.cancellation_reason ?? null, cancelledBy: b.cancelled_by ?? null, refundAmount: Number(b.refund_amount ?? 0),
  }));
};

export type StayAction = 'check_in' | 'undo_check_in' | 'check_out' | 'no_show';
export const manageStayBooking = async (bookingId: string, action: StayAction) => {
  const { error } = await supabase.rpc('manage_stay_booking', { p_booking: bookingId, p_action: action });
  if (error) throw new Error(error.message);
};
export const checkInStayByCode = async (stayId: string, code: string): Promise<string> => {
  const { data, error } = await supabase.rpc('stay_check_in_by_code', { p_stay: stayId, p_code: code });
  if (error) throw new Error(error.message);
  return (data as Row).guest_name ?? (data as Row).booking_code;
};

/** Dates a host closed (whole stay = every room). */
export const fetchBlockedDates = async (stayId: string): Promise<{ roomId: string; date: string }[]> => {
  const { data, error } = await supabase.from('stay_availability').select('room_type_id, date')
    .eq('stay_id', stayId).eq('is_available', false).gte('date', isoDay(new Date()));
  if (error) throw new Error(error.message);
  return ((data ?? []) as Row[]).map(r => ({ roomId: r.room_type_id, date: String(r.date).slice(0, 10) }));
};

export async function setDateBlocked(stayId: string, roomIds: string[], date: string, blocked: boolean) {
  if (blocked) {
    const { error } = await supabase.from('stay_availability').upsert(
      roomIds.map(id => ({ stay_id: stayId, room_type_id: id, date, is_available: false })),
      { onConflict: 'stay_id,room_type_id,date' });
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('stay_availability').delete().eq('stay_id', stayId).eq('date', date).in('room_type_id', roomIds);
    if (error) throw new Error(error.message);
  }
}
