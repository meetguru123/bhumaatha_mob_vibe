import { Farm, CategoryKey } from '../../types';
import { supabase } from '../../lib/supabase';

function inferMethods(row: any): CategoryKey[] {
  const methods: CategoryKey[] = ['PALEKAR_NF', 'PERMACULTURE'];
  if (row.is_cattle) methods.push('DESI_COW_REARING');
  if (row.is_stay) methods.push('NATURE_EXPLORATION');
  return methods;
}

function mapRow(row: any): Farm {
  try {
    const ownerData = row.users as any;
    const owner = ownerData
      ? [ownerData.first_name, ownerData.last_name].filter(Boolean).join(' ') || 'Unknown'
      : 'Unknown';

    console.log('[src/services/api/farms.ts] 🔄 mapRow — raw row:', {
      id: row.id,
      name: row.name,
      owner1: row.owner1,
      ownerData,
      resolvedOwner: owner,
      verification_status: row.verification_status,
      is_active: row.is_active,
      photos: row.photos,
    });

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
  } catch (err: any) {
    console.log('[src/services/api/farms.ts] 💥 mapRow catch — failed to map row:', row?.id, '| error:', err?.message ?? err);
    throw err;
  }
}

const FARM_SELECT = 'id, name, address, lat, long, photos, description, verification_status, owner1, is_cattle, is_stay, is_active, users!farms_owner1_fkey(first_name)';
const FARM_DETAIL_SELECT = `id, name, address, lat, long, photos, description, verification_status, owner1, is_cattle, is_stay, is_active, owner2, area_in_acres, phone1, phone2, founder_date, users!owner1(first_name, last_name)`;

export const fetchFarms = async (): Promise<Farm[]> => {
  console.log('[src/services/api/farms.ts] 🚀 fetchFarms — starting Supabase query');

  try {
    console.log('[src/services/api/farms.ts] 🌐 about to await Supabase — if nothing prints after this, network is hanging');

    // session check — if this hangs, AsyncStorage is the problem
    console.log('[src/services/api/farms.ts] 🔑 checking auth session...');
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    console.log('[src/services/api/farms.ts] 🔑 session result — userId:', sessionData?.session?.user?.id ?? 'no session', '| error:', sessionError?.message ?? null);

    const { data, error } = await supabase
      .from('farms')
      .select(FARM_SELECT)
      .eq('is_active', true)
      .eq('verification_status', 'approved')
      .order('created_at', { ascending: false });

    console.log('[src/services/api/farms.ts] 📦 Supabase raw response — error:', error, '| row count:', data?.length ?? 0);

    if (error) {
      console.log('[src/services/api/farms.ts] ❌ Supabase error:', error.message, '| code:', error.code, '| details:', error.details);
      throw new Error(error.message);
    }

    const mapped = (data ?? []).map(mapRow);
    console.log('[src/services/api/farms.ts] ✅ fetchFarms done — mapped farms:', mapped.map(f => ({ id: f.id, name: f.name, owner: f.owner, verified: f.verified })));

    return mapped;
  } catch (err: any) {
    console.log('[src/services/api/farms.ts] 💥 fetchFarms catch — unexpected error:', err?.message ?? err);
    throw err;
  }
};

export const fetchFarmById = async (id: string): Promise<Farm | undefined> => {
  console.log('[src/services/api/farms.ts] 🚀 fetchFarmById — id:', id);

  try {
    const { data, error } = await supabase
      .from('farms')
      .select(FARM_DETAIL_SELECT)
      .eq('id', id)
      .single();

    if (error) {
      console.log('[src/services/api/farms.ts] ❌ fetchFarmById error:', error.message, '| code:', error.code, '| details:', error.details);
      return undefined;
    }

    const mapped = mapRow(data);
    console.log('[src/services/api/farms.ts] ✅ fetchFarmById done — farm:', { id: mapped.id, name: mapped.name, owner: mapped.owner });
    return mapped;
  } catch (err: any) {
    console.log('[src/services/api/farms.ts] 💥 fetchFarmById catch — unexpected error:', err?.message ?? err);
    return undefined;
  }
};
