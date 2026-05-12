import { supabase } from '../../lib/supabase';
import { mockForestSpaces } from '../mock/forestSpaces';

export interface ForestSpace {
  id: string;
  name: string;
  areaInAcres: number;
  images: string[];
  lat: number;
  lng: number;
  description: string;
  registeredBy: string;
}

export const fetchForestSpaces = async (): Promise<ForestSpace[]> => {
  if (__DEV__) return mockForestSpaces;
  const { data, error } = await supabase
    .from('forest_spaces')
    .select('id, name, area_in_acres, photos, lat, long, description, registered_by')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map(row => ({
    id: row.id,
    name: row.name ?? '',
    areaInAcres: row.area_in_acres ?? 0,
    images: row.photos ?? [],
    lat: row.lat ?? 0,
    lng: row.long ?? 0,
    description: row.description ?? '',
    registeredBy: row.registered_by ?? '',
  }));
};
