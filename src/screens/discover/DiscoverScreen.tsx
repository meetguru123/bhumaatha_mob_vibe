import React, { useEffect, useRef, useState } from 'react';
import { Animated, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { DiscoverTabParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing, TAB_BAR_SPACE } from '../../constants/theme';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { fetchFarms } from '../../services/api/farms';
import { EventFull, fetchEvents } from '../../services/api/events';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { fetchSeeds } from '../../services/api/seeds';
import { fetchForestSpaces } from '../../services/api/forestSpaces';
import { ScreenHeader } from '../../components/nature/ScreenHeader';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { GradientOverlay } from '../../components/common/GradientOverlay';
import { Event, Farm, Seed } from '../../types';
import { ForestSpace } from '../../services/api/forestSpaces';
import { StatusScrim } from '../../components/common/StatusScrim';
import { VerifiedSheet } from '../../components/common/VerifiedSheet';
import { formatKm, sortByDistance, useUserLocation } from '../../lib/geo';
import { FadeIn } from '../../components/common/FadeIn';
import { Glyph, GlyphText, GlyphName } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<DiscoverTabParams, 'DiscoverScreen'>;
type Tab = 'farms' | 'events' | 'seeds' | 'forest';

const FOREST_FALLBACK = 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=800';
const TABS: { key: Tab; glyph: GlyphName }[] = [
  { key: 'farms', glyph: 'wheat' },
  { key: 'events', glyph: 'calendar' },
  { key: 'seeds', glyph: 'sprout' },
  { key: 'forest', glyph: 'tree' },
];

const AVAIL: Record<Seed['availability'], { bg: string; fg: string }> = {
  available: { bg: '#DDF5E6', fg: Colors.success },
  limited: { bg: '#FFF1DB', fg: Colors.warning },
  unavailable: { bg: '#FDE4E4', fg: Colors.error },
};

export const DiscoverScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const appNav = useAppNavigation();
  const [query, setQuery] = useState('');
  const scrollY = useRef(new Animated.Value(0)).current;
  const coords = useUserLocation();
  const [verifiedOpen, setVerifiedOpen] = useState(false);
  const initialTab = route.params?.initialTab;
  const [tab, setTab] = useState<Tab>(initialTab ?? 'farms');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab, route.params]);

  const farmsQ = useQuery({ queryKey: ['farms'], queryFn: () => fetchFarms() });
  const eventsQ = useQuery({ queryKey: ['events', 'all'], queryFn: () => fetchEvents() });
  const seedsQ = useQuery({ queryKey: ['seeds'], queryFn: () => fetchSeeds() });
  const forestQ = useQuery({ queryKey: ['forest_spaces'], queryFn: fetchForestSpaces });

  const q = query.trim().toLowerCase();
  const match = (...fields: (string | undefined)[]) => !q || fields.some(f => f?.toLowerCase().includes(q));

  const data: (Farm | Event | Seed | ForestSpace)[] =
    tab === 'farms' ? sortByDistance(farmsQ.data ?? [], coords).filter(f => match(f.name, f.location, f.owner))
      : tab === 'events' ? (eventsQ.data ?? []).filter(e => match(e.title, e.location))
        : tab === 'seeds' ? (seedsQ.data ?? []).filter(s => match(s.name, s.cropType, s.localName))
          : (forestQ.data ?? []).filter(f => match(f.name, f.description));

  const loading = { farms: farmsQ.isLoading, events: eventsQ.isLoading, seeds: seedsQ.isLoading, forest: forestQ.isLoading }[tab];
  const counts = { farms: farmsQ.data?.length, events: eventsQ.data?.length, seeds: seedsQ.data?.length, forest: forestQ.data?.length };
  const labels: Record<Tab, string> = { farms: t('discover.farms'), events: t('discover.events'), seeds: t('discover.seeds'), forest: t('discover.forest') };

  const header = (
    <View>
      <ScreenHeader title={t('discover.title')} subtitle={t('discover.subtitle')} />
      <View style={styles.search}>
        <Icon name="magnify" size={22} color={Colors.primary} />
        <TextInput
          style={styles.searchInput}
          placeholder={t('discover.searchPlaceholder')}
          placeholderTextColor={Colors.textMuted}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
        />
        {!!query && (
          <PressableScale onPress={() => setQuery('')} accessibilityLabel="Clear search">
            <Icon name="close-circle" size={20} color={Colors.textMuted} />
          </PressableScale>
        )}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {TABS.map(({ key, glyph }) => {
          const active = tab === key;
          return (
            <PressableScale key={key} onPress={() => setTab(key)} style={[styles.tab, active && styles.tabActive]}>
              <Glyph name={glyph} size={18} />
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{labels[key]}</Text>
              {counts[key] != null && (
                <View style={[styles.count, active && styles.countActive]}>
                  <Text style={[styles.countText, active && styles.countTextActive]}>{counts[key]}</Text>
                </View>
              )}
            </PressableScale>
          );
        })}
        <PressableScale onPress={() => appNav.navigate('Stays')} style={styles.tab} accessibilityRole="link">
          <Glyph name="home" size={18} />
          <Text style={styles.tabText}>{t('actions.stays')}</Text>
          <Icon name="chevron-right" size={16} color={Colors.textMuted} />
        </PressableScale>
      </ScrollView>
      {tab === 'events' && (
        <View style={styles.evActions}>
          <PressableScale style={styles.evAction} onPress={() => appNav.navigate('MyEvents')} accessibilityRole="button">
            <Icon name="ticket-confirmation-outline" size={18} color={Colors.primaryDark} />
            <Text style={styles.evActionText}>{t('ev.myTickets')}</Text>
          </PressableScale>
          <PressableScale style={[styles.evAction, styles.evActionSolid]} onPress={() => appNav.navigate('HostedEvents')} accessibilityRole="button">
            <Icon name="calendar-plus" size={18} color="#fff" />
            <Text style={[styles.evActionText, styles.evActionTextSolid]}>{t('ev.host.cta')}</Text>
          </PressableScale>
        </View>
      )}
    </View>
  );

  const renderPhotoCard = (title: string, sub: string, image: string | undefined, badge: string | null, onPress: () => void, extra?: string, km?: number) => (
    <PressableScale style={styles.photoCard} onPress={onPress} to={0.98}>
      <SmartImage uri={image} style={StyleSheet.absoluteFill} />
      <GradientOverlay start={0.35} toOpacity={0.9} />
      {badge && (
        <PressableScale style={styles.badge} onPress={() => setVerifiedOpen(true)} accessibilityLabel={t('verified.title')}>
          <Icon name="check-decagram" size={13} color={Colors.primary} />
          <Text style={styles.badgeText}>{badge}</Text>
        </PressableScale>
      )}
      {extra && <View style={styles.extra}><Text style={styles.extraText}>{extra}</Text></View>}
      <View style={styles.photoBody}>
        <Text style={styles.photoTitle} numberOfLines={2}>{title}</Text>
        <View style={styles.metaRow}>
          <Icon name="map-marker" size={14} color={Colors.lime} />
          <Text style={styles.photoSub} numberOfLines={1}>{km != null ? `${t('home.kmAway', { km: formatKm(km) })} · ` : ''}{sub}</Text>
        </View>
      </View>
      <View style={styles.go}><Icon name="arrow-top-right" size={18} color={Colors.primaryDark} /></View>
    </PressableScale>
  );

  const renderItem = ({ item }: { item: Farm | Event | Seed | ForestSpace }) => {
    if (tab === 'farms') {
      const f = item as Farm & { km?: number };
      return renderPhotoCard(f.name, f.location, f.images[0], f.verified ? t('verified.badge') : null, () => navigation.navigate('FarmProfile', { farmId: f.id }), f.owner, f.km);
    }
    if (tab === 'forest') {
      const f = item as ForestSpace;
      return renderPhotoCard(f.name, f.description || t('forestDetail.defaultAbout'), f.images[0] ?? FOREST_FALLBACK, null, () => navigation.navigate('ForestSpaceDetail', { forestSpaceId: f.id }), t('farmDetail.acres', { n: f.areaInAcres }));
    }
    if (tab === 'events') {
      const e = item as EventFull;
      const d = new Date(e.startIso);
      const low = e.spotsLeft != null && e.spotsLeft <= 5;
      return (
        <PressableScale style={styles.eventCard} onPress={() => navigation.navigate('EventDetail', { eventId: e.id })} to={0.98}>
          <View>
            <SmartImage uri={e.image} style={styles.eventImage} />
            {e.registered ? (
              <View style={[styles.evBadge, styles.evGoing]}><Icon name="check-circle" size={14} color="#fff" /><Text style={styles.evBadgeText}>{t('ev.going')}</Text></View>
            ) : e.spotsLeft === 0 ? (
              <View style={[styles.evBadge, styles.evFull]}><Text style={styles.evBadgeText}>{t('ev.full')}</Text></View>
            ) : low ? (
              <View style={[styles.evBadge, styles.evLow]}><Text style={styles.evBadgeText}>{t('ev.fewLeft', { n: e.spotsLeft })}</Text></View>
            ) : null}
            <View style={styles.evPrice}><Text style={styles.evPriceText}>{e.priceFrom > 0 ? t('ev.from', { price: `₹${e.priceFrom.toLocaleString('en-IN')}` }) : t('ev.free')}</Text></View>
          </View>
          <View style={styles.eventBody}>
            <View style={styles.dateBlock}>
              <Text style={styles.dateDay}>{d.getDate()}</Text>
              <Text style={styles.dateMon}>{d.toLocaleDateString('en-IN', { month: 'short' })}</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.eventTitle} numberOfLines={2}>{e.title}</Text>
              <GlyphText name="clock" style={styles.eventMeta} numberOfLines={1}>{e.multiDay ? e.dateLabel : e.timeLabel}</GlyphText>
              {!!e.location && <GlyphText name="pin" style={styles.eventMeta} numberOfLines={1}>{e.location}</GlyphText>}
              <Text style={styles.eventOrg} numberOfLines={1}>{t('eventDetail.host', { name: e.organizer })}</Text>
            </View>
          </View>
        </PressableScale>
      );
    }
    const s = item as Seed;
    const a = AVAIL[s.availability];
    return (
      <PressableScale style={styles.seedCard} onPress={() => navigation.navigate('SeedDetail', { seedId: s.id })}>
        {s.image ? <SmartImage uri={s.image} style={styles.seedImage} /> : (
          <View style={[styles.seedImage, styles.seedPlaceholder]}><Glyph name="sprout" size={53} /></View>
        )}
        <View style={styles.seedBody}>
          <Text style={styles.seedName} numberOfLines={1}>{s.name}</Text>
          {!!s.localName && <Text style={styles.seedLocal} numberOfLines={1}>{s.localName}</Text>}
          <View style={[styles.avail, { backgroundColor: a.bg }]}>
            <View style={[styles.availDot, { backgroundColor: a.fg }]} />
            <Text style={[styles.availText, { color: a.fg }]}>
              {s.exchangeType === 'sale' ? t('seedDetail.sale', { price: s.price ?? 0 }) : t(`seedDetail.${s.exchangeType ?? 'exchange'}`)}
            </Text>
          </View>
        </View>
      </PressableScale>
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <Animated.FlatList
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        key={tab === 'seeds' ? 'grid' : 'list'}
        data={data}
        numColumns={tab === 'seeds' ? 2 : 1}
        columnWrapperStyle={tab === 'seeds' ? styles.gridRow : undefined}
        keyExtractor={i => i.id}
        renderItem={info => <FadeIn index={info.index}>{renderItem(info)}</FadeIn>}
        ListHeaderComponent={header}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={farmsQ.isRefetching || eventsQ.isRefetching || seedsQ.isRefetching || forestQ.isRefetching}
            onRefresh={() => { farmsQ.refetch(); eventsQ.refetch(); seedsQ.refetch(); forestQ.refetch(); }}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
        ListEmptyComponent={loading ? (
          <View style={styles.pad}>{[0, 1, 2].map(i => <SkeletonBox key={i} height={220} borderRadius={Radius.lg} style={styles.skeleton} />)}</View>
        ) : (
          <View style={styles.empty}>
            <Glyph name="search" size={53} />
            <Text style={styles.emptyTitle}>{t('discover.emptyTitle')}</Text>
            <Text style={styles.emptySub}>{q ? t('discover.emptySearch') : t('discover.emptySub')}</Text>
          </View>
        )}
      />
      <StatusScrim scrollY={scrollY} until={160} />
      <VerifiedSheet visible={verifiedOpen} onClose={() => setVerifiedOpen(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  list: { paddingBottom: TAB_BAR_SPACE },
  pad: { paddingHorizontal: Spacing.lg },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: Spacing.lg, marginTop: -30,
    backgroundColor: Colors.surface, borderRadius: Radius.full, paddingHorizontal: 18, height: 56, ...Shadow.md,
  },
  searchInput: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, padding: 0 },
  tabs: { paddingHorizontal: Spacing.lg, gap: 10, paddingTop: 20, paddingBottom: 18 },
  tab: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, height: 44,
    borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  tabActive: { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  tabEmoji: { fontSize: 15 },
  tabText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textSecondary },
  tabTextActive: { color: '#fff' },
  count: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  countActive: { backgroundColor: Colors.lime },
  countText: { fontSize: 11, fontWeight: '800', color: Colors.primary },
  countTextActive: { color: Colors.primaryDark },
  photoCard: { height: 230, marginHorizontal: Spacing.lg, marginBottom: 18, borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.primaryLight, ...Shadow.md },
  badge: {
    position: 'absolute', top: 14, left: 14, flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(255,255,255,0.94)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full,
  },
  badgeText: { fontSize: 11, fontWeight: '800', color: Colors.primary },
  extra: { position: 'absolute', top: 14, right: 14, backgroundColor: 'rgba(11,61,46,0.6)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full },
  extraText: { fontSize: 11, fontWeight: '700', color: '#fff' },
  photoBody: { position: 'absolute', left: 18, right: 72, bottom: 18 },
  photoTitle: { color: '#fff', fontSize: FontSize.xl, fontWeight: '900', letterSpacing: -0.4, lineHeight: 26 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  photoSub: { color: 'rgba(255,255,255,0.88)', fontSize: FontSize.sm, flex: 1 },
  go: { position: 'absolute', right: 16, bottom: 18, width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.lime, alignItems: 'center', justifyContent: 'center' },
  eventCard: { marginHorizontal: Spacing.lg, marginBottom: 18, borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.surface, ...Shadow.sm },
  eventImage: { width: '100%', height: 170 },
  eventBody: { flexDirection: 'row', gap: 14, padding: 16, alignItems: 'center' },
  dateBlock: { width: 56, paddingVertical: 8, borderRadius: 16, backgroundColor: Colors.primaryLight, alignItems: 'center' },
  dateDay: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.primaryDark, lineHeight: 24 },
  dateMon: { fontSize: FontSize.xs, fontWeight: '800', color: Colors.primary, textTransform: 'uppercase' },
  eventTitle: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.textMain, letterSpacing: -0.3 },
  eventMeta: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 4 },
  eventOrg: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: '700', marginTop: 4 },
  evActions: { flexDirection: 'row', gap: 10, paddingHorizontal: Spacing.lg, marginBottom: 16 },
  evAction: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  evActionSolid: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  evActionText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primaryDark },
  evActionTextSolid: { color: '#fff' },
  evBadge: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full },
  evGoing: { backgroundColor: Colors.success },
  evFull: { backgroundColor: Colors.error },
  evLow: { backgroundColor: Colors.warning },
  evBadgeText: { color: '#fff', fontSize: FontSize.xs, fontWeight: '900' },
  evPrice: { position: 'absolute', top: 12, right: 12, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full, backgroundColor: 'rgba(255,255,255,0.95)' },
  evPriceText: { fontSize: FontSize.xs, fontWeight: '900', color: Colors.primaryDark },
  gridRow: { paddingHorizontal: Spacing.lg, gap: 14 },
  seedCard: { flex: 1, marginBottom: 14, borderRadius: Radius.md, overflow: 'hidden', backgroundColor: Colors.surface, ...Shadow.sm },
  seedImage: { width: '100%', height: 120 },
  seedPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryLight },
  seedEmoji: { fontSize: 44 },
  seedBody: { padding: 12 },
  seedName: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  seedLocal: { fontSize: FontSize.xs, color: Colors.secondary, fontStyle: 'italic', marginTop: 2 },
  avail: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 9, paddingVertical: 4, borderRadius: Radius.full },
  availDot: { width: 6, height: 6, borderRadius: 3 },
  availText: { fontSize: 11, fontWeight: '800', textTransform: 'capitalize' },
  skeleton: { marginBottom: 18 },
  empty: { alignItems: 'center', paddingHorizontal: Spacing.xl, paddingVertical: Spacing.xxl },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, marginTop: 10 },
  emptySub: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center', marginTop: 6 },
});
