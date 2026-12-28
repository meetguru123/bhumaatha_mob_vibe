import { supabase } from '../../lib/supabase';

export interface VolunteerProfile {
  id: string;
  bio: string;
  availability: string;
  hours: number;
  isActive: boolean;
}

export interface VolunteerSignup {
  eventId: string;
  status: 'assigned' | 'attended' | 'no_show';
}

export const fetchMyVolunteerProfile = async (userId: string): Promise<VolunteerProfile | null> => {
  const { data, error } = await supabase
    .from('volunteers')
    .select('id, bio, availability, hours_contributed, is_active')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return { id: data.id, bio: data.bio ?? '', availability: data.availability ?? '', hours: data.hours_contributed ?? 0, isActive: data.is_active };
};

/** Creates (or updates) the user's volunteer profile. */
export const saveVolunteerProfile = async (userId: string, bio: string, availability: string): Promise<VolunteerProfile> => {
  const { data, error } = await supabase
    .from('volunteers')
    .upsert({ user_id: userId, bio: bio.trim(), availability, is_active: true }, { onConflict: 'user_id' })
    .select('id, bio, availability, hours_contributed, is_active')
    .single();
  if (error) throw new Error(error.message);
  return { id: data.id, bio: data.bio ?? '', availability: data.availability ?? '', hours: data.hours_contributed ?? 0, isActive: data.is_active };
};

export const fetchMySignups = async (volunteerId: string): Promise<VolunteerSignup[]> => {
  const { data, error } = await supabase.from('volunteer_events').select('event_id, status').eq('volunteer_id', volunteerId);
  if (error) throw new Error(error.message);
  return (data ?? []).map(r => ({ eventId: r.event_id, status: r.status }));
};

/** Offers the volunteer's help at an event. Organisers see it in the admin panel. */
export const signUpForEvent = async (volunteerId: string, eventId: string) => {
  const { error } = await supabase
    .from('volunteer_events')
    .insert({ volunteer_id: volunteerId, event_id: eventId, status: 'assigned', notes: 'Self sign-up from the BHUMAATHA app' });
  if (error && !/duplicate/i.test(error.message)) throw new Error(error.message);
};

export const withdrawFromEvent = async (volunteerId: string, eventId: string) => {
  const { error } = await supabase.from('volunteer_events').delete().eq('volunteer_id', volunteerId).eq('event_id', eventId);
  if (error) throw new Error(error.message);
};
