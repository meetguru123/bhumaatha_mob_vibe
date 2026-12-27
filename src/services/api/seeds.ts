import { Seed } from '../../types';
import { supabase } from '../../lib/supabase';

const COLS = 'id, name, botanical_name, common_name, owner_id, quantity_available, uom, species, description, photos, exchange_type, price, is_available, public_profiles!owner_id(first_name, last_name)';

function toAvailability(row: any): Seed['availability'] {
  if (!row.is_available) return 'unavailable';
  if (row.quantity_available != null && row.quantity_available <= 50) return 'limited';
  return 'available';
}

function mapRow(row: any): Seed {
  const u = row.public_profiles as any;
  return {
    id: row.id,
    name: row.name ?? '',
    localName: row.common_name ?? undefined,
    cropType: row.species ?? row.botanical_name ?? '',
    origin: row.botanical_name ?? '',
    grower: u ? [u.first_name, u.last_name].filter(Boolean).join(' ') : '',
    growerId: row.owner_id ?? '',
    growerPhone: u?.phone ?? undefined,
    location: '',
    availability: toAvailability(row),
    description: row.description ?? '',
    category: 'desi',
    image: row.photos?.[0],
    photos: row.photos ?? [],
    isAvailable: !!row.is_available,
    exchangeType: (row.exchange_type ?? 'exchange') as Seed['exchangeType'],
    price: row.price ?? null,
    quantity: row.quantity_available ?? null,
    uom: row.uom ?? undefined,
  };
}

export const fetchSeeds = async (query?: string): Promise<Seed[]> => {
  const { data, error } = await supabase
    .from('seed_plant_hub')
    .select(COLS)
    .eq('is_available', true)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  const seeds = (data ?? []).map(mapRow);
  if (!query) return seeds;
  const q = query.toLowerCase();
  return seeds.filter(s =>
    s.name.toLowerCase().includes(q) || s.cropType.toLowerCase().includes(q) || (s.localName ?? '').toLowerCase().includes(q),
  );
};

export const fetchSeedById = async (id: string): Promise<Seed | undefined> => {
  const { data, error } = await supabase.from('seed_plant_hub').select(COLS).eq('id', id).single();
  if (error || !data) return undefined;
  return mapRow(data);
};

export const fetchMySeeds = async (userId: string): Promise<Seed[]> => {
  const { data, error } = await supabase.from('seed_plant_hub').select(COLS).eq('owner_id', userId).order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapRow);
};

export interface NewSeed {
  name: string;
  localName: string;
  quantity?: number;
  uom: string;
  exchangeType: 'exchange' | 'free' | 'sale';
  price?: number;
  description: string;
  photos?: string[];
}

export const shareSeed = async (userId: string, s: NewSeed) => {
  const { error } = await supabase.from('seed_plant_hub').insert({
    name: s.name.trim(),
    common_name: s.localName.trim() || null,
    owner_id: userId,
    quantity_available: s.quantity ?? null,
    uom: s.uom,
    exchange_type: s.exchangeType,
    price: s.exchangeType === 'sale' ? s.price ?? null : null,
    description: s.description.trim(),
    photos: s.photos ?? [],
    is_available: true,
  });
  if (error) throw new Error(error.message);
};

export const updateSeed = async (seedId: string, s: NewSeed) => {
  const { error } = await supabase.from('seed_plant_hub').update({
    name: s.name.trim(),
    common_name: s.localName.trim() || null,
    quantity_available: s.quantity ?? null,
    uom: s.uom,
    exchange_type: s.exchangeType,
    price: s.exchangeType === 'sale' ? s.price ?? null : null,
    description: s.description.trim(),
    photos: s.photos ?? [],
  }).eq('id', seedId);
  if (error) throw new Error(error.message);
};

/** Hide a listing while I have none to give, or show it again. */
export const setSeedAvailable = async (seedId: string, available: boolean) => {
  const { error } = await supabase.from('seed_plant_hub').update({ is_available: available }).eq('id', seedId);
  if (error) throw new Error(error.message);
};

export const deleteSeed = async (seedId: string) => {
  const { error } = await supabase.from('seed_plant_hub').delete().eq('id', seedId);
  if (error) throw new Error(error.message);
};
