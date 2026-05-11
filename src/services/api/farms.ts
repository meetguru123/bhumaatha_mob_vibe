import { Farm, CategoryKey } from '../../types';
import { supabase } from '../../lib/supabase';

type FarmType = 'natural_farming' | 'permaculture' | 'organic' | 'biodynamic' | 'forest_garden';

const FARM_TYPE_TO_CATEGORY: Record<FarmType, CategoryKey> = {
  natural_farming: 'PALEKAR_NF',
  permaculture: 'PERMACULTURE',
  forest_garden: 'FOREST_FARMING',
  organic: 'REGENERATIVE',
  biodynamic: 'REGENERATIVE',
};

function mapRow(row: any): Farm {
  const method = FARM_TYPE_TO_CATEGORY[row.type as FarmType] ?? 'REGENERATIVE';
  return {
    id: row.id,
    name: row.name ?? '',
    owner: row.profiles?.full_name ?? 'Unknown',
    location: row.location ?? '',
    lat: row.location_lat ?? 0,
    lng: row.location_lng ?? 0,
    methods: [method],
    images: row.photos ?? [],
    description: row.description ?? '',
    verified: row.verification_status === 'approved',
  };
}

export const fetchFarms = async (categories?: CategoryKey[]): Promise<Farm[]> => {
  const { data, error } = await supabase
    .from('farms')
    .select('*, profiles(full_name)')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  const farms = (data ?? []).map(mapRow);

  if (!categories || categories.length === 0) return farms;
  return farms.filter(f => f.methods.some(m => categories.includes(m)));
};

export const fetchFarmById = async (id: string): Promise<Farm | undefined> => {
  const { data, error } = await supabase
    .from('farms')
    .select('*, profiles(full_name)')
    .eq('id', id)
    .single();

  if (error) return undefined;
  return mapRow(data);
};
