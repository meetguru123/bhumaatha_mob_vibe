import { supabase } from '../../lib/supabase';

export type NotificationLink = { screen?: string; params?: Record<string, unknown>; admin_path?: string };

export interface AppNotification {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  link: NotificationLink;
  is_read: boolean;
  created_at: string;
}

const COLS = 'id, kind, title, body, link, is_read, created_at';

export async function fetchNotifications(limit = 60): Promise<AppNotification[]> {
  const { data, error } = await supabase.from('notifications').select(COLS).order('created_at', { ascending: false }).limit(limit);
  if (error) throw error;
  return (data ?? []) as AppNotification[];
}

export async function fetchUnreadCount(): Promise<number> {
  const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('is_read', false);
  return count ?? 0;
}

export async function markRead(ids: string[]) {
  if (!ids.length) return;
  await supabase.from('notifications').update({ is_read: true }).in('id', ids);
}

export async function markAllRead() {
  await supabase.from('notifications').update({ is_read: true }).eq('is_read', false);
}

export async function clearNotification(id: string) {
  await supabase.from('notifications').delete().eq('id', id);
}

/** Calls `onNew` for every alert created for this member while the app is open. */
export function subscribeToNotifications(userId: string, onNew: (n: AppNotification) => void) {
  const channel = supabase
    .channel(`notifications:${userId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, payload =>
      onNew(payload.new as AppNotification))
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

// ── Push tokens & preferences ────────────────────────────────────────────────
export async function savePushToken(userId: string, token: string) {
  await supabase.from('push_tokens').upsert({ token, user_id: userId, platform: 'android', updated_at: new Date().toISOString() });
}

export async function removePushToken(token: string) {
  await supabase.from('push_tokens').delete().eq('token', token);
}

export async function fetchNotifyPrefs(userId: string): Promise<{ email: boolean; push: boolean }> {
  const { data } = await supabase.from('users').select('notify_email, notify_push').eq('id', userId).maybeSingle();
  return { email: data?.notify_email ?? true, push: data?.notify_push ?? true };
}

export async function saveNotifyPrefs(userId: string, prefs: { email?: boolean; push?: boolean }) {
  const patch: Record<string, boolean> = {};
  if (prefs.email !== undefined) patch.notify_email = prefs.email;
  if (prefs.push !== undefined) patch.notify_push = prefs.push;
  const { error } = await supabase.from('users').update(patch).eq('id', userId);
  if (error) throw error;
}
