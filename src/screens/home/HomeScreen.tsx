import React from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  RefreshControl,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainTabParams, HomeTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing } from '../../constants/theme';
import { SectionHeader } from '../../components/home/SectionHeader';
import { FeaturedCard } from '../../components/home/FeaturedCard';
import { SkeletonCard } from '../../components/common/SkeletonCard';
import { useAuthStore } from '../../store/useAuthStore';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { FARMING_CATEGORIES } from '../../constants/categories';
import { fetchEvents } from '../../services/api/events';
import { fetchFarms } from '../../services/api/farms';
import { fetchProducts } from '../../services/api/marketplace';
import { fetchPosts } from '../../services/api/community';
import { PostCard } from '../../components/community/PostCard';

type Props = CompositeScreenProps<
  NativeStackScreenProps<HomeTabParams, 'HomeScreen'>,
  BottomTabScreenProps<MainTabParams>
>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const user = useAuthStore(s => s.user);
  const { selectedCategories } = usePreferencesStore();
  const queryClient = useQueryClient();

  const showEvents = selectedCategories.includes('WORKSHOPS_EVENTS') || selectedCategories.length === 0;
  const showFarms = selectedCategories.some(c => FARMING_CATEGORIES.includes(c)) || selectedCategories.length === 0;
  const showSeeds = selectedCategories.includes('SEED_SAVING') || selectedCategories.length === 0;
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

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}>

        {/* Greeting */}
        <View style={styles.greetingRow}>
          <View>
            <Text style={styles.greeting}>{t('home.greeting', { name: user?.name?.split(' ')[0] || 'Friend' })}</Text>
            <Text style={styles.tagline}>🌿 {t('common.tagline')}</Text>
          </View>
          <Text style={styles.greetingEmoji}>🌾</Text>
        </View>

        {/* Upcoming Events */}
        {showEvents && (
          <View style={styles.section}>
            <SectionHeader title={t('home.upcomingEvents')} onSeeAll={navToDiscover} />
            {eventsLoading ? (
              <FlatList horizontal data={[1, 2, 3]} keyExtractor={String} showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={() => <View style={{ width: 200, marginRight: 16 }}><SkeletonCard /></View>} />
            ) : (
              <FlatList
                horizontal
                data={events?.slice(0, 5)}
                keyExtractor={i => i.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={({ item }) => (
                  <FeaturedCard
                    title={item.title}
                    subtitle={item.location}
                    image={item.image}
                    badge={item.date}
                    badgeColor="#E3F2FD"
                    onPress={() => (navigation as any).navigate('Discover', { screen: 'EventDetail', params: { eventId: item.id } })}
                  />
                )}
              />
            )}
          </View>
        )}

        {/* Nearby Farms */}
        {showFarms && (
          <View style={styles.section}>
            <SectionHeader title={t('home.nearbyFarms')} onSeeAll={navToDiscover} />
            {farmsLoading ? (
              <FlatList horizontal data={[1, 2]} keyExtractor={String} showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={() => <View style={{ width: 200, marginRight: 16 }}><SkeletonCard /></View>} />
            ) : (
              <FlatList
                horizontal
                data={farms?.slice(0, 5)}
                keyExtractor={f => f.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={({ item }) => (
                  <FeaturedCard
                    title={item.name}
                    subtitle={item.location}
                    image={item.images[0]}
                    distance={item.distance}
                    badge={item.verified ? '✓ Verified' : undefined}
                    badgeColor="#E8F5E9"
                    onPress={() => (navigation as any).navigate('Discover', { screen: 'FarmProfile', params: { farmId: item.id } })}
                  />
                )}
              />
            )}
          </View>
        )}

        {/* Featured Products */}
        {showProducts && (
          <View style={styles.section}>
            <SectionHeader title={t('home.featuredProducts')} onSeeAll={navToMarketplace} />
            {productsLoading ? (
              <FlatList horizontal data={[1, 2, 3]} keyExtractor={String} showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={() => <View style={{ width: 200, marginRight: 16 }}><SkeletonCard /></View>} />
            ) : (
              <FlatList
                horizontal
                data={products?.slice(0, 5)}
                keyExtractor={p => p.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
                renderItem={({ item }) => (
                  <FeaturedCard
                    title={item.name}
                    subtitle={`₹${item.price}/${item.unit}`}
                    image={item.images[0]}
                    distance={item.distance}
                    onPress={() => (navigation as any).navigate('Marketplace', { screen: 'ProductDetail', params: { productId: item.id } })}
                  />
                )}
              />
            )}
          </View>
        )}

        {/* Community Posts */}
        <View style={styles.section}>
          <SectionHeader title={t('home.communityPosts')} onSeeAll={navToCommunity} />
          <View style={{ paddingHorizontal: Spacing.md }}>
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

        <View style={{ height: Spacing.xl }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  greetingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg, paddingTop: 52 },
  greeting: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.textMain },
  tagline: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  greetingEmoji: { fontSize: 32 },
  section: { marginBottom: Spacing.lg },
  hList: { paddingLeft: Spacing.md, paddingRight: Spacing.sm },
});
