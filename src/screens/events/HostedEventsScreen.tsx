import React from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { PrimaryButton } from '../../components/shop/ShopKit';
import { EventFull, fetchMyHostedEvents } from '../../services/api/events';
import { Glyph, GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'HostedEvents'>;

export type HostState = 'pending' | 'rejected' | 'live' | 'cancelled' | 'ended';
export const hostState = (e: EventFull): HostState =>
  e.status === 'cancelled' ? 'cancelled' : e.review === 'pending' ? 'pending' : e.review === 'rejected' ? 'rejected' : e.past ? 'ended' : 'live';

export const HOST_PILL: Record<HostState, { icon: string; fg: string; bg: string }> = {
  pending: { icon: 'progress-clock', fg: '#8A5A00', bg: '#FFF1DB' },
  rejected: { icon: 'alert-circle-outline', fg: Colors.error, bg: '#FDE4E4' },
  live: { icon: 'broadcast', fg: Colors.success, bg: '#DDF5E6' },
  cancelled: { icon: 'calendar-remove', fg: Colors.error, bg: '#FDE4E4' },
  ended: { icon: 'history', fg: Colors.textSecondary, bg: Colors.primaryLight },
};

export const HostedEventsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const q = useQuery({ queryKey: ['hostedEvents'], queryFn: fetchMyHostedEvents });

  const render = ({ item: e }: { item: EventFull }) => {
    const st = hostState(e);
    const pill = HOST_PILL[st];
    const editable = st === 'pending' || st === 'rejected';
    return (
      <PressableScale style={styles.card} to={0.98}
        onPress={() => (editable ? navigation.navigate('HostEvent', { eventId: e.id }) : navigation.navigate('ManageEvent', { eventId: e.id }))}>
        <SmartImage uri={e.image} style={styles.thumb} />
        <View style={styles.body}>
          <View style={[styles.pill, { backgroundColor: pill.bg }]}>
            <Icon name={pill.icon} size={13} color={pill.fg} />
            <Text style={[styles.pillText, { color: pill.fg }]}>{t(`ev.host.state.${st}`)}</Text>
          </View>
          <Text style={styles.title} numberOfLines={2}>{e.title}</Text>
          <GlyphText name="calendar" style={styles.meta} numberOfLines={1}>{e.dateLabel} · {e.timeLabel}</GlyphText>
          {st === 'rejected' && !!e.rejectionReason && <Text style={styles.why} numberOfLines={2}>{e.rejectionReason}</Text>}
          {(st === 'live' || st === 'ended') && (
            <GlyphText name="people" style={styles.seats}>
              {e.capacity ? t('ev.host.seats', { taken: e.taken, total: e.capacity }) : t('ev.host.seatsNoCap', { taken: e.taken })}
            </GlyphText>
          )}
          <Text style={styles.action}>{editable ? t('ev.host.editResubmit') : t('ev.host.manage')} ›</Text>
        </View>
      </PressableScale>
    );
  };

  return (
    <View style={styles.root}>
      <TopBar title={t('ev.host.myEvents')} subtitle={t('ev.host.myEventsSub')} onBack={() => navigation.goBack()}
        right={
          <PressableScale style={styles.add} onPress={() => navigation.navigate('HostEvent')} accessibilityLabel={t('ev.host.new')}>
            <Icon name="plus" size={22} color="#fff" />
          </PressableScale>
        } />
      <FlatList
        data={q.data ?? []}
        keyExtractor={e => e.id}
        renderItem={render}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={Colors.primary} />}
        ListEmptyComponent={q.isLoading ? (
          <View style={styles.gap}>{[0, 1].map(i => <SkeletonBox key={i} height={130} borderRadius={Radius.lg} />)}</View>
        ) : (
          <View style={styles.empty}>
            <Glyph name="wheat" size={53} />
            <Text style={styles.emptyTitle}>{t('ev.host.emptyTitle')}</Text>
            <Text style={styles.emptyBody}>{t('ev.host.emptyBody')}</Text>
            <PrimaryButton label={t('ev.host.new')} icon="calendar-plus" onPress={() => navigation.navigate('HostEvent')} style={styles.mt} />
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  list: { paddingHorizontal: Spacing.lg, gap: 12 },
  gap: { gap: 12 },
  mt: { marginTop: 18, alignSelf: 'stretch' },
  add: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  card: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  thumb: { width: 84, height: 112, borderRadius: Radius.md, backgroundColor: Colors.primaryLight },
  body: { flex: 1 },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  pillText: { fontSize: FontSize.xs, fontWeight: '800' },
  title: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginTop: 6, lineHeight: 21 },
  meta: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 3 },
  why: { fontSize: FontSize.xs, color: Colors.error, marginTop: 4 },
  seats: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 4, fontWeight: '700' },
  action: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '800', marginTop: 6 },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 10, textAlign: 'center' },
  emptyBody: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 6, textAlign: 'center', lineHeight: 22 },
});
