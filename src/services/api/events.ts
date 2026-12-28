import { Event, CategoryKey } from '../../types';
import { supabase } from '../../lib/supabase';
import type { QueryClient } from '@tanstack/react-query';

/**
 * Events: browse, register, cancel, host.
 * All registration writes go through database functions (migration 014) that check capacity,
 * deadlines and duplicates atomically — the app never inserts reservations directly.
 */

const CATEGORY_MAP: Record<string, CategoryKey> = {
  Workshop: 'WORKSHOPS_EVENTS',
  Training: 'WORKSHOPS_EVENTS',
  'Farm Visit': 'PERMACULTURE',
  'Forest Exploration': 'NATURE_EXPLORATION',
  Wellness: 'NATURE_EXPLORATION',
  'Seed Exchange': 'SEED_SAVING',
  'Volunteer Drive': 'VOLUNTEERING',
  Permaculture: 'PERMACULTURE',
  'Natural Building': 'WORKSHOPS_EVENTS',
  'Community Gathering': 'WORKSHOPS_EVENTS',
};

// ── Date helpers ────────────────────────────────────────────────────────────
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
export const fmtWeekday = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** "Sat, 10 Jan 2027" + "9:00 am – 1:00 pm", or "10 Jan – 12 Jan 2027" + "Starts 9:00 am" for multi-day events. */
export function eventWhen(startIso: string, endIso?: string | null): { dateLabel: string; timeLabel: string; multiDay: boolean } {
  const s = new Date(startIso);
  const e = endIso ? new Date(endIso) : null;
  if (!e || sameDay(s, e)) {
    return { dateLabel: fmtWeekday(startIso), timeLabel: e ? `${fmtTime(startIso)} – ${fmtTime(endIso!)}` : fmtTime(startIso), multiDay: false };
  }
  const startShort = s.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return { dateLabel: `${startShort} – ${fmtDate(endIso!)}`, timeLabel: fmtTime(startIso), multiDay: true };
}

// ── Types ───────────────────────────────────────────────────────────────────
export interface TicketType {
  id: string;
  name: string;
  adultPrice: number;
  kidPrice: number;
  totalSlots: number | null;
}

export type EventStatus = 'scheduled' | 'cancelled';
export type ReviewState = 'pending' | 'approved' | 'rejected';

export interface EventFull extends Event {
  startIso: string;
  endIso: string | null;
  dateLabel: string;
  timeLabel: string;
  multiDay: boolean;
  status: EventStatus;
  cancelReason: string | null;
  registrationClosesAt: string | null;
  whatToBring: string | null;
  contactPhone: string | null;
  createdBy: string | null;
  review: ReviewState;
  rejectionReason: string | null;
  categoryId: string | null;
  categoryName: string | null;
  images: string[];
  address: string;
  tickets: TicketType[];
  /** Lowest adult price; 0 when free. */
  priceFrom: number;
  taken: number;
  spotsLeft: number | null;
  /** Upcoming, scheduled and before the registration deadline. */
  open: boolean;
  past: boolean;
}

export type RegStatus = 'confirmed' | 'cancelled' | 'attended' | 'no_show';
export interface MyRegistration {
  id: string;
  eventId: string;
  ticketCode: string;
  adults: number;
  kids: number;
  total: number;
  paid: boolean;
  status: RegStatus;
  cancelledBy: 'attendee' | 'host' | 'admin' | null;
  cancelReason: string | null;
  ticketName: string | null;
  attendeeName: string | null;
  attendeePhone: string | null;
  createdAt: string;
}

export interface Ticket extends MyRegistration {
  event: Pick<EventFull, 'id' | 'title' | 'startIso' | 'endIso' | 'dateLabel' | 'timeLabel' | 'location' | 'image' | 'status' | 'cancelReason' | 'past'> | null;
}

const EVENT_COLS =
  'id, name, start_date, end_date, address, lat, long, host_name, description, photos, capacity, is_parking, is_pet_friendly, ' +
  'is_verified, is_active, status, cancel_reason, registration_closes_at, what_to_bring, contact_phone, created_by, rejection_reason, category_id, ' +
  'event_category(name), reservation_types(id, name, adult_price, kid_price, adult_d_price, kid_d_price, total_slots)';

type Row = Record<string, any>;

const toTickets = (rows: Row[] | null | undefined): TicketType[] =>
  (rows ?? [])
    .map(r => ({
      id: r.id,
      name: r.name ?? 'Ticket',
      adultPrice: Number(r.adult_d_price ?? r.adult_price ?? 0),
      kidPrice: Number(r.kid_d_price ?? r.kid_price ?? 0),
      totalSlots: r.total_slots ?? null,
    }))
    .sort((a, b) => a.adultPrice - b.adultPrice);

