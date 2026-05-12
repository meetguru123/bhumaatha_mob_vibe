import React from 'react';
import {
  View, Text, ScrollView, FlatList, RefreshControl,
  StyleSheet, StatusBar, TouchableOpacity, ImageBackground,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MainTabParams, HomeTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius, Shadow } from '../../constants/theme';
import { SkeletonCard } from '../../components/common/SkeletonCard';
import { useAuthStore } from '../../store/useAuthStore';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { FARMING_CATEGORIES, CATEGORIES } from '../../constants/categories';
import { fetchEvents } from '../../services/api/events';
import { fetchFarms } from '../../services/api/farms';
import { fetchProducts } from '../../services/api/marketplace';
import { fetchPosts } from '../../services/api/community';
import { fetchForestSpaces } from '../../services/api/forestSpaces';
import { PostCard } from '../../components/community/PostCard';
import { ProductCard } from '../../components/marketplace/ProductCard';

type Props = CompositeScreenProps<
  NativeStackScreenProps<HomeTabParams, 'HomeScreen'>,
  BottomTabScreenProps<MainTabParams>
>;

const CATEGORY_EMOJIS: Record<string, string> = {
  PERMACULTURE: '🌿', FOREST_FARMING: '🌳', DESI_COW_REARING: '🐄',
  SEED_SAVING: '🌱', PALEKAR_NF: '🌾', REGENERATIVE: '♻️',
  NATURE_EXPLORATION: '📸', WORKSHOPS_EVENTS: '🗓️',
  MARKETPLACE_BUYING: '🛒', MARKETPLACE_SELLING: '🏪', VOLUNTEERING: '🤝',
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const user = useAuthStore(s => s.user);
  const { selectedCategories } = usePreferencesStore();
  const queryClient = useQueryClient();
  const userId = user?.id;

  const showEvents = selectedCategories.includes('WORKSHOPS_EVENTS') || selectedCategories.length === 0;
  const showFarms = selectedCategories.some(c => FARMING_CATEGORIES.includes(c)) || selectedCategories.length === 0;
  const showProducts = selectedCategories.includes('MARKETPLACE_BUYING') || selectedCategories.length === 0;
  const showForest = selectedCategories.includes('FOREST_FARMING') || selectedCategories.includes('NATURE_EXPLORATION') || selectedCategories.length === 0;

  const { data: events, isLoading: eventsLoading } = useQuery({
    queryKey: ['events', selectedCategories, userId],
    queryFn: () => fetchEvents(selectedCategories),
  });
  const { data: farms, isLoading: farmsLoading } = useQuery({
    queryKey: ['farms', selectedCategories, userId],
    queryFn: () => fetchFarms(selectedCategories),
  });
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['products', selectedCategories, userId],
    queryFn: () => fetchProducts(selectedCategories),
  });
  const { data: posts, isLoading: postsLoading } = useQuery({
    queryKey: ['posts', selectedCategories, userId],
    queryFn: () => fetchPosts(selectedCategories),
  });
  const { data: forestSpaces, isLoading: forestLoading } = useQuery({
    queryKey: ['forest_spaces', userId],
    queryFn: fetchForestSpaces,
  });

  const [refreshing, setRefreshing] = React.useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['events'] });
    await queryClient.invalidateQueries({ queryKey: ['farms'] });
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    await queryClient.invalidateQueries({ queryKey: ['posts'] });
    await queryClient.invalidateQueries({ queryKey: ['forest_spaces'] });
    setRefreshing(false);
  };

  const tabNav = navigation.getParent<any>();
  const navToFarms = () => tabNav?.navigate('Discover', { screen: 'DiscoverScreen', params: { initialTab: 'farms' } });
  const navToEvents = () => tabNav?.navigate('Discover', { screen: 'DiscoverScreen', params: { initialTab: 'events' } });
  const navToSeeds = () => tabNav?.navigate('Discover', { screen: 'DiscoverScreen', params: { initialTab: 'seeds' } });
  const navToDiscover = () => tabNav?.navigate('Discover', { screen: 'DiscoverScreen', params: { initialTab: 'farms' } });
  const navToMarketplace = () => tabNav?.navigate('Marketplace');
  const navToCommunity = () => tabNav?.navigate('Community');

  const firstName = user?.name?.split(' ')[0] || 'Friend';
  const displayCats = selectedCategories.length > 0
    ? CATEGORIES.filter(c => selectedCategories.includes(c.key)).slice(0, 6)
    : CATEGORIES.slice(0, 6);

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greetingSmall}>{getGreeting()},</Text>
            <Text style={styles.greetingName}>{firstName} 🌱</Text>
          </View>
          <TouchableOpacity style={styles.notifBtn}>
            <Icon name="bell-outline" size={22} color={Colors.textMain} />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <TouchableOpacity style={styles.searchBar} onPress={navToDiscover} activeOpacity={0.8}>
          <Icon name="magnify" size={20} color={Colors.textMuted} />
          <Text style={styles.searchPlaceholder}>Search farms, seeds, events...</Text>
        </TouchableOpacity>

        {/* Hero Banner */}
        <View style={styles.heroBannerWrap}>
          <ImageBackground
            style={styles.heroBanner}
            imageStyle={{ borderRadius: Radius.lg }}
            source={{ uri: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800' }}>
            <View style={styles.heroBannerOverlay}>
              <Text style={styles.heroTag}>Featured</Text>
              <Text style={styles.heroTitle}>Natural Farming{'\n'}Season is Here 🌾</Text>
              <Text style={styles.heroSub}>Explore local farms near you</Text>
              <TouchableOpacity style={styles.heroBtn} onPress={navToDiscover}>
                <Text style={styles.heroBtnText}>Explore Now</Text>
              </TouchableOpacity>
            </View>
          </ImageBackground>
        </View>

        {/* Category Bubbles */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Your Interests</Text>
            <TouchableOpacity onPress={navToDiscover}><Text style={styles.seeAll}>See all →</Text></TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
            {displayCats.map(cat => (
              <TouchableOpacity key={cat.key} style={styles.catBubble} onPress={navToDiscover}>
                <View style={[styles.catCircle, { backgroundColor: `${cat.color}22` }]}>
                  <Text style={styles.catEmoji}>{CATEGORY_EMOJIS[cat.key] || '🌿'}</Text>
                </View>
                <Text style={styles.catLabel}>{t(cat.labelKey).split(' ')[0]}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Upcoming Events */}
        {showEvents && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.upcomingEvents')}</Text>
              <TouchableOpacity onPress={navToEvents}><Text style={styles.seeAll}>See all →</Text></TouchableOpacity>
            </View>
            {eventsLoading ? (
              <FlatList horizontal data={[1, 2]} keyExtractor={String} showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={() => <View style={{ width: 240, marginRight: 12 }}><SkeletonCard /></View>} />
            ) : !events?.length ? (
              <View style={styles.emptyRow}><Text style={styles.emptyText}>No upcoming events found</Text></View>
            ) : (
              <FlatList
                horizontal data={events.slice(0, 5)} keyExtractor={i => i.id}
                showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.eventCard} activeOpacity={0.9}
                    onPress={() => tabNav?.navigate('Discover', { screen: 'EventDetail', params: { eventId: item.id } })}>
                    <ImageBackground source={{ uri: item.image }}
                      style={styles.eventImage} imageStyle={{ borderRadius: Radius.md }}>
                      <View style={styles.eventDateBadge}>
                        <Text style={styles.eventDateText}>{item.date}</Text>
                      </View>
                    </ImageBackground>
                    <Text style={styles.eventTitle} numberOfLines={1}>{item.title}</Text>
                    <View style={styles.eventLocRow}>
                      <Icon name="map-marker-outline" size={12} color={Colors.textMuted} />
                      <Text style={styles.eventLoc} numberOfLines={1}>{item.location}</Text>
                    </View>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        )}

        {/* Nearby Farms */}
        {showFarms && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.nearbyFarms')}</Text>
              <TouchableOpacity onPress={navToFarms}><Text style={styles.seeAll}>See all →</Text></TouchableOpacity>
            </View>
            {farmsLoading ? (
              <FlatList horizontal data={[1, 2]} keyExtractor={String} showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={() => <View style={{ width: 180, marginRight: 12 }}><SkeletonCard /></View>} />
            ) : !farms?.length ? (
              <View style={styles.emptyRow}><Text style={styles.emptyText}>No farms found</Text></View>
            ) : (
              <FlatList
                horizontal data={farms.slice(0, 5)} keyExtractor={f => f.id}
                showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.farmCard} activeOpacity={0.9}
                    onPress={() => tabNav?.navigate('Discover', { screen: 'FarmProfile', params: { farmId: item.id } })}>
                    <ImageBackground source={{ uri: item.images[0] }}
                      style={styles.farmImage} imageStyle={{ borderRadius: Radius.md }}>
                      {item.verified && (
                        <View style={styles.verifiedBadge}>
                          <Icon name="check-circle" size={12} color={Colors.primaryBright} />
                          <Text style={styles.verifiedText}>Verified</Text>
                        </View>
                      )}
                    </ImageBackground>
                    <Text style={styles.farmName} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.farmOwner} numberOfLines={1}>{item.owner}</Text>
                    <View style={styles.eventLocRow}>
                      <Icon name="map-marker-outline" size={12} color={Colors.textMuted} />
                      <Text style={styles.eventLoc} numberOfLines={1}>{item.location}</Text>
                    </View>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        )}

        {/* Forest Spaces */}
        {showForest && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>🌳 Forest Spaces</Text>
              <TouchableOpacity onPress={navToDiscover}><Text style={styles.seeAll}>See all →</Text></TouchableOpacity>
            </View>
            {forestLoading ? (
              <FlatList horizontal data={[1, 2]} keyExtractor={String} showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={() => <View style={{ width: 200, marginRight: 12 }}><SkeletonCard /></View>} />
            ) : !forestSpaces?.length ? (
              <View style={styles.emptyRow}><Text style={styles.emptyText}>No forest spaces found</Text></View>
            ) : (
              <FlatList
                horizontal data={forestSpaces.slice(0, 5)} keyExtractor={f => f.id}
                showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.forestCard} activeOpacity={0.9}>
                    <ImageBackground
                      source={item.images[0] ? { uri: item.images[0] } : { uri: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=600' }}
                      style={styles.forestImage} imageStyle={{ borderRadius: Radius.md }}>
                      <View style={styles.forestAreaBadge}>
                        <Text style={styles.forestAreaText}>{item.areaInAcres} acres</Text>
                      </View>
                    </ImageBackground>
                    <Text style={styles.forestName} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.forestDesc} numberOfLines={2}>{item.description}</Text>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        )}

        {/* Featured Products */}
        {showProducts && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.featuredProducts')}</Text>
              <TouchableOpacity onPress={navToMarketplace}><Text style={styles.seeAll}>See all →</Text></TouchableOpacity>
            </View>
            {productsLoading ? (
              <FlatList horizontal data={[1, 2, 3]} keyExtractor={String} showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={() => <View style={{ width: 160, marginRight: 12 }}><SkeletonCard /></View>} />
            ) : !products?.length ? (
              <View style={styles.emptyRow}><Text style={styles.emptyText}>No products found</Text></View>
            ) : (
              <FlatList
                horizontal data={products.slice(0, 6)} keyExtractor={p => p.id}
                showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}
                renderItem={({ item }) => (
                  <ProductCard product={item}
                    onPress={() => tabNav?.navigate('Marketplace', { screen: 'ProductDetail', params: { productId: item.id } })}
                    compact />
                )}
              />
            )}
          </View>
        )}

        {/* Community Feed */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('home.communityPosts')}</Text>
            <TouchableOpacity onPress={navToCommunity}><Text style={styles.seeAll}>See all →</Text></TouchableOpacity>
          </View>
          <View style={styles.postsList}>
            {postsLoading ? [1, 2].map(i => <SkeletonCard key={i} />) :
             !posts?.length ? <View style={styles.emptyRow}><Text style={styles.emptyText}>No posts yet</Text></View> :
             posts.slice(0, 3).map(post => (
              <PostCard key={post.id} post={post}
                onPress={() => tabNav?.navigate('Community', { screen: 'PostDetail', params: { postId: post.id } })} />
            ))}
          </View>
        </View>

        <View style={{ height: Spacing.xl + 20 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingTop: 56, paddingBottom: Spacing.sm },
  greetingSmall: { fontSize: FontSize.md, color: Colors.textMuted, fontWeight: '400' },
  greetingName: { fontSize: FontSize.xxl, fontWeight: '800', color: Colors.textMain, letterSpacing: -0.5 },
  notifBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: Spacing.lg, marginVertical: Spacing.sm, backgroundColor: Colors.surface, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 12, ...Shadow.sm },
  searchPlaceholder: { fontSize: FontSize.md, color: Colors.textMuted, flex: 1 },
  heroBannerWrap: { marginHorizontal: Spacing.lg, marginVertical: Spacing.sm },
  heroBanner: { height: 180, justifyContent: 'flex-end' },
  heroBannerOverlay: { padding: Spacing.md, backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: Radius.lg },
  heroTag: { fontSize: FontSize.xs, color: '#A8D8A8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 },
  heroTitle: { fontSize: FontSize.xl, fontWeight: '800', color: '#fff', lineHeight: 28, marginBottom: 4 },
  heroSub: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.8)', marginBottom: 12 },
  heroBtn: { alignSelf: 'flex-start', backgroundColor: Colors.primaryBright, borderRadius: Radius.full, paddingHorizontal: 16, paddingVertical: 8 },
  heroBtnText: { fontSize: FontSize.sm, color: '#fff', fontWeight: '700' },
  section: { marginTop: Spacing.lg },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, marginBottom: Spacing.sm },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain, letterSpacing: -0.3 },
  seeAll: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '600' },
  catRow: { paddingHorizontal: Spacing.lg, gap: 16 },
  catBubble: { alignItems: 'center', gap: 6 },
  catCircle: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  catEmoji: { fontSize: 26 },
  catLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, fontWeight: '600', textAlign: 'center' },
  hList: { paddingHorizontal: Spacing.lg, gap: 12 },
  eventCard: { width: 220, backgroundColor: Colors.surface, borderRadius: Radius.md, overflow: 'hidden', ...Shadow.sm },
  eventImage: { width: '100%', height: 130, justifyContent: 'flex-start', padding: 8 },
  eventDateBadge: { alignSelf: 'flex-start', backgroundColor: Colors.surface, borderRadius: Radius.xs, paddingHorizontal: 8, paddingVertical: 3 },
  eventDateText: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: '700' },
  eventTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain, paddingHorizontal: 10, paddingTop: 8 },
  eventLocRow: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 10, paddingBottom: 10, marginTop: 2 },
  eventLoc: { fontSize: FontSize.xs, color: Colors.textMuted, flex: 1 },
  farmCard: { width: 160, backgroundColor: Colors.surface, borderRadius: Radius.md, overflow: 'hidden', ...Shadow.sm },
  farmImage: { width: '100%', height: 110, justifyContent: 'flex-start', padding: 8 },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.surface, borderRadius: Radius.full, paddingHorizontal: 6, paddingVertical: 3, alignSelf: 'flex-start' },
  verifiedText: { fontSize: 10, color: Colors.primary, fontWeight: '700' },
  farmName: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMain, paddingHorizontal: 10, paddingTop: 8 },
  farmOwner: { fontSize: FontSize.xs, color: Colors.textMuted, paddingHorizontal: 10, marginTop: 1 },
  forestCard: { width: 200, backgroundColor: Colors.surface, borderRadius: Radius.md, overflow: 'hidden', ...Shadow.sm },
  forestImage: { width: '100%', height: 120, justifyContent: 'flex-end', padding: 8 },
  forestAreaBadge: { alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  forestAreaText: { fontSize: 10, color: '#fff', fontWeight: '700' },
  forestName: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMain, paddingHorizontal: 10, paddingTop: 8 },
  forestDesc: { fontSize: FontSize.xs, color: Colors.textMuted, paddingHorizontal: 10, paddingBottom: 10, marginTop: 2, lineHeight: 16 },
  postsList: { paddingHorizontal: Spacing.lg, gap: 12 },
  emptyRow: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
  emptyText: { fontSize: FontSize.sm, color: Colors.textMuted, fontStyle: 'italic' },
});
