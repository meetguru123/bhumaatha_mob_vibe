import { Event, CategoryKey } from '../../types';
import { supabase } from '../../lib/supabase';
import { mockEvents } from '../mock/events';

const CATEGORY_MAP: Record<string, CategoryKey> = {
  Workshop: 'WORKSHOPS_EVENTS',
  Training: 'WORKSHOPS_EVENTS',
  'Farm Visit': 'PERMACULTURE',
  'Forest Exploration': 'NATURE_EXPLORATION',
  Wellness: 'NATURE_EXPLORATION',
  'Seed Exchange': 'SEED_SAVING',
  'Volunteer Drive': 'VOLUNTEERING',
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
  if (__DEV__) {
    if (!categories || categories.length === 0) return mockEvents;
    return mockEvents.filter(e => categories.includes(e.category));
  }
  const { data, error } = await supabase
    .from('events')
    .select('id, name, start_date, address, host_name, host_id, category_id, description, photos, is_verified')
    .eq('is_verified', true)
    .order('start_date', { ascending: true });

  if (error) throw new Error(error.message);

  const { data: cats } = await supabase.from('event_category').select('id, name');
  const catMap: Record<string, string> = {};
  (cats ?? []).forEach(c => { catMap[c.id] = c.name; });

  const events: Event[] = (data ?? []).map(row => {
    const catName = catMap[row.category_id] ?? '';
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
  if (__DEV__) return mockEvents.find(e => e.id === id);
  const { data, error } = await supabase
    .from('events')
    .select('id, name, start_date, end_date, address, host_name, category_id, description, photos, capacity, is_parking, is_pet_friendly')
    .eq('id', id)
    .single();

  if (error) return undefined;

  const { data: cats } = await supabase.from('event_category').select('id, name');
  const catMap: Record<string, string> = {};
  (cats ?? []).forEach(c => { catMap[c.id] = c.name; });
  const catName = catMap[data.category_id] ?? '';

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
  };
};
