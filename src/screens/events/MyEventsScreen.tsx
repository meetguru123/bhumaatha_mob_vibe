import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { ChoiceChips, TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { PrimaryButton } from '../../components/shop/ShopKit';
import { fetchMyTickets, Ticket } from '../../services/api/events';
import { peopleLabel } from '../../components/events/people';
import { Glyph, GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'MyEvents'>;
type Tab = 'upcoming' | 'past' | 'cancelled';

const bucket = (x: Ticket): Tab =>
  x.status === 'cancelled' || x.event?.status === 'cancelled' ? 'cancelled' : x.event?.past ? 'past' : 'upcoming';

const STATUS: Record<string, { icon: string; fg: string; bg: string }> = {
  confirmed: { icon: 'ticket-confirmation', fg: Colors.primaryDark, bg: Colors.primaryLight },
  attended: { icon: 'check-decagram', fg: Colors.success, bg: '#DDF5E6' },
  no_show: { icon: 'account-off-outline', fg: Colors.warning, bg: '#FFF1DB' },
  cancelled: { icon: 'close-circle-outline', fg: Colors.error, bg: '#FDE4E4' },
};

export const MyEventsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('upcoming');
  const q = useQuery({ queryKey: ['myTickets'], queryFn: fetchMyTickets });
  const all = q.data ?? [];
  const list = all.filter(x => bucket(x) === tab).sort((a, b) =>
    tab === 'upcoming' ? (a.event?.startIso ?? '').localeCompare(b.event?.startIso ?? '') : (b.event?.startIso ?? '').localeCompare(a.event?.startIso ?? ''));
  const count = (k: Tab) => all.filter(x => bucket(x) === k).length;

  const open = (id: string) => navigation.navigate('Tabs', { screen: 'Discover', params: { screen: 'EventDetail', params: { eventId: id } } });

  const render = ({ item: x }: { item: Ticket }) => {
    const st = x.event?.status === 'cancelled' && x.status !== 'cancelled' ? STATUS.cancelled : STATUS[x.status];
    const why = x.status === 'cancelled' || x.event?.status === 'cancelled'
      ? (x.cancelledBy === 'attendee' ? t('ev.youCancelled') : t('ev.cancelledByHost', { reason: x.event?.cancelReason ?? x.cancelReason?.replace(/^Event cancelled: /, '') ?? '' }))
      : null;
    return (
      <PressableScale style={styles.card} onPress={() => x.event && open(x.event.id)} to={0.98} disabled={!x.event}>
        <SmartImage uri={x.event?.image} style={styles.thumb} />
        <View style={styles.body}>
          <Text style={styles.title} numberOfLines={2}>{x.event?.title ?? t('ev.unavailable')}</Text>
          {x.event && <GlyphText name="calendar" style={styles.meta} numberOfLines={1}>{x.event.dateLabel} · {x.event.timeLabel}</GlyphText>}
          {!!x.event?.location && <GlyphText name="pin" style={styles.meta} numberOfLines={1}>{x.event.location}</GlyphText>}
          <View style={styles.footer}>
            <View style={[styles.pill, { backgroundColor: st.bg }]}>
              <Icon name={st.icon} size={13} color={st.fg} />
              <Text style={[styles.pillText, { color: st.fg }]}>{t(`ev.status.${x.event?.status === 'cancelled' ? 'cancelled' : x.status}`)}</Text>
            </View>
            {x.status !== 'cancelled' && <Text style={styles.code}>#{x.ticketCode}</Text>}
          </View>
          <Text style={styles.small}>
            {peopleLabel(t, x.adults, x.kids)}
            {x.total > 0 ? ` · ₹${x.total.toLocaleString('en-IN')} ${x.paid ? t('ev.paid') : t('ev.payAtVenue')}` : ` · ${t('ev.free')}`}
          </Text>
          {!!why && <Text style={styles.why} numberOfLines={2}>{why}</Text>}
        </View>
      </PressableScale>
    );
  };

  return (
    <View style={styles.root}>
      <TopBar title={t('ev.myTickets')} subtitle={t('ev.myTicketsSub')} onBack={() => navigation.goBack()} />
      <FlatList
        data={list}
        keyExtractor={x => x.id}
        renderItem={render}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={Colors.primary} />}
        ListHeaderComponent={
          <View style={styles.tabs}>
            <ChoiceChips<Tab>
              options={(['upcoming', 'past', 'cancelled'] as Tab[]).map(k => ({ key: k, label: `${t(`ev.tabs.${k}`)} · ${count(k)}` }))}
              value={tab} onChange={setTab} />
          </View>
        }
        ListEmptyComponent={q.isLoading ? (
          <View style={styles.gap}>{[0, 1, 2].map(i => <SkeletonBox key={i} height={130} borderRadius={Radius.lg} />)}</View>
        ) : (
          <View style={styles.empty}>
            <Glyph name="ticket" size={53} />
            <Text style={styles.emptyTitle}>{t(`ev.empty.${tab}`)}</Text>
            {tab === 'upcoming' && (
              <PrimaryButton label={t('ev.browse')} icon="calendar-search" style={styles.mt}
                onPress={() => navigation.navigate('Tabs', { screen: 'Discover', params: { screen: 'DiscoverScreen', params: { initialTab: 'events' } } })} />
            )}
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  list: { paddingHorizontal: Spacing.lg, gap: 12 },
  tabs: { marginBottom: 4 },
  gap: { gap: 12 },
  mt: { marginTop: 16 },
  card: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  thumb: { width: 84, height: 104, borderRadius: Radius.md, backgroundColor: Colors.primaryLight },
  body: { flex: 1 },
  title: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, lineHeight: 21 },
  meta: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 3 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  pillText: { fontSize: FontSize.xs, fontWeight: '800' },
  code: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.primaryDark, letterSpacing: 1 },
  small: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 6 },
  why: { fontSize: FontSize.xs, color: Colors.error, marginTop: 4, lineHeight: 16 },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textSecondary, marginTop: 10, textAlign: 'center' },
});
