import { supabase } from '../../lib/supabase';

export interface MyProfile {
  firstName: string;
  lastName: string;
  email: string;
  city: string;
  state: string;
  bio: string;
  avatarUrl: string | null;
  notifyPush: boolean;
  notifyEmail: boolean;
  deletionRequestedAt: string | null;
}

export const fetchMyProfile = async (userId: string): Promise<MyProfile> => {
  const { data, error } = await supabase
    .from('users')
    .select('first_name, last_name, email, city, state, bio, avatar_url, notify_push, notify_email, deletion_requested_at')
    .eq('id', userId)
    .single();
  if (error) throw new Error(error.message);
  return {
    firstName: data.first_name ?? '',
    lastName: data.last_name ?? '',
    email: data.email ?? '',
    city: data.city ?? '',
    state: data.state ?? '',
    bio: data.bio ?? '',
    avatarUrl: data.avatar_url ?? null,
    notifyPush: data.notify_push !== false,
    notifyEmail: data.notify_email !== false,
    deletionRequestedAt: data.deletion_requested_at ?? null,
  };
};

export const saveMyProfile = async (userId: string, p: Omit<MyProfile, 'deletionRequestedAt'>) => {
  const clean = (v: string) => v.trim() || null;
  const { error } = await supabase.from('users').update({
    first_name: clean(p.firstName),
    last_name: clean(p.lastName),
    email: clean(p.email),
    city: clean(p.city),
    state: clean(p.state),
    bio: clean(p.bio),
    avatar_url: p.avatarUrl,
    notify_push: p.notifyPush,
    notify_email: p.notifyEmail,
  }).eq('id', userId);
  if (error) throw new Error(error.message);
};

/** Asks the team to delete my account. They check open bookings and orders first. */
export const requestAccountDeletion = async (reason?: string) => {
  const { error } = await supabase.rpc('request_account_deletion', { p_reason: reason?.trim() || null });
  if (error) throw new Error(error.message);
};

export const cancelAccountDeletion = async () => {
  const { error } = await supabase.rpc('cancel_account_deletion');
  if (error) throw new Error(error.message);
};