function toEvent(row: Row, taken = 0): EventFull {
  const catName: string | null = row.event_category?.name ?? null;
  const when = eventWhen(row.start_date, row.end_date);
  const tickets = toTickets(row.reservation_types);
  const now = Date.now();
  const past = new Date(row.end_date ?? row.start_date).getTime() < now;
  const started = new Date(row.start_date).getTime() <= now;
  const closed = !!row.registration_closes_at && new Date(row.registration_closes_at).getTime() <= now;
  const spotsLeft = row.capacity != null ? Math.max(row.capacity - taken, 0) : null;
  const review: ReviewState = row.is_verified ? 'approved' : row.rejection_reason ? 'rejected' : 'pending';
  return {
    id: row.id,
    title: row.name ?? '',
    description: row.description ?? '',
    date: fmtDate(row.start_date),
    time: fmtTime(row.start_date),
    location: row.address ?? '',
    address: row.address ?? '',
    organizer: row.host_name ?? 'BHUMAATHA',
    category: CATEGORY_MAP[catName ?? ''] ?? 'WORKSHOPS_EVENTS',
    categoryId: row.category_id ?? null,
    categoryName: catName,
    image: row.photos?.[0],
    images: row.photos ?? [],
    lat: row.lat ?? undefined,
    lng: row.long ?? undefined,
    capacity: row.capacity ?? undefined,
    parking: !!row.is_parking,
    petFriendly: !!row.is_pet_friendly,
    startIso: row.start_date,
    endIso: row.end_date ?? null,
    ...when,
    status: (row.status ?? 'scheduled') as EventStatus,
    cancelReason: row.cancel_reason ?? null,
    registrationClosesAt: row.registration_closes_at ?? null,
    whatToBring: row.what_to_bring ?? null,
    contactPhone: row.contact_phone ?? null,
    createdBy: row.created_by ?? null,
    review,
    rejectionReason: row.rejection_reason ?? null,
    tickets,
    priceFrom: tickets[0]?.adultPrice ?? 0,
    taken,
    spotsLeft,
    open: review === 'approved' && row.is_active !== false && row.status !== 'cancelled' && !started && !closed,
    past,
  };
}

async function seatsFor(ids: string[]): Promise<Record<string, number>> {
  if (!ids.length) return {};
  const { data, error } = await supabase.rpc('event_seats', { p_events: ids });
  if (error) return {};
  return Object.fromEntries((data ?? []).map((r: Row) => [r.event_id, Number(r.taken)]));
}

const myUserId = async () => (await supabase.auth.getSession()).data.session?.user.id ?? null;

// ── Browse ──────────────────────────────────────────────────────────────────
/** Upcoming, approved events (soonest first), with seats taken and whether I'm going. */
export const fetchEvents = async (categories?: CategoryKey[]): Promise<EventFull[]> => {
  // "Am I going?" doesn't depend on the event list, so it runs alongside it.
  const goingP = myGoingIds();
  const { data, error } = await supabase
    .from('events')
    .select(EVENT_COLS)
    .eq('is_verified', true)
    .eq('is_active', true)
    .eq('status', 'scheduled')
    .gte('start_date', new Date().toISOString())
    .order('start_date', { ascending: true });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Row[];
  const [seats, going] = await Promise.all([seatsFor(rows.map(r => r.id)), goingP]);
  const events = rows.map(r => ({ ...toEvent(r, seats[r.id] ?? 0), registered: going.has(r.id) }));
  if (!categories || categories.length === 0) return events;
  return events.filter(e => categories.includes(e.category));
};

async function myGoingIds(): Promise<Set<string>> {
  const uid = await myUserId();
  if (!uid) return new Set();
  const { data } = await supabase.from('reservations').select('event_id').eq('user_id', uid).in('status', ['confirmed', 'attended']);
  return new Set((data ?? []).map((r: Row) => r.event_id));
}

/** One event. The row and its seat count are fetched in parallel (one round trip, not two).
 *  Returns null (never undefined — React Query treats undefined as a failed fetch). */
export const fetchEventById = async (id: string): Promise<EventFull | null> => {
  const [{ data, error }, seats] = await Promise.all([
    supabase.from('events').select(EVENT_COLS).eq('id', id).maybeSingle(),
    seatsFor([id]),
  ]);
  if (error) throw new Error(error.message);
  if (!data) return null;
  return toEvent(data as Row, seats[id] ?? 0);
};

