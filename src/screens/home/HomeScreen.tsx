import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, FlatList, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MainTabParams, HomeTabParams } from '../../navigation/types';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Colors, FontSize, Radius, Shadow, Spacing, TAB_BAR_SPACE } from '../../constants/theme';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { ALL_ROLES, useAuthStore } from '../../store/useAuthStore';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { fetchEvents } from '../../services/api/events';
import { fetchFarms, fetchMyFarms } from '../../services/api/farms';
import { fetchCatalog } from '../../services/shop/api';
import { fetchPosts } from '../../services/api/community';
import { fetchForestSpaces } from '../../services/api/forestSpaces';
import { fetchSeeds } from '../../services/api/seeds';
import { fetchMyVolunteerProfile } from '../../services/api/volunteer';
import { formatKm, NEAR_YOU_KM, sortByDistance, useUserLocation } from '../../lib/geo';
import { PostCard } from '../../components/community/PostCard';
import { ProductTile } from '../../components/shop/ProductTile';
import { NatureScene } from '../../components/nature/NatureScene';
import { PressableScale } from '../../components/common/PressableScale';
import { GradientOverlay } from '../../components/common/GradientOverlay';
import { SmartImage } from '../../components/common/SmartImage';
import { StatusScrim } from '../../components/common/StatusScrim';
import { VerifiedSheet } from '../../components/common/VerifiedSheet';
import { AutoCarousel, Slide } from '../../components/home/AutoCarousel';
import { StoriesRail, StoryItem } from '../../components/stories/StoriesRail';
import { StoryViewer } from '../../components/stories/StoryViewer';
import { UserRole } from '../../types';

type Props = CompositeScreenProps<NativeStackScreenProps<HomeTabParams, 'HomeScreen'>, BottomTabScreenProps<MainTabParams>>;
type SectionKey = 'farms' | 'events' | 'forests' | 'products' | 'community';
/** "For you" blends all of the user's roles; a role lens previews one role without changing the profile. */
type Lens = 'forYou' | UserRole;
const LENS_EMOJI: Record<UserRole, string> = { farmer: '🌾', consumer: '🛒', volunteer: '🤝', explorer: '📸' };
const ALL_SECTIONS: SectionKey[] = ['farms', 'events', 'forests', 'products', 'community'];

const FOREST_FALLBACK = 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=800';
const SCENE_H = 230;

// What each kind of user sees first.
const SECTION_ORDER: Record<UserRole, SectionKey[]> = {
  farmer: ['farms', 'events', 'community', 'forests', 'products'],
  consumer: ['products', 'farms', 'events', 'forests', 'community'],
  volunteer: ['events', 'farms', 'forests', 'community', 'products'],
  explorer: ['forests', 'farms', 'events', 'community', 'products'],
};

type Action = { key: string; icon: string; color: string; bg: string };
const ACTIONS: Record<UserRole, Action[]> = {
  farmer: [
    { key: 'myFarm', icon: 'barn', color: '#1F7A4D', bg: '#DDF5E6' },
    { key: 'shareSeeds', icon: 'seed-outline', color: '#8B5E1A', bg: '#F6EAD4' },
    { key: 'hostStay', icon: 'home-heart', color: '#A66300', bg: '#FFF4DC' },
    { key: 'community', icon: 'account-group-outline', color: '#2563EB', bg: '#E0EAFF' },
  ],
  consumer: [
    { key: 'findFarms', icon: 'map-search-outline', color: '#1F7A4D', bg: '#DDF5E6' },
    { key: 'buyProduce', icon: 'basket-outline', color: '#E65100', bg: '#FFE9D6' },
    { key: 'stays', icon: 'home-heart', color: '#2E7D32', bg: '#E3F3E1' },
    { key: 'events', icon: 'calendar-star', color: '#AD1457', bg: '#FCE4EE' },
  ],
  volunteer: [
    { key: 'volunteer', icon: 'hand-heart-outline', color: '#C62828', bg: '#FDE4E4' },
    { key: 'events', icon: 'calendar-star', color: '#AD1457', bg: '#FCE4EE' },
    { key: 'findFarms', icon: 'map-search-outline', color: '#1F7A4D', bg: '#DDF5E6' },
    { key: 'forests', icon: 'pine-tree', color: '#2E7D32', bg: '#E3F3E1' },
  ],
  explorer: [
    { key: 'forests', icon: 'pine-tree', color: '#2E7D32', bg: '#E3F3E1' },
    { key: 'findFarms', icon: 'map-search-outline', color: '#1F7A4D', bg: '#DDF5E6' },
    { key: 'stays', icon: 'home-heart', color: '#2E7D32', bg: '#E3F3E1' },
    { key: 'events', icon: 'calendar-star', color: '#AD1457', bg: '#FCE4EE' },
  ],
};

