import { Event, CategoryKey } from '../../types';
import { supabase } from '../../lib/supabase';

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

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export const fetchEvents = async (categories?: CategoryKey[]): Promise<Event[]> => {
  const { data, error } = await supabase
    .from('events')
    .select('id, name, start_date, address, host_name, host_id, description, photos, is_verified, event_category(name)')
    .eq('is_verified', true)
    .eq('is_active', true)
    .gte('start_date', new Date().toISOString())
    .order('start_date', { ascending: true });

  if (error) throw new Error(error.message);

  const events: Event[] = (data ?? []).map(row => {
    const catName = (row.event_category as any)?.name ?? '';
    const category: CategoryKey = CATEGORY_MAP[catName] ?? 'WORKSHOPS_EVENTS';
    return {
      id: row.id,
      title: row.name ?? '',
      description: row.description ?? '',
      date: formatDate(row.start_date),
      time: formatTime(row.start_date),
      location: row.address ?? '',
      organizer: row.host_name ?? 'BHUMATA',
      category,
      image: row.photos?.[0],
    };
  });

  if (!categories || categories.length === 0) return events;
  return events.filter(e => categories.includes(e.category));
};

export const fetchEventById = async (id: string): Promise<Event | undefined> => {
  const { data, error } = await supabase
    .from('events')
    .select('id, name, start_date, end_date, address, lat, long, host_name, description, photos, capacity, is_parking, is_pet_friendly, event_category(name)')
    .eq('id', id)
    .single();

  if (error) return undefined;

  const catName = (data.event_category as any)?.name ?? '';

  return {
    id: data.id,
    title: data.name ?? '',
    description: data.description ?? '',
    date: formatDate(data.start_date),
    time: formatTime(data.start_date),
    location: data.address ?? '',
    organizer: data.host_name ?? 'BHUMATA',
    category: CATEGORY_MAP[catName] ?? 'WORKSHOPS_EVENTS',
    image: data.photos?.[0],
    lat: data.lat ?? 0,
    lng: data.long ?? 0,
    capacity: data.capacity ?? undefined,
    parking: !!data.is_parking,
    petFriendly: !!data.is_pet_friendly,
  };
};

export interface ReservationType {
  id: string;
  name: string;
  adultPrice: number;
  kidPrice: number;
}

export const fetchReservationTypes = async (eventId: string): Promise<ReservationType[]> => {
  const { data, error } = await supabase
    .from('reservation_types')
    .select('id, name, adult_price, kid_price, adult_d_price, kid_d_price')
    .eq('event_id', eventId)
    .order('adult_price', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map(r => ({
    id: r.id,
    name: r.name,
    adultPrice: Number(r.adult_d_price ?? r.adult_price ?? 0),
    kidPrice: Number(r.kid_d_price ?? r.kid_price ?? 0),
  }));
};

export const fetchMyReservation = async (eventId: string, userId: string) => {
  const { data, error } = await supabase
    .from('reservations')
    .select('id, adult_count, kid_count, total_amount, is_paid')
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { id: data.id, adults: data.adult_count ?? 1, kids: data.kid_count ?? 0, total: Number(data.total_amount ?? 0), paid: !!data.is_paid } : null;
};

/** Reserves spots. Paid reservations stay unpaid until online payment launches; organisers confirm. */
export const reserveEvent = async (eventId: string, userId: string, type: ReservationType, adults: number, kids: number) => {
  const total = adults * type.adultPrice + kids * type.kidPrice;
  const { error } = await supabase.from('reservations').insert({
    event_id: eventId,
    reservation_type_id: type.id,
    user_id: userId,
    adult_count: adults,
    kid_count: kids,
    total_amount: total,
    is_paid: total === 0,
    notes: 'Reserved from the BHUMATA app',
  });
  if (error) throw new Error(error.message);
};

export const cancelReservation = async (reservationId: string) => {
  const { error } = await supabase.from('reservations').delete().eq('id', reservationId).eq('is_paid', false);
  if (error) throw new Error(error.message);
};