/** An event already in a list cache (browse list or "Events I host"), so detail screens render instantly. */
export const cachedEvent = (qc: QueryClient, id: string): EventFull | undefined =>
  qc.getQueryData<EventFull[]>(['events', 'all'])?.find(e => e.id === id) ??
  qc.getQueryData<EventFull[]>(['hostedEvents'])?.find(e => e.id === id);

/** @deprecated kept for older callers — use `event.tickets`. */
export const fetchReservationTypes = async (eventId: string): Promise<TicketType[]> => (await fetchEventById(eventId))?.tickets ?? [];

// ── My registrations ────────────────────────────────────────────────────────
const REG_COLS = 'id, event_id, ticket_code, adult_count, kid_count, total_amount, is_paid, status, cancelled_by, cancel_reason, attendee_name, attendee_phone, created_at, reservation_types(name)';

const toReg = (r: Row): MyRegistration => ({
  id: r.id,
  eventId: r.event_id,
  ticketCode: r.ticket_code,
  adults: r.adult_count ?? 0,
  kids: r.kid_count ?? 0,
  total: Number(r.total_amount ?? 0),
  paid: !!r.is_paid,
  status: r.status as RegStatus,
  cancelledBy: r.cancelled_by ?? null,
  cancelReason: r.cancel_reason ?? null,
  ticketName: r.reservation_types?.name ?? null,
  attendeeName: r.attendee_name ?? null,
  attendeePhone: r.attendee_phone ?? null,
  createdAt: r.created_at,
});

/** My most recent registration for this event (including a cancelled one, so we can say why). */
export const fetchMyReservation = async (eventId: string): Promise<MyRegistration | null> => {
  const uid = await myUserId();
  if (!uid) return null;
  const { data, error } = await supabase
    .from('reservations').select(REG_COLS)
    .eq('event_id', eventId).eq('user_id', uid)
    .order('created_at', { ascending: false }).limit(1);
  if (error) throw new Error(error.message);
  return data?.[0] ? toReg(data[0] as Row) : null;
};

export const fetchMyTickets = async (): Promise<Ticket[]> => {
  const uid = await myUserId();
  if (!uid) return [];
  const { data, error } = await supabase
    .from('reservations')
    .select(`${REG_COLS}, events(id, name, start_date, end_date, address, photos, status, cancel_reason)`)
    .eq('user_id', uid)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: Row) => {
    const e = r.events;
    return {
      ...toReg(r),
      event: e ? {
        id: e.id, title: e.name ?? '', startIso: e.start_date, endIso: e.end_date ?? null,
        ...eventWhen(e.start_date, e.end_date), location: e.address ?? '', image: e.photos?.[0],
        status: e.status, cancelReason: e.cancel_reason ?? null,
        past: new Date(e.end_date ?? e.start_date).getTime() < Date.now(),
      } : null,
    };
  });
};

export interface RegisterInput { eventId: string; ticketId: string | null; adults: number; kids: number; name: string; phone: string; coupon?: string | null }

export const registerForEvent = async (i: RegisterInput): Promise<MyRegistration> => {
  const { data, error } = await supabase.rpc('register_for_event', {
    p_event: i.eventId, p_type: i.ticketId, p_adults: i.adults, p_kids: i.kids, p_name: i.name.trim(), p_phone: i.phone.trim(),
    p_coupon: i.coupon ?? null,
  });
  if (error) throw new Error(error.message);
  return toReg(data as Row);
};

export const cancelReservation = async (reservationId: string, reason?: string) => {
  const { error } = await supabase.rpc('cancel_my_registration', { p_reservation: reservationId, p_reason: reason ?? null });
  if (error) throw new Error(error.message);
};

// ── Hosting ─────────────────────────────────────────────────────────────────
export interface EventCategoryOption { id: string; name: string }

export const fetchEventCategories = async (): Promise<EventCategoryOption[]> => {
  const { data, error } = await supabase.from('event_category').select('id, name').order('name');
  if (error) throw new Error(error.message);
  return data ?? [];
};

export const fetchMyHostedEvents = async (): Promise<EventFull[]> => {
  const uid = await myUserId();
  if (!uid) return [];
  const { data, error } = await supabase.from('events').select(EVENT_COLS).eq('created_by', uid).order('start_date', { ascending: false });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Row[];
  const seats = await seatsFor(rows.map(r => r.id));
  return rows.map(r => toEvent(r, seats[r.id] ?? 0));
};

