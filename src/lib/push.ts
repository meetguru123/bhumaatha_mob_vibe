import { PermissionsAndroid, Platform } from 'react-native';
import { getApp, getApps } from '@react-native-firebase/app';
import {
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
} from '@react-native-firebase/messaging';
import { removePushToken, savePushToken } from '../services/api/notifications';
import { openNotificationLink, parseLink } from './notificationLink';

/**
 * Phone push through Firebase Cloud Messaging. Does nothing until the app is
 * built with a google-services.json (no Firebase app is configured), so the
 * app works the same with or without it.
 */
let currentToken: string | null = null;

const firebaseReady = () => {
  try { return getApps().length > 0 && !!getApp(); } catch { return false; }
};

async function askPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  if (Number(Platform.Version) < 33) return true;
  const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  return res === PermissionsAndroid.RESULTS.GRANTED;
}

/** Registers this phone for the signed-in member and wires up taps. Returns a cleanup. */
export async function startPush(userId: string): Promise<() => void> {
  if (!firebaseReady()) return () => {};
  const messaging = getMessaging();
  const subs: (() => void)[] = [];
  try {
    if (await askPermission()) {
      currentToken = await getToken(messaging);
      if (currentToken) await savePushToken(userId, currentToken);
    }
    subs.push(onTokenRefresh(messaging, async token => {
      currentToken = token;
      await savePushToken(userId, token);
    }));
    // In the foreground the live bell + toast already show it; nothing else to do.
    subs.push(onMessage(messaging, async () => {}));
    // Tapped while the app was in the background.
    subs.push(onNotificationOpenedApp(messaging, msg => { openNotificationLink(parseLink(msg?.data?.link)); }));
    // Tapped while the app was closed.
    const first = await getInitialNotification(messaging);
    if (first) setTimeout(() => openNotificationLink(parseLink(first.data?.link)), 800);
  } catch {
    // Push is a bonus: never let it break sign-in.
  }
  return () => subs.forEach(u => u());
}

/** Stops sending to this phone (on sign-out). */
export async function stopPush() {
  if (currentToken) {
    try { await removePushToken(currentToken); } catch { /* ignore */ }
    currentToken = null;
  }
}
