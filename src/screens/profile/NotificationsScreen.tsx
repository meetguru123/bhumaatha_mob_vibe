import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, Switch, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { toast } from '../../components/shop/Toast';
import {
  AppNotification,
  fetchNotifications,
  fetchNotifyPrefs,
  markAllRead,
  markRead,
  saveNotifyPrefs,
} from '../../services/api/notifications';
import { openNotificationLink } from '../../lib/notificationLink';
import { useAuthStore } from '../../store/useAuthStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import { FadeIn } from '../../components/common/FadeIn';

type Props = NativeStackScreenProps<AppStackParams, 'Notifications'>;

// Icon + colour per kind of alert, so the list scans at a glance.
const LOOK: { match: RegExp; icon: string; color: string; bg: string }[] = [
  { match: /^review_(new|reply|low|hidden)/, icon: 'star-half-full', color: '#CA8A04', bg: '#FEF9C3' },
  { match: /blog/, icon: 'book-open-page-variant', color: '#0B3D2E', bg: '#DDF5E6' },
  { match: /team_message/, icon: 'bullhorn-outline', color: '#1F7A4D', bg: '#DDF5E6' },
  { match: /post_|comment|community/, icon: 'forum-outline', color: '#2563EB', bg: '#E0EAFF' },
  { match: /approved|live/, icon: 'check-decagram', color: '#1F7A4D', bg: '#DDF5E6' },
  { match: /updated/, icon: 'calendar-alert', color: '#B45309', bg: '#FEF3C7' },
  { match: /changes/, icon: 'pencil-circle', color: '#B45309', bg: '#FEF3C7' },
  { match: /cancel|dropped/, icon: 'close-circle', color: '#B91C1C', bg: '#FEE2E2' },
  { match: /refund/, icon: 'cash-refund', color: '#0E7490', bg: '#CFFAFE' },
  { match: /booking/, icon: 'home-heart', color: '#7C3AED', bg: '#EDE9FE' },
  { match: /regist|volunteer/, icon: 'calendar-check', color: '#C2185B', bg: '#FCE7EE' },
  { match: /badge/, icon: 'star-circle', color: '#CA8A04', bg: '#FEF9C3' },
  { match: /order|ship|deliver/, icon: 'package-variant', color: '#E0600F', bg: '#FFE0C2' },
  { match: /review/, icon: 'clipboard-text-clock', color: '#0B3D2E', bg: '#E3ECE5' },
];
const look = (kind: string) => LOOK.find(l => l.match.test(kind)) ?? { icon: 'bell', color: Colors.primary, bg: Colors.primaryLight };