/** Round-robin merge so every role gets its most important action near the front; no duplicates. */
function mergeActions(lists: Action[][], cap: number): Action[] {
  const out: Action[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < 4; i++) {
    for (const list of lists) {
      const a = list[i];
      if (a && !seen.has(a.key)) { seen.add(a.key); out.push(a); }
    }
  }
  return out.slice(0, cap);
}

/** A section ranks as high as it ranks for any of the active roles. */
const mergeSections = (roles: UserRole[]): SectionKey[] =>
  [...ALL_SECTIONS].sort((a, b) =>
    Math.min(...roles.map(r => SECTION_ORDER[r].indexOf(a))) - Math.min(...roles.map(r => SECTION_ORDER[r].indexOf(b))));

const LEARN = [
  { key: 'l1', emoji: '🌱', bg: '#EAF6DF' },
  { key: 'l2', emoji: '🪱', bg: '#F6EFE2' },
  { key: 'l3', emoji: '🐄', bg: '#FFF4DC' },
  { key: 'l4', emoji: '🌳', bg: '#E2F2EA' },
];

const Section: React.FC<{ title: string; emoji?: string; onSeeAll?: () => void; children: React.ReactNode }> = ({ title, emoji, onSeeAll, children }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle} numberOfLines={1}>{emoji ? `${emoji}  ` : ''}{title}</Text>
        {onSeeAll && (
          <PressableScale onPress={onSeeAll} style={styles.seeAll} accessibilityLabel={`${t('common.seeAll')} ${title}`}>
            <Text style={styles.seeAllText}>{t('common.seeAll')}</Text>
            <Icon name="chevron-right" size={16} color={Colors.primary} />
          </PressableScale>
        )}
      </View>
      {children}
    </View>
  );
};

