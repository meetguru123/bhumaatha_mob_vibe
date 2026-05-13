import { Farm, CategoryKey } from '../../types';
import { supabase } from '../../lib/supabase';

function inferMethods(row: any): CategoryKey[] {
  const methods: CategoryKey[] = ['PALEKAR_NF', 'PERMACULTURE'];
  if (row.is_cattle) methods.push('DESI_COW_REARING');
  if (row.is_stay) methods.push('NATURE_EXPLORATION');
  return methods;
}

function mapRow(row: any): Farm {
  const ownerData = row.users as any;
  const owner = ownerData
    ? [ownerData.first_name, ownerData.last_name].filter(Boolean).join(' ') || 'Unknown'
    : 'Unknown';

  return {
    id: row.id,
    name: row.name ?? '',
    owner,
    location: row.address ?? '',
    lat: row.lat ?? 0,
    lng: row.long ?? 0,
    methods: inferMethods(row),
    images: row.photos ?? [],
    description: row.description ?? '',
    verified: row.verification_status === 'approved',
  };
}

const FARM_SELECT = 'id, name, address, lat, long, photos, description, verification_status, owner1, is_cattle, is_stay, is_active, users!farms_owner1_fkey(first_name)';
const FARM_DETAIL_SELECT = `id, name, address, lat, long, photos, description, verification_status, owner1, is_cattle, is_stay, is_active, owner2, area_in_acres, phone1, phone2, founder_date, users!owner1(first_name, last_name)`;

export const fetchFarms = async (): Promise<Farm[]> => {
  const { data, error } = await supabase
    .from('farms')
    .select(FARM_SELECT)
    .eq('is_active', true)
    .eq('verification_status', 'approved')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map(mapRow);
};

export const fetchFarmById = async (id: string): Promise<Farm | undefined> => {
  const { data, error } = await supabase
    .from('farms')
    .select(FARM_DETAIL_SELECT)
    .eq('id', id)
    .single();

  if (error) return undefined;
  return mapRow(data);
};