export const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const userId = useAuthStore(s => s.user?.id);
  const setUnread = useNotificationStore(s => s.setUnread);
  const latest = useNotificationStore(s => s.latest);
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, refetch } = useQuery({ queryKey: ['notifications'], queryFn: () => fetchNotifications() });
  const { data: prefs } = useQuery({ queryKey: ['notifyPrefs', userId], queryFn: () => fetchNotifyPrefs(userId!), enabled: !!userId });

  // A new alert arrived while this screen is open: show it.
  useEffect(() => { if (latest) refetch(); }, [latest, refetch]);

  // Opening the list counts as seeing everything in it.
  useEffect(() => {
    const unread = (data ?? []).filter(n => !n.is_read);
    if (!unread.length) return;
    setUnread(0);
    const timer = setTimeout(() => {
      markRead(unread.map(n => n.id)).catch(() => {});
    }, 1200);
    return () => clearTimeout(timer);
  }, [data, setUnread]);

  const sections = useMemo(() => {
    const list = data ?? [];
    const fresh = list.filter(n => !n.is_read);
    const old = list.filter(n => n.is_read);
    return [
      ...(fresh.length ? [{ key: 'new', title: t('nt.new'), data: fresh }] : []),
      ...(old.length ? [{ key: 'old', title: t('nt.earlier'), data: old }] : []),
    ];
  }, [data, t]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const ago = (iso: string) => {
    const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return t('nt.justNow');
    if (m < 60) return t('nt.minAgo', { n: m });
    if (m < 60 * 24) return t('nt.hrAgo', { n: Math.floor(m / 60) });
    return t('nt.dayAgo', { n: Math.floor(m / 1440) });
  };

  async function togglePref(key: 'email' | 'push', value: boolean) {
    if (!userId) return;
    qc.setQueryData(['notifyPrefs', userId], { ...(prefs ?? { email: true, push: true }), [key]: value });
    try {
      await saveNotifyPrefs(userId, { [key]: value });
      toast.success(t('nt.saved'));
    } catch {
      qc.invalidateQueries({ queryKey: ['notifyPrefs', userId] });
      toast.error(t('nt.saveFailed'));
    }
  }

  const open = (n: AppNotification) => { openNotificationLink(n.link); };

  const renderItem = ({ item }: { item: AppNotification }) => {
    const l = look(item.kind);
    const tappable = !!item.link?.screen;
    return (
      <PressableScale style={[styles.item, !item.is_read && styles.itemNew]} onPress={() => open(item)} disabled={!tappable} to={0.98}>
        <View style={[styles.icon, { backgroundColor: l.bg }]}>
          <Icon name={l.icon} size={22} color={l.color} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.itemTitle}>{item.title}</Text>
          {!!item.body && <Text style={styles.itemBody} numberOfLines={3}>{item.body}</Text>}
          <Text style={styles.itemTime}>{ago(item.created_at)}</Text>
        </View>
        {!item.is_read && <View style={styles.dot} />}
        {tappable && <Icon name="chevron-right" size={20} color={Colors.textMuted} />}
      </PressableScale>
    );
  };

  const header = (
    <View style={styles.prefs}>
      <Text style={styles.prefsTitle}>{t('nt.settings')}</Text>
      <PrefRow icon="bell-ring-outline" title={t('nt.inApp')} sub={t('nt.inAppSub')} value disabled />
      <PrefRow icon="cellphone-message" title={t('nt.push')} sub={t('nt.pushSub')} value={prefs?.push ?? true} onChange={v => togglePref('push', v)} />
      <PrefRow icon="email-outline" title={t('nt.email')} sub={t('nt.emailSub')} value={prefs?.email ?? true} onChange={v => togglePref('email', v)} />
    </View>
  );

  return (
    <View style={styles.root}>
      <TopBar
        title={t('nt.title')}
        onBack={() => navigation.goBack()}
        right={
          sections.some(s => s.key === 'new') ? (
            <PressableScale onPress={() => { markAllRead().then(() => refetch()); setUnread(0); }} style={styles.markAll}>
              <Text style={styles.markAllText}>{t('nt.markAll')}</Text>
            </PressableScale>
          ) : undefined
        }
      />
      {isLoading ? (
        <View style={styles.pad}>
          {[0, 1, 2, 3].map(i => <SkeletonBox key={i} height={76} borderRadius={Radius.lg} />)}
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={n => n.id}
          renderItem={info => <FadeIn index={info.index}>{renderItem(info)}</FadeIn>}
          renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}><Icon name="bell-sleep-outline" size={34} color={Colors.primary} /></View>
              <Text style={styles.emptyTitle}>{t('nt.empty')}</Text>
              <Text style={styles.emptySub}>{t('nt.emptySub')}</Text>
            </View>
          }
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} colors={[Colors.primary]} />}
        />
      )}
    </View>
  );
};

const PrefRow: React.FC<{ icon: string; title: string; sub: string; value: boolean; disabled?: boolean; onChange?: (v: boolean) => void }> = ({ icon, title, sub, value, disabled, onChange }) => (
  <View style={styles.prefRow}>
    <Icon name={icon} size={20} color={Colors.primary} />
    <View style={styles.flex}>
      <Text style={styles.prefName}>{title}</Text>
      <Text style={styles.prefSub}>{sub}</Text>
    </View>
    <Switch value={value} disabled={disabled} onValueChange={onChange} trackColor={{ false: Colors.border, true: Colors.primaryBright }} thumbColor="#fff" />
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { padding: Spacing.lg, gap: 10 },
  list: { padding: Spacing.lg, paddingBottom: 40 },
  markAll: { paddingHorizontal: 10, paddingVertical: 6 },
  markAllText: { color: Colors.primary, fontWeight: '700', fontSize: FontSize.sm },
  prefs: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.md, ...Shadow.sm },
  prefsTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain, marginBottom: 4 },
  prefRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  prefName: { fontSize: FontSize.md, fontWeight: '600', color: Colors.textMain },
  prefSub: { fontSize: FontSize.xs, color: Colors.textMuted },
  section: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textSecondary, marginTop: Spacing.md, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 14, marginBottom: 8, ...Shadow.sm },
  itemNew: { borderWidth: 1.5, borderColor: Colors.primaryBright },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  itemTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  itemBody: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 2, lineHeight: 19 },
  itemTime: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 4 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: Colors.primaryBright },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.textMain },
  emptySub: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center', marginTop: 6, lineHeight: 20 },
});