const RailSkeleton: React.FC<{ w: number; h: number }> = ({ w, h }) => (
  <View style={styles.hList}>{[0, 1].map(i => <SkeletonBox key={i} width={w} height={h} borderRadius={Radius.lg} style={styles.skel} />)}</View>
);
const Empty: React.FC<{ text: string }> = ({ text }) => <View style={styles.emptyCard}><Text style={styles.emptyText}>{text}</Text></View>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const appNav = useAppNavigation();
  const insets = useSafeAreaInsets();
  const user = useAuthStore(s => s.user);
  const { width } = useWindowDimensions();
  const myRoles: UserRole[] = user?.roles?.length ? user.roles : [user?.role ?? 'consumer'];
  const [lens, setLens] = useState<Lens>('forYou');
  const activeRoles: UserRole[] = lens === 'forYou' ? myRoles : [lens];
  const has = (r: UserRole) => activeRoles.includes(r);
  const { selectedCategories } = usePreferencesStore();
  const queryClient = useQueryClient();
  const coords = useUserLocation();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [verifiedOpen, setVerifiedOpen] = useState(false);
  const [openLearn, setOpenLearn] = useState<string | null>(null);

  const eventsQ = useQuery({ queryKey: ['events', 'all'], queryFn: () => fetchEvents() });
  const farmsQ = useQuery({ queryKey: ['farms'], queryFn: () => fetchFarms() });
  const productsQ = useQuery({ queryKey: ['shop', 'home-rail'], queryFn: async () => (await fetchCatalog({ sort: 'discount', in_stock: true, limit: 8 })).products });
  const postsQ = useQuery({ queryKey: ['posts', selectedCategories, user?.id], queryFn: () => fetchPosts(selectedCategories, user?.id) });
  const forestQ = useQuery({ queryKey: ['forest_spaces'], queryFn: fetchForestSpaces });
  const seedsQ = useQuery({ queryKey: ['seeds'], queryFn: () => fetchSeeds() });
  const myFarmsQ = useQuery({ queryKey: ['myFarms', user?.id], queryFn: () => fetchMyFarms(user!.id), enabled: has('farmer') && !!user });
  const volunteerQ = useQuery({ queryKey: ['volunteerProfile', user?.id], queryFn: () => fetchMyVolunteerProfile(user!.id), enabled: has('volunteer') && !!user });

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  };

  const tabNav = navigation.getParent<any>();
  const toDiscover = (initialTab: 'farms' | 'forest' | 'events' | 'seeds') =>
    tabNav?.navigate('Discover', { screen: 'DiscoverScreen', params: { initialTab } });

  const farms = useMemo(() => sortByDistance(farmsQ.data ?? [], coords), [farmsQ.data, coords]);
  const forests = useMemo(() => forestQ.data ?? [], [forestQ.data]);

  const stories: StoryItem[] = useMemo(() => [
    ...farms.slice(0, 8).map(f => ({ id: `farm-${f.id}`, title: f.name, subtitle: f.location, image: f.images[0], kind: 'farm' as const })),
    ...forests.slice(0, 4).map(f => ({ id: `forest-${f.id}`, title: f.name, subtitle: f.description, image: f.images[0] ?? FOREST_FALLBACK, kind: 'forest' as const })),
    ...(eventsQ.data ?? []).slice(0, 4).map(e => ({ id: `event-${e.id}`, title: e.title, subtitle: `${e.date} · ${e.location}`, image: e.image, kind: 'event' as const })),
  ], [farms, forests, eventsQ.data]);

  const [storyIndex, setStoryIndex] = useState<number | null>(null);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const markSeen = useCallback((id: string) => setSeen(s => (s.has(id) ? s : new Set(s).add(id))), []);
  const closeStory = useCallback(() => setStoryIndex(null), []);
  const openStoryTarget = (item: StoryItem) => {
    setStoryIndex(null);
    const [kind, ...rest] = item.id.split('-');
    const id = rest.join('-');
    if (kind === 'farm') navigation.navigate('FarmProfile', { farmId: id });
    else if (kind === 'forest') navigation.navigate('ForestSpaceDetail', { forestSpaceId: id });
    else tabNav?.navigate('Discover', { screen: 'EventDetail', params: { eventId: id } });
  };

  const slides: Slide[] = useMemo(() => [
    ...farms.slice(0, 4).map(f => ({
      id: `s-farm-${f.id}`, title: f.name, subtitle: f.location, image: f.images[0], tag: `✓ ${t('verified.badge')}`,
      onPress: () => navigation.navigate('FarmProfile', { farmId: f.id }),
    })),
    ...forests.slice(0, 2).map(f => ({
      id: `s-forest-${f.id}`, title: f.name, subtitle: t('farmDetail.acres', { n: f.areaInAcres }), image: f.images[0] ?? FOREST_FALLBACK, tag: `🌳 ${t('home.forestSpaces')}`,
      onPress: () => navigation.navigate('ForestSpaceDetail', { forestSpaceId: f.id }),
    })),
  ], [farms, forests, navigation, t]);

  // Real numbers from the community — shows what people are protecting together.
  const impact = [
    { n: farms.length, label: t('home.impactFarms'), emoji: '🌾' },
    { n: Math.round(forests.reduce((a, f) => a + (Number(f.areaInAcres) || 0), 0)), label: t('home.impactForest'), emoji: '🌳' },
    { n: seedsQ.data?.length ?? 0, label: t('home.impactSeeds'), emoji: '🌱' },
    { n: farms.filter(f => f.isCattle).length, label: t('home.impactCows'), emoji: '🐄' },
  ];

  const runAction = (key: string) => {
    switch (key) {
      case 'myFarm': return myFarmsQ.data?.length ? appNav.navigate('MyListings') : appNav.navigate('RegisterFarm');
      case 'shareSeeds': return appNav.navigate('ShareSeed');
      case 'volunteer': return appNav.navigate('Volunteer');
      case 'events': return toDiscover('events');
      case 'findFarms': return toDiscover('farms');
      case 'forests': return toDiscover('forest');
      case 'seeds': return toDiscover('seeds');
      case 'buyProduce': return tabNav?.navigate('Marketplace');
      case 'community': return tabNav?.navigate('Community');
      case 'stays': return appNav.navigate('Stays');
      case 'hostStay': return appNav.navigate('MyStays');
    }
  };

  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? t('home.greetMorning') : h < 17 ? t('home.greetAfternoon') : t('home.greetEvening');
  })();
  const firstName = user?.name?.split(' ')[0] || t('home.friend');
  const month = new Date().getMonth() + 1;

  const renderRoleCard = (role: UserRole) => {
    // Don't flash the wrong card (e.g. "Register your farm") while we check the user's status.
    if ((role === 'farmer' && myFarmsQ.isLoading) || (role === 'volunteer' && volunteerQ.isLoading)) {
      return <SkeletonBox key={`sk-${role}`} height={130} borderRadius={Radius.lg} style={styles.roleSkeleton} />;
    }
    if (role === 'farmer') {
      const farm = myFarmsQ.data?.[0];
      const status = farm?.status;
      const copy = !farm
        ? { title: t('farmerCard.registerTitle'), sub: t('farmerCard.registerSub'), icon: 'barn', cta: t('actions.registerFarm'), bg: Colors.lime }
        : status === 'approved'
          ? { title: t('farmerCard.approvedTitle'), sub: t('farmerCard.approvedSub'), icon: 'check-decagram', cta: t('actions.shareSeeds'), bg: '#DDF5E6' }
          : status === 'rejected'
            ? { title: t('farmerCard.rejectedTitle'), sub: t('farmerCard.rejectedSub', { reason: farm.rejectionReason ?? '—' }), icon: 'alert-circle-outline', cta: t('actions.myFarm'), bg: '#FDECEC' }
            : { title: t('farmerCard.pendingTitle'), sub: t('farmerCard.pendingSub'), icon: 'clock-outline', cta: t('actions.myFarm'), bg: '#FFF1DB' };
      const onPress = !farm ? () => appNav.navigate('RegisterFarm') : status === 'approved' ? () => appNav.navigate('ShareSeed') : () => appNav.navigate('MyListings');
      return (
        <PressableScale key="farmer" style={[styles.roleCard, { backgroundColor: copy.bg }]} onPress={onPress} to={0.98}>
          <View style={styles.roleIcon}><Icon name={copy.icon} size={26} color={Colors.primaryDark} /></View>
          <View style={styles.flex}>
            <Text style={styles.roleTitle}>{copy.title}</Text>
            <Text style={styles.roleSub}>{copy.sub}</Text>
            <View style={styles.roleCta}><Text style={styles.roleCtaText}>{copy.cta}</Text><Icon name="arrow-right" size={16} color={Colors.primaryDark} /></View>
          </View>
        </PressableScale>
      );
    }
    if (role === 'volunteer') {
      const p = volunteerQ.data;
      return (
        <PressableScale key="volunteer" style={[styles.roleCard, { backgroundColor: '#FDE9E4' }]} onPress={() => appNav.navigate('Volunteer')} to={0.98}>
          <View style={styles.roleIcon}><Icon name="hand-heart" size={26} color="#C62828" /></View>
          <View style={styles.flex}>
            <Text style={styles.roleTitle}>{p ? t('volunteerCard.activeTitle', { hours: p.hours }) : t('volunteerCard.becomeTitle')}</Text>
            <Text style={styles.roleSub}>{p ? t('volunteerCard.activeSub') : t('volunteerCard.becomeSub')}</Text>
          </View>
          <Icon name="chevron-right" size={22} color={Colors.primaryDark} />
        </PressableScale>
      );
    }
    // Buyers and explorers: build trust in what "verified" means.
    return (
      <PressableScale key="trust" style={[styles.roleCard, { backgroundColor: '#E8F4EC' }]} onPress={() => setVerifiedOpen(true)} to={0.98}>
        <View style={styles.roleIcon}><Icon name="check-decagram" size={26} color={Colors.primary} /></View>
        <View style={styles.flex}>
          <Text style={styles.roleTitle}>{t('verified.title')}</Text>
          <Text style={styles.roleSub} numberOfLines={2}>{t('verified.intro')}</Text>
        </View>
        <Icon name="chevron-right" size={22} color={Colors.primaryDark} />
      </PressableScale>
    );
  };

  // Buyers and explorers share the same "trust" card — show it once.
  const cardRoles = activeRoles.filter((r, i, arr) => {
    const trust = (x: UserRole) => x === 'consumer' || x === 'explorer';
    return !trust(r) || arr.findIndex(trust) === i;
  });
  const cardWidth = width - Spacing.lg * 2;
  const actions = mergeActions(activeRoles.map(r => ACTIONS[r]), activeRoles.length > 1 ? 8 : 4);
  const sectionOrder = mergeSections(activeRoles);

  const sections: Record<SectionKey, () => React.ReactNode> = {
    farms: () => (
      <Section key="farms" title={(farms[0]?.km ?? Infinity) <= NEAR_YOU_KM ? t('home.farmsNearYou') : t('home.naturalFarms')} emoji="🌾" onSeeAll={() => toDiscover('farms')}>
        {farmsQ.isLoading ? <RailSkeleton w={200} h={270} /> : !farms.length ? <Empty text={t('home.noFarms')} /> : (
          <FlatList horizontal data={farms.slice(0, 8)} keyExtractor={f => f.id} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}
            renderItem={({ item }) => (
              <PressableScale style={styles.farmCard} onPress={() => navigation.navigate('FarmProfile', { farmId: item.id })}>
                <SmartImage uri={item.images[0]} style={StyleSheet.absoluteFill} />
                <GradientOverlay start={0.4} toOpacity={0.9} />
                <PressableScale style={styles.verified} onPress={() => setVerifiedOpen(true)} accessibilityLabel={t('verified.title')}>
                  <Icon name="check-decagram" size={13} color={Colors.primary} />
                  <Text style={styles.verifiedText}>{t('verified.badge')}</Text>
                </PressableScale>
                {item.km != null && <View style={styles.km}><Text style={styles.kmText}>{t('home.kmAway', { km: formatKm(item.km) })}</Text></View>}
                <View style={styles.farmBody}>
                  <Text style={styles.farmName} numberOfLines={2}>{item.name}</Text>
                  <Text style={styles.farmOwner} numberOfLines={1}>{item.owner}</Text>
                  <View style={styles.metaRow}>
                    <Icon name="map-marker" size={12} color={Colors.lime} />
                    <Text style={styles.farmLoc} numberOfLines={1}>{item.location}</Text>
                  </View>
                </View>
              </PressableScale>
            )} />
        )}
      </Section>
    ),
    events: () => (
      <Section key="events" title={t('home.upcomingEvents')} emoji="🗓️" onSeeAll={eventsQ.data?.length ? () => toDiscover('events') : undefined}>
        {eventsQ.isLoading ? <RailSkeleton w={260} h={230} /> : !eventsQ.data?.length ? <Empty text={t('home.noEvents')} /> : (
          <FlatList horizontal data={eventsQ.data.slice(0, 6)} keyExtractor={i => i.id} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}
            renderItem={({ item }) => {
              const [day, mon] = item.date.split(' ');
              return (
                <PressableScale style={styles.eventCard} onPress={() => tabNav?.navigate('Discover', { screen: 'EventDetail', params: { eventId: item.id } })}>
                  <SmartImage uri={item.image} style={styles.eventImage} />
                  <View style={styles.dateBlock}><Text style={styles.dateDay}>{day}</Text><Text style={styles.dateMon}>{mon}</Text></View>
                  <View style={styles.eventBody}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                    <Text style={styles.meta} numberOfLines={1}>🕒 {item.time} · 📍 {item.location}</Text>
                  </View>
                </PressableScale>
              );
            }} />
        )}
      </Section>
    ),
    forests: () => (
      <Section key="forests" title={t('home.forestSpaces')} emoji="🌳" onSeeAll={() => toDiscover('forest')}>
        {forestQ.isLoading ? <RailSkeleton w={280} h={180} /> : !forests.length ? <Empty text={t('home.noForest')} /> : (
          <FlatList horizontal data={forests.slice(0, 6)} keyExtractor={f => f.id} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}
            renderItem={({ item }) => (
              <PressableScale style={styles.forestCard} onPress={() => navigation.navigate('ForestSpaceDetail', { forestSpaceId: item.id })}>
                <SmartImage uri={item.images[0] ?? FOREST_FALLBACK} style={StyleSheet.absoluteFill} />
                <GradientOverlay start={0.3} toOpacity={0.85} />
                <View style={styles.acres}><Text style={styles.acresText}>{t('farmDetail.acres', { n: item.areaInAcres })}</Text></View>
                <View style={styles.forestBody}>
                  <Text style={styles.farmName} numberOfLines={1}>{item.name}</Text>
                  {!!item.description && <Text style={styles.forestDesc} numberOfLines={2}>{item.description}</Text>}
                </View>
              </PressableScale>
            )} />
        )}
      </Section>
    ),
    products: () => (!productsQ.isLoading && !productsQ.data?.length && !has('consumer')) ? null : (
      <Section key="products" title={t('home.freshProduce')} emoji="🧺" onSeeAll={() => tabNav?.navigate('Marketplace')}>
        {productsQ.isLoading ? <RailSkeleton w={160} h={220} /> : !productsQ.data?.length ? <Empty text={t('home.noProducts')} /> : (
          <FlatList horizontal data={productsQ.data.slice(0, 6)} keyExtractor={p => p.id} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}
            renderItem={({ item }) => (
              <ProductTile product={item} width={156} onPress={() => tabNav?.navigate('Marketplace', { screen: 'ProductDetail', params: { handle: item.handle } })} />
            )} />
        )}
      </Section>
    ),
    community: () => (
      <Section key="community" title={t('home.community')} emoji="💬" onSeeAll={() => tabNav?.navigate('Community')}>
        <View style={styles.padded}>
          {postsQ.isLoading ? <SkeletonBox height={120} borderRadius={Radius.lg} /> : postsQ.data?.posts.length ? (
            postsQ.data.posts.slice(0, 2).map(post => (
              <PostCard key={post.id} post={post} onPress={() => tabNav?.navigate('Community', { screen: 'PostDetail', params: { postId: post.id } })} />
            ))
          ) : (
            <PressableScale style={styles.communityCta} onPress={() => tabNav?.navigate('Community')}>
              <Text style={styles.communityEmoji}>🌻</Text>
              <View style={styles.flex}>
                <Text style={styles.communityTitle}>{t('home.communityCtaTitle')}</Text>
                <Text style={styles.communitySub}>{t('home.communityCtaSub')}</Text>
              </View>
              <Icon name="chevron-right" size={22} color={Colors.primaryDark} />
            </PressableScale>
          )}
        </View>
      </Section>
    ),
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <Animated.ScrollView
        style={styles.flex}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={32}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} colors={[Colors.primary]} progressViewOffset={insets.top} />}>

        <NatureScene height={SCENE_H}>
          <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
            <View style={styles.flex}>
              <Text style={styles.greetingSmall}>{greeting} ☀️</Text>
              <Text style={styles.greetingName} numberOfLines={1}>{firstName}</Text>
            </View>
            <PressableScale style={styles.avatar} onPress={() => tabNav?.navigate('Profile')} accessibilityLabel={t('tabs.profile')}>
              <Text style={styles.avatarText}>{firstName[0]?.toUpperCase()}</Text>
            </PressableScale>
          </View>
        </NatureScene>

        <PressableScale style={styles.search} onPress={() => toDiscover('farms')} to={0.98} accessibilityRole="search">
          <Icon name="magnify" size={22} color={Colors.primary} />
          <Text style={styles.searchText}>{t('home.searchPlaceholder')}</Text>
        </PressableScale>

        {/* One simple row: blend of everything you are, or peek at any other side of BHUMATA */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.lenses}>
          {(['forYou', ...ALL_ROLES] as Lens[]).map(l => {
            const on = lens === l;
            const mine = l !== 'forYou' && myRoles.includes(l);
            return (
              <PressableScale key={l} onPress={() => setLens(l)} style={[styles.lens, on && styles.lensOn]}
                accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <Text style={styles.lensEmoji}>{l === 'forYou' ? '✨' : LENS_EMOJI[l]}</Text>
                <Text style={[styles.lensText, on && styles.lensTextOn]}>{t(`lens.${l}`)}</Text>
                {mine && !on && <View style={styles.lensDot} />}
              </PressableScale>
            );
          })}
        </ScrollView>
        {lens !== 'forYou' && (
          <PressableScale style={styles.peek} onPress={() => setLens('forYou')} to={0.98}>
            <Icon name="eye-outline" size={16} color={Colors.primaryDark} />
            <Text style={styles.peekText} numberOfLines={2}>{t('lens.peek', { lens: t(`lens.${lens}`) })}</Text>
            <Text style={styles.peekBack}>{t('lens.back')}</Text>
          </PressableScale>
        )}

        {cardRoles.length === 1 ? (
          <View style={styles.padded}>{renderRoleCard(cardRoles[0])}</View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={cardWidth + 12} decelerationRate="fast"
            contentContainerStyle={styles.cardRail}>
            {cardRoles.map(r => <View key={r} style={{ width: cardWidth }}>{renderRoleCard(r)}</View>)}
          </ScrollView>
        )}

        <Text style={styles.qaTitle}>{t('home.quickActions')}</Text>
        <View style={styles.actions}>
          {actions.map(a => (
            <PressableScale key={a.key} style={styles.action} onPress={() => runAction(a.key)} accessibilityRole="button">
              <View style={[styles.actionIcon, { backgroundColor: a.bg }]}><Icon name={a.icon} size={26} color={a.color} /></View>
              <Text style={styles.actionLabel} numberOfLines={2}>{t(`actions.${a.key}`)}</Text>
            </PressableScale>
          ))}
        </View>

        <View style={styles.storiesWrap}>
          {farmsQ.isLoading ? (
            <View style={styles.hList}>{[0, 1, 2, 3, 4].map(i => <SkeletonBox key={i} width={72} height={72} borderRadius={36} style={styles.skel} />)}</View>
          ) : <StoriesRail items={stories} seen={seen} onOpen={setStoryIndex} />}
        </View>

        <View style={styles.impact}>
          <Text style={styles.impactTitle}>{t('home.impactTitle')} 💚</Text>
          <View style={styles.impactGrid}>
            {impact.map(s => (
              <View key={s.label} style={styles.impactItem}>
                <Text style={styles.impactNum}>{s.emoji} {s.n.toLocaleString('en-IN')}</Text>
                <Text style={styles.impactLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <Section title={t('home.spotlight')} emoji="✨">
          {farmsQ.isLoading ? <RailSkeleton w={320} h={230} /> : <AutoCarousel slides={slides} />}
        </Section>

        <View style={[styles.padded, styles.section]}>
          <View style={styles.sow}>
            <Text style={styles.sowEmoji}>🌦️</Text>
            <View style={styles.flex}>
              <Text style={styles.sowTitle}>{t('home.sowTitle')}</Text>
              <Text style={styles.sowBody}>{t(`sow.m${month}`)}</Text>
            </View>
          </View>
        </View>

        {sectionOrder.map(key => sections[key]())}

        <Section title={t('home.learnTitle')} emoji="📖">
          <View style={styles.padded}>
            {LEARN.map(l => {
              const open = openLearn === l.key;
              return (
                <PressableScale key={l.key} style={[styles.learn, { backgroundColor: l.bg }]} onPress={() => setOpenLearn(open ? null : l.key)} to={0.98}>
                  <Text style={styles.learnEmoji}>{l.emoji}</Text>
                  <View style={styles.flex}>
                    <Text style={styles.learnTitle}>{t(`learn.${l.key}Title`)}</Text>
                    <Text style={styles.learnBody} numberOfLines={open ? undefined : 2}>{t(`learn.${l.key}Body`)}</Text>
                  </View>
                  <Icon name={open ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.textMuted} />
                </PressableScale>
              );
            })}
          </View>
        </Section>
      </Animated.ScrollView>
      <StatusScrim scrollY={scrollY} />

      <StoryViewer items={stories} startIndex={storyIndex} onClose={closeStory} onSeen={markSeen} onAction={openStoryTarget} />
      <VerifiedSheet visible={verifiedOpen} onClose={() => setVerifiedOpen(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  padded: { paddingHorizontal: Spacing.lg },
  skel: { marginRight: 14 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, gap: 10 },
  greetingSmall: { fontSize: FontSize.md, color: Colors.primaryDark, fontWeight: '600', opacity: 0.75 },
  greetingName: { fontSize: 30, fontWeight: '900', color: Colors.primaryDark, letterSpacing: -1 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: '#fff', ...Shadow.sm },
  avatarText: { color: '#fff', fontWeight: '900', fontSize: FontSize.lg },
  search: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: Spacing.lg, marginTop: -30, backgroundColor: Colors.surface, borderRadius: Radius.full, paddingHorizontal: 20, height: 58, ...Shadow.md },
  searchText: { flex: 1, fontSize: FontSize.md, color: Colors.textMuted },
  roleCard: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 20, padding: 18, borderRadius: Radius.lg },
  roleIcon: { width: 52, height: 52, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.75)', alignItems: 'center', justifyContent: 'center' },
  roleTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.primaryDark, letterSpacing: -0.3 },
  roleSub: { fontSize: FontSize.sm, color: Colors.primaryDark, opacity: 0.78, marginTop: 3, lineHeight: 19 },
  roleCta: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 10, backgroundColor: 'rgba(255,255,255,0.85)', paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.full },
  roleCtaText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primaryDark },
  lenses: { paddingHorizontal: Spacing.lg, gap: 8, paddingTop: 18 },
  lens: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  lensOn: { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  lensEmoji: { fontSize: 15 },
  lensText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textSecondary },
  lensTextOn: { color: '#fff' },
  lensDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.primaryBright },
  peek: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: Spacing.lg, marginTop: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: Radius.md, backgroundColor: '#FFF6DE' },
  peekText: { flex: 1, fontSize: FontSize.xs, color: Colors.primaryDark, fontWeight: '600' },
  peekBack: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: '900' },
  roleSkeleton: { marginTop: 20 },
  cardRail: { paddingHorizontal: Spacing.lg, gap: 12 },
  qaTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textSecondary, paddingHorizontal: Spacing.lg, marginTop: 26, marginBottom: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.lg - 4, rowGap: 18 },
  action: { width: '25%', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  actionIcon: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: FontSize.xs + 1, fontWeight: '700', color: Colors.textMain, textAlign: 'center' },
  storiesWrap: { marginTop: 28 },
  impact: { marginHorizontal: Spacing.lg, marginTop: 28, padding: 20, borderRadius: Radius.lg, backgroundColor: Colors.primaryDark },
  impactTitle: { fontSize: FontSize.lg, fontWeight: '900', color: '#fff' },
  impactGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  impactItem: { width: '50%', paddingVertical: 8 },
  impactNum: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.lime },
  impactLabel: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  section: { marginTop: 30 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, marginBottom: 14, gap: 10 },
  sectionTitle: { flex: 1, fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.6 },
  seeAll: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.primaryLight, paddingLeft: 12, paddingRight: 6, paddingVertical: 6, borderRadius: Radius.full },
  seeAllText: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '700' },
  hList: { paddingHorizontal: Spacing.lg, gap: 14, flexDirection: 'row' },
  sow: { flexDirection: 'row', gap: 14, padding: 18, borderRadius: Radius.lg, backgroundColor: '#FFF6DE', borderWidth: 1, borderColor: '#F5E3B0' },
  sowEmoji: { fontSize: 32 },
  sowTitle: { fontSize: FontSize.lg, fontWeight: '900', color: '#6B4A0F' },
  sowBody: { fontSize: FontSize.sm, color: '#6B4A0F', marginTop: 4, lineHeight: 20 },
  eventCard: { width: 260, backgroundColor: Colors.surface, borderRadius: Radius.lg, overflow: 'hidden', ...Shadow.sm },
  eventImage: { width: '100%', height: 150 },
  dateBlock: { position: 'absolute', top: 12, left: 12, width: 52, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.94)', alignItems: 'center' },
  dateDay: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.primaryDark, lineHeight: 24 },
  dateMon: { fontSize: FontSize.xs, fontWeight: '800', color: Colors.primary, textTransform: 'uppercase' },
  eventBody: { padding: 14 },
  cardTitle: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.textMain, letterSpacing: -0.3 },
  meta: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  farmCard: { width: 200, height: 270, borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.primaryLight, ...Shadow.md },
  verified: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.94)', paddingHorizontal: 9, paddingVertical: 5, borderRadius: Radius.full },
  verifiedText: { fontSize: 11, color: Colors.primary, fontWeight: '800' },
  km: { position: 'absolute', top: 12, right: 12, backgroundColor: 'rgba(11,61,46,0.65)', paddingHorizontal: 8, paddingVertical: 5, borderRadius: Radius.full },
  kmText: { fontSize: 11, color: '#fff', fontWeight: '800' },
  farmBody: { position: 'absolute', left: 14, right: 14, bottom: 14 },
  farmName: { color: '#fff', fontSize: FontSize.lg, fontWeight: '900', letterSpacing: -0.3, lineHeight: 21 },
  farmOwner: { color: 'rgba(255,255,255,0.8)', fontSize: FontSize.xs, marginTop: 3 },
  farmLoc: { color: 'rgba(255,255,255,0.9)', fontSize: FontSize.xs, flex: 1 },
  forestCard: { width: 280, height: 180, borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.primaryLight, ...Shadow.md },
  acres: { position: 'absolute', top: 12, right: 12, backgroundColor: Colors.lime, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full },
  acresText: { fontSize: 11, fontWeight: '900', color: Colors.primaryDark },
  forestBody: { position: 'absolute', left: 16, right: 16, bottom: 14 },
  forestDesc: { color: 'rgba(255,255,255,0.82)', fontSize: FontSize.xs, marginTop: 4, lineHeight: 16 },
  emptyCard: { marginHorizontal: Spacing.lg, padding: 20, borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderStyle: 'dashed' },
  emptyText: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center' },
  communityCta: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: Radius.lg, backgroundColor: Colors.lime },
  communityEmoji: { fontSize: 34 },
  communityTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.primaryDark },
  communitySub: { fontSize: FontSize.sm, color: Colors.primaryDark, opacity: 0.75, marginTop: 2 },
  learn: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: Radius.lg, marginBottom: 10 },
  learnEmoji: { fontSize: 30 },
  learnTitle: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  learnBody: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 3, lineHeight: 20 },
});
