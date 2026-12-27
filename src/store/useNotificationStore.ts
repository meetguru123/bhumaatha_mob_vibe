import { create } from 'zustand';
import { AppNotification, fetchUnreadCount, subscribeToNotifications } from '../services/api/notifications';
import { toast } from '../components/shop/Toast';
import { openNotificationLink } from '../lib/notificationLink';

/**
 * The bell's unread count, kept live: loaded once after sign-in, then bumped by
 * realtime inserts. A short toast shows new alerts while the app is open.
 */
interface State {
  unread: number;
  latest: AppNotification | null;
  start: (userId: string) => () => void;
  setUnread: (n: number) => void;
  refresh: () => Promise<void>;
}

export const useNotificationStore = create<State>((set, get) => ({
  unread: 0,
  latest: null,
  setUnread: n => set({ unread: Math.max(0, n) }),
  refresh: async () => {
    try { set({ unread: await fetchUnreadCount() }); } catch { /* offline: keep the old count */ }
  },
  start: userId => {
    get().refresh();
    return subscribeToNotifications(userId, n => {
      set(s => ({ unread: s.unread + 1, latest: n }));
      const text = n.title + (n.body ? ` · ${n.body}` : '');
      if (n.link?.screen) toast.success(text, { label: 'Open', onPress: () => openNotificationLink(n.link) });
      else toast.info(text);
    });
  },
}));
