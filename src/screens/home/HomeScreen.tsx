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
import { PostCard } from '../../components/community/PostCard';
import { ProductCard } from '../../components/marketplace/ProductCard';

type Props = CompositeScreenProps<
  NativeStackScreenProps<HomeTabParams, 'HomeScreen'>,
  BottomTabScreenProps<MainTabParams>
>;

const CATEGORY_EMOJIS: Record<string, string> = {
  PERMACULTURE: '🌿',
  FOREST_FARMING: '🌳',
  DESI_COW_REARING: '🐄',
  SEED_SAVING: '🌱',
  PALEKAR_NF: '🌾',
  REGENERATIVE: '♻️',
  NATURE_EXPLORATION: '📸',
  WORKSHOPS_EVENTS: '🗓️',
  MARKETPLACE_BUYING: '🛒',
  MARKETPLACE_SELLING: '🏪',
  VOLUNTEERING: '🤝',
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) { return 'Good morning'; }
  if (h < 17) { return 'Good afternoon'; }
  return 'Good evening';
}

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const user = useAuthStore(s => s.user);
  const { selectedCategories } = usePreferencesStore();
  const queryClient = useQueryClient();

  const showEvents = selectedCategories.includes('WORKSHOPS_EVENTS') || selectedCategories.length === 0;
  const showFarms = selectedCategories.some(c => FARMING_CATEGORIES.includes(c)) || selectedCategories.length === 0;
  const showProducts = selectedCategories.includes('MARKETPLACE_BUYING') || selectedCategories.length === 0;

  const { data: events, isLoading: eventsLoading } = useQuery({
    queryKey: ['events', selectedCategories],
    queryFn: () => fetchEvents(selectedCategories),
  });
  const { data: farms, isLoading: farmsLoading } = useQuery({
    queryKey: ['farms', selectedCategories],
    queryFn: () => fetchFarms(selectedCategories),
  });
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['products', selectedCategories],
    queryFn: () => fetchProducts(selectedCategories),
  });
  const { data: posts, isLoading: postsLoading } = useQuery({
    queryKey: ['posts', selectedCategories],
    queryFn: () => fetchPosts(selectedCategories),
  });

  const [refreshing, setRefreshing] = React.useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['events'] });
    await queryClient.invalidateQueries({ queryKey: ['farms'] });
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    await queryClient.invalidateQueries({ queryKey: ['posts'] });
    setRefreshing(false);
  };

  const navToDiscover = () => (navigation as any).navigate('Discover');
  const navToMarketplace = () => (navigation as any).navigate('Marketplace');
  const navToCommunity = () => (navigation as any).navigate('Community');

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
        <TouchableOpacity
          style={styles.searchBar}
          onPress={navToDiscover}
          activeOpacity={0.8}>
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
            <TouchableOpacity onPress={navToDiscover}>
              <Text style={styles.seeAll}>See all →</Text>
            </TouchableOpacity>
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
              <TouchableOpacity onPress={navToDiscover}>
                <Text style={styles.seeAll}>See all →</Text>
              </TouchableOpacity>
            </View>
            {eventsLoading ? (
              <FlatList horizontal data={[1, 2]} keyExtractor={String}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={() => <View style={{ width: 240, marginRight: 12 }}><SkeletonCard /></View>} />
            ) : (
              <FlatList
                horizontal
                data={events?.slice(0, 5)}
                keyExtractor={i => i.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.eventCard}
                    activeOpacity={0.9}
                    onPress={() => (navigation as any).navigate('Discover')}>
                    <ImageBackground
                      source={{ uri: item.image }}
                      style={styles.eventImage}
                      imageStyle={{ borderRadius: Radius.md }}>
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
              <TouchableOpacity onPress={navToDiscover}>
                <Text style={styles.seeAll}>See all →</Text>
              </TouchableOpacity>
            </View>
            {farmsLoading ? (
              <FlatList horizontal data={[1, 2]} keyExtractor={String}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={() => <View style={{ width: 180, marginRight: 12 }}><SkeletonCard /></View>} />
            ) : (
              <FlatList
                horizontal
                data={farms?.slice(0, 5)}
                keyExtractor={f => f.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.farmCard}
                    activeOpacity={0.9}
                    onPress={() => (navigation as any).navigate('Discover', { screen: 'FarmProfile', params: { farmId: item.id } })}>
                    <ImageBackground
                      source={{ uri: item.images[0] }}
                      style={styles.farmImage}
                      imageStyle={{ borderRadius: Radius.md }}>
                      {item.verified && (
                        <View style={styles.verifiedBadge}>
                          <Icon name="check-circle" size={12} color={Colors.primaryBright} />
                          <Text style={styles.verifiedText}>Verified</Text>
                        </View>
                      )}
                      {item.distance && (
                        <View style={styles.distanceBadge}>
                          <Text style={styles.distanceText}>{item.distance}</Text>
                        </View>
                      )}
                    </ImageBackground>
                    <Text style={styles.farmName} numberOfLines={1}>{item.name}</Text>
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

        {/* Featured Products */}
        {showProducts && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.featuredProducts')}</Text>
              <TouchableOpacity onPress={navToMarketplace}>
                <Text style={styles.seeAll}>See all →</Text>
              </TouchableOpacity>
            </View>
            {productsLoading ? (
              <FlatList horizontal data={[1, 2, 3]} keyExtractor={String}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={() => <View style={{ width: 160, marginRight: 12 }}><SkeletonCard /></View>} />
            ) : (
              <FlatList
                horizontal
                data={products?.slice(0, 6)}
                keyExtractor={p => p.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={({ item }) => (
                  <ProductCard
                    product={item}
                    onPress={() => (navigation as any).navigate('Marketplace', { screen: 'ProductDetail', params: { productId: item.id } })}
                    compact
                  />
                )}
              />
            )}
          </View>
        )}

        {/* Community Feed */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('home.communityPosts')}</Text>
            <TouchableOpacity onPress={navToCommunity}>
              <Text style={styles.seeAll}>See all →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.postsList}>
            {postsLoading ? (
              [1, 2].map(i => <SkeletonCard key={i} />)
            ) : (
              posts?.slice(0, 3).map(post => (
                <PostCard
                  key={post.id}
                  post={post}
                  onPress={() => (navigation as any).navigate('Community', { screen: 'PostDetail', params: { postId: post.id } })}
                />
              ))
            )}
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
  farmImage: { width: '100%', height: 120, justifyContent: 'space-between', flexDirection: 'row', padding: 8 },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.surface, borderRadius: Radius.full, paddingHorizontal: 6, paddingVertical: 3, alignSelf: 'flex-start' },
  verifiedText: { fontSize: 10, color: Colors.primary, fontWeight: '700' },
  distanceBadge: { backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: Radius.full, paddingHorizontal: 6, paddingVertical: 3, alignSelf: 'flex-start' },
  distanceText: { fontSize: 10, color: '#fff', fontWeight: '600' },
  farmName: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMain, paddingHorizontal: 10, paddingTop: 8 },

  postsList: { paddingHorizontal: Spacing.lg, gap: 12 },
});
