import { Farm, CategoryKey } from '../../types';
import { supabase } from '../../lib/supabase';

const BASE = 'id, name, address, lat, long, photos, description, verification_status, rejection_reason, owner1, is_cattle, is_stay, is_active, area_in_acres, phone1, public_profiles!owner1(first_name, last_name)';

// `practices` arrives with migration 012. Until then we query without it.
let hasPractices: boolean | null = null;
const isMissingColumn = (msg?: string) => !!msg && /practices/.test(msg) && /(does not exist|could not find|schema cache)/i.test(msg);

async function selectFarms<T>(build: (cols: string) => PromiseLike<{ data: T | null; error: { message: string } | null }>) {
  if (hasPractices !== false) {
    const res = await build(`${BASE}, practices`);
    if (!res.error) { hasPractices = true; return res; }
    if (!isMissingColumn(res.error.message)) return res;
    hasPractices = false;
  }
  return build(BASE);
}

function mapRow(row: any): Farm {
  const ownerData = row.public_profiles as any;
  const owner = ownerData
    ? [ownerData.first_name, ownerData.last_name].filter(Boolean).join(' ') || 'Farmer'
    : 'Farmer';

  return {
    id: row.id,
    name: row.name ?? '',
    owner,
    ownerId: row.owner1,
    location: row.address ?? '',
    lat: row.lat ?? 0,
    lng: row.long ?? 0,
    // Only what the farmer actually declared — never inferred.
    methods: (row.practices ?? []) as CategoryKey[],
    practices: (row.practices ?? []) as CategoryKey[],
    images: row.photos ?? [],
    description: row.description ?? '',
    verified: row.verification_status === 'approved',
    status: row.verification_status ?? 'pending',
    rejectionReason: row.rejection_reason ?? undefined,
    phone: row.phone1 || ownerData?.phone || undefined,
    isCattle: !!row.is_cattle,
    isStay: !!row.is_stay,
    areaAcres: row.area_in_acres ?? undefined,
  };
}

export const fetchFarms = async (): Promise<Farm[]> => {
  const { data, error } = await selectFarms<any[]>(cols => supabase
    .from('farms')
    .select(cols)
    .eq('is_active', true)
    .eq('verification_status', 'approved')
    .order('created_at', { ascending: false }));
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapRow);
};

export const fetchFarmById = async (id: string): Promise<Farm | undefined> => {
  const { data, error } = await selectFarms<any>(cols => supabase.from('farms').select(cols).eq('id', id).single());
  if (error || !data) return undefined;
  return mapRow(data);
};

/** Farms the signed-in user registered, any status. */
export const fetchMyFarms = async (userId: string): Promise<Farm[]> => {
  const { data, error } = await selectFarms<any[]>(cols => supabase
    .from('farms').select(cols).eq('owner1', userId).order('created_at', { ascending: false }));
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapRow);
};

export interface NewFarm {
  name: string;
  address: string;
  areaAcres?: number;
  phone: string;
  isCattle: boolean;
  isStay: boolean;
  description: string;
  practices: CategoryKey[];
  lat?: number;
  lng?: number;
  photos?: string[];
}

/** Submits a farm for admin verification (status = pending). */
export const registerFarm = async (userId: string, f: NewFarm) => {
  const row: Record<string, unknown> = {
    name: f.name.trim(),
    owner1: userId,
    address: f.address.trim(),
    area_in_acres: f.areaAcres ?? null,
    phone1: f.phone.trim(),
    is_cattle: f.isCattle,
    is_stay: f.isStay,
    description: f.description.trim(),
    lat: f.lat ?? null,
    long: f.lng ?? null,
    photos: f.photos ?? [],
    verification_status: 'pending',
    is_active: true,
  };
  if (hasPractices !== false) row.practices = f.practices;
  let { error } = await supabase.from('farms').insert(row);
  if (error && isMissingColumn(error.message)) {
    hasPractices = false;
    delete row.practices;
    // Keep the declaration so admins still see it while reviewing.
    row.description = `${row.description}\n\nPractices: ${f.practices.join(', ')}`.trim();
    ({ error } = await supabase.from('farms').insert(row));
  }
  if (error) throw new Error(error.message);
};

/**
 * Saves changes to one of my farms. A farm the team sent back goes to them for
 * another look (the database also enforces this for members).
 */
export const updateFarm = async (farmId: string, f: NewFarm, resubmit = false) => {
  const row: Record<string, unknown> = {
    name: f.name.trim(),
    address: f.address.trim(),
    area_in_acres: f.areaAcres ?? null,
    phone1: f.phone.trim(),
    is_cattle: f.isCattle,
    is_stay: f.isStay,
    description: f.description.trim(),
    photos: f.photos ?? [],
  };
  if (resubmit) row.verification_status = 'pending';
  if (f.lat != null && f.lng != null) { row.lat = f.lat; row.long = f.lng; }
  if (hasPractices !== false) row.practices = f.practices;
  const { error } = await supabase.from('farms').update(row).eq('id', farmId);
  if (error) throw new Error(error.message);
};
