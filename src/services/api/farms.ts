import { Farm, CategoryKey } from '../../types';
import { supabase } from '../../lib/supabase';
import { mockFarms } from '../mock/farms';

async function fetchOwnerNames(ownerIds: string[]): Promise<Record<string, string>> {
  const ids = [...new Set(ownerIds.filter(Boolean))];
  if (!ids.length) return {};
  const { data } = await supabase
    .from('users')
    .select('id, first_name, last_name')
    .in('id', ids);
  const map: Record<string, string> = {};
  (data ?? []).forEach(u => {
    map[u.id] = [u.first_name, u.last_name].filter(Boolean).join(' ') || 'Unknown';
  });
  return map;
}

function inferMethods(row: any): CategoryKey[] {
  const methods: CategoryKey[] = [];
  if (row.is_natural_farming !== false) methods.push('PALEKAR_NF');
  if (row.is_cattle) methods.push('DESI_COW_REARING');
  if (row.is_stay) methods.push('NATURE_EXPLORATION');
  if (!methods.length) methods.push('PALEKAR_NF');
  return methods;
}

function mapRow(row: any, ownerMap: Record<string, string> = {}): Farm {
  return {
    id: row.id,
    name: row.name ?? '',
    owner: ownerMap[row.owner1] ?? 'Unknown',
    location: row.address ?? '',
    lat: row.lat ?? 0,
    lng: row.long ?? 0,
    methods: inferMethods(row),
    images: row.photos ?? [],
    description: row.description ?? '',
    verified: row.verification_status === 'approved',
  };
}

const FARM_SELECT = 'id, name, address, lat, long, photos, description, verification_status, owner1, is_cattle, is_stay, is_natural_farming, is_active';
const FARM_DETAIL_SELECT = `${FARM_SELECT}, owner2, area_in_acres, phone1, phone2, founder_date`;

export const fetchFarms = async (categories?: CategoryKey[]): Promise<Farm[]> => {
  if (__DEV__) {
    if (!categories || categories.length === 0) return mockFarms;
    return mockFarms.filter(f => f.methods.some(m => categories.includes(m)));
  }
  const { data, error } = await supabase
    .from('farms')
    .select(FARM_SELECT)
    .eq('is_active', true)
    .eq('verification_status', 'approved')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  const ownerMap = await fetchOwnerNames((data ?? []).map(r => r.owner1));
  const farms = (data ?? []).map(r => mapRow(r, ownerMap));

  if (!categories || categories.length === 0) return farms;
  return farms.filter(f => f.methods.some(m => categories.includes(m)));
};

export const fetchFarmById = async (id: string): Promise<Farm | undefined> => {
  if (__DEV__) return mockFarms.find(f => f.id === id);
  const { data, error } = await supabase
    .from('farms')
    .select(FARM_DETAIL_SELECT)
    .eq('id', id)
    .single();

  if (error) return undefined;

  const ownerMap = await fetchOwnerNames([data.owner1]);
  return mapRow(data, ownerMap);
};
