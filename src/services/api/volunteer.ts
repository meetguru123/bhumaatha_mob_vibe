import { VolunteerListing } from '../../types';
import { supabase } from '../../lib/supabase';

export const fetchVolunteerListings = async (): Promise<VolunteerListing[]> => {
  const { data, error } = await supabase
    .from('volunteers')
    .select('id, user_id, bio, availability, hours_contributed, is_active')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map(row => ({
    id: row.id,
    farmName: '',
    farmId: row.user_id ?? '',
    location: '',
    duration: row.availability ?? '',
    skills: [],
    accommodation: false,
    meals: false,
    description: row.bio ?? '',
    startDate: '',
  }));
};
