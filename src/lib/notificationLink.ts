import { navigationRef } from '../navigation/navigationRef';
import type { NotificationLink } from '../services/api/notifications';

// Screens that live inside a tab rather than on the app stack.
const IN_TAB: Record<string, string> = {
  FarmProfile: 'Discover',
  EventDetail: 'Discover',
  SeedDetail: 'Discover',
  ForestSpaceDetail: 'Discover',
  ProductDetail: 'Marketplace',
  FarmShop: 'Marketplace',
  PostDetail: 'Community',
  CommunityScreen: 'Community',
};

/** Opens the screen an alert points to. Returns false when there is nowhere to go. */
export function openNotificationLink(link: NotificationLink | null | undefined): boolean {
  if (!link?.screen || !navigationRef.isReady()) return false;
  const params = link.params ?? undefined;
  try {
    const tab = IN_TAB[link.screen];
    if (tab) navigationRef.navigate('Tabs', { screen: tab, params: { screen: link.screen, params, initial: false } });
    else navigationRef.navigate(link.screen, params);
    return true;
  } catch {
    return false;
  }
}

/** Push payloads carry the link as a JSON string. */
export function parseLink(raw: unknown): NotificationLink | null {
  if (typeof raw !== 'string') return (raw as NotificationLink) ?? null;
  try { return JSON.parse(raw) as NotificationLink; } catch { return null; }
}
