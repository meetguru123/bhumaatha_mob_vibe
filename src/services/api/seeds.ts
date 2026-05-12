import { Seed } from '../../types';
import { supabase } from '../../lib/supabase';
import { mockSeeds } from '../mock/seeds';

function toAvailability(row: any): 'available' | 'limited' | 'unavailable' {
  if (!row.is_available) return 'unavailable';
  if (row.quantity_available > 0 && row.quantity_available <= 50) return 'limited';
  return 'available';
}

export const fetchSeeds = async (query?: string): Promise<Seed[]> => {
  if (__DEV__) {
    if (!query) return mockSeeds;
    const q2 = query.toLowerCase();
    return mockSeeds.filter(s =>
      s.name.toLowerCase().includes(q2) ||
      s.cropType.toLowerCase().includes(q2) ||
      (s.localName ?? '').toLowerCase().includes(q2),
    );
  }
  let q = supabase
    .from('seed_plant_hub')
    .select('id, name, botanical_name, common_name, owner_id, quantity_available, species, description, photos, exchange_type, is_available')
    .eq('is_available', true)
    .order('created_at', { ascending: false });

  const { data, error } = await q;
  if (error) throw new Error(error.message);

  const seeds: Seed[] = (data ?? []).map(row => ({
    id: row.id,
    name: row.name ?? '',
    localName: row.common_name ?? undefined,
    cropType: row.species ?? row.botanical_name ?? '',
    origin: '',
    grower: '',
    growerId: row.owner_id ?? '',
    location: '',
    availability: toAvailability(row),
    description: row.description ?? '',
    category: 'desi' as const,
    image: row.photos?.[0],
  }));

  if (!query) return seeds;
  const q2 = query.toLowerCase();
  return seeds.filter(s =>
    s.name.toLowerCase().includes(q2) ||
    s.cropType.toLowerCase().includes(q2) ||
    (s.localName ?? '').toLowerCase().includes(q2),
  );
};

export const fetchSeedById = async (id: string): Promise<Seed | undefined> => {
  if (__DEV__) return mockSeeds.find(s => s.id === id);
  const { data, error } = await supabase
    .from('seed_plant_hub')
    .select('*')
    .eq('id', id)
    .single();

  if (error) return undefined;

  return {
    id: data.id,
    name: data.name ?? '',
    localName: data.common_name ?? undefined,
    cropType: data.species ?? data.botanical_name ?? '',
    origin: '',
    grower: '',
    growerId: data.owner_id ?? '',
    location: '',
    availability: toAvailability(data),
    description: data.description ?? '',
    category: 'desi' as const,
    image: data.photos?.[0],
  };
};