export interface HostEventInput {
  name: string;
  categoryId: string | null;
  start: Date;
  end: Date | null;
  registrationCloses: Date | null;
  address: string;
  description: string;
  whatToBring: string;
  capacity: number | null;
  contactPhone: string;
  hostName: string;
  photos: string[];
  parking: boolean;
  petFriendly: boolean;
  /** null → free event (RSVP only). */
  price: { adult: number; kid: number } | null;
}

const toRow = (i: HostEventInput) => ({
  name: i.name.trim(),
  category_id: i.categoryId,
  start_date: i.start.toISOString(),
  end_date: i.end ? i.end.toISOString() : null,
  registration_closes_at: i.registrationCloses ? i.registrationCloses.toISOString() : null,
  address: i.address.trim(),
  description: i.description.trim(),
  what_to_bring: i.whatToBring.trim() || null,
  capacity: i.capacity,
  contact_phone: i.contactPhone.trim() || null,
  host_name: i.hostName.trim() || null,
  photos: i.photos,
  is_parking: i.parking,
  is_pet_friendly: i.petFriendly,
});

async function syncTicket(eventId: string, price: HostEventInput['price']) {
  const { data: existing } = await supabase.from('reservation_types').select('id').eq('event_id', eventId);
  const ids = (existing ?? []).map((r: Row) => r.id);
  if (!price || price.adult <= 0) {
    if (ids.length) await supabase.from('reservation_types').delete().in('id', ids);
    return;
  }
  const row = { name: 'Entry', event_id: eventId, adult_price: price.adult, kid_price: price.kid };
  const { error } = ids.length
    ? await supabase.from('reservation_types').update(row).eq('id', ids[0])
    : await supabase.from('reservation_types').insert(row);
  if (error) throw new Error(error.message);
}

/** Submit a new event for review. It goes live once the BHUMAATHA team approves it. */
export const submitEvent = async (input: HostEventInput): Promise<string> => {
  const uid = await myUserId();
  if (!uid) throw new Error('Please sign in');
  const { data, error } = await supabase.from('events').insert({ ...toRow(input), created_by: uid, is_verified: false }).select('id').single();
  if (error) throw new Error(error.message);
  await syncTicket(data.id, input.price);
  return data.id;
};

/** Edit an event that is still pending or was rejected — saving re-submits it for review. */
export const updateHostedEvent = async (id: string, input: HostEventInput) => {
  const { data, error } = await supabase.from('events').update(toRow(input)).eq('id', id).select('id');
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error('This event is already live. Contact BHUMAATHA to change it.');
  await syncTicket(id, input.price);
};

export interface Attendee {
  id: string;
  ticketCode: string;
  name: string;
  phone: string | null;
  adults: number;
  kids: number;
  ticketName: string | null;
  total: number;
  paid: boolean;
  status: RegStatus;
  cancelReason: string | null;
  checkedInAt: string | null;
}

export const fetchAttendees = async (eventId: string): Promise<Attendee[]> => {
  const { data, error } = await supabase.rpc('event_attendees', { p_event: eventId });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: Row) => ({
    id: r.id, ticketCode: r.ticket_code, name: r.attendee_name ?? '—', phone: r.attendee_phone ?? null,
    adults: r.adult_count ?? 0, kids: r.kid_count ?? 0, ticketName: r.ticket_name ?? null,
    total: Number(r.total_amount ?? 0), paid: !!r.is_paid, status: r.status, cancelReason: r.cancel_reason ?? null,
    checkedInAt: r.checked_in_at ?? null,
  }));
};

export type RegAction = 'check_in' | 'undo_check_in' | 'no_show' | 'mark_paid' | 'mark_unpaid' | 'cancel';

export const manageRegistration = async (id: string, action: RegAction, reason?: string) => {
  const { error } = await supabase.rpc('manage_registration', { p_reservation: id, p_action: action, p_reason: reason ?? null });
  if (error) throw new Error(error.message);
};

export const checkInByCode = async (eventId: string, code: string): Promise<string> => {
  const { data, error } = await supabase.rpc('check_in_by_code', { p_event: eventId, p_code: code });
  if (error) throw new Error(error.message);
  return (data as Row)?.attendee_name ?? code.toUpperCase();
};

export const cancelEvent = async (eventId: string, reason: string): Promise<number> => {
  const { data, error } = await supabase.rpc('cancel_event', { p_event: eventId, p_reason: reason });
  if (error) throw new Error(error.message);
  return Number(data ?? 0);
};
