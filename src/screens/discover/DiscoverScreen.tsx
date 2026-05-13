import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  Image,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { DiscoverTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius, Shadow } from '../../constants/theme';
import { SkeletonCard } from '../../components/common/SkeletonCard';
import { Badge } from '../../components/common/Badge';
import { fetchFarms } from '../../services/api/farms';
import { fetchEvents } from '../../services/api/events';
import { fetchSeeds } from '../../services/api/seeds';
import { fetchForestSpaces } from '../../services/api/forestSpaces';
import { useAuthStore } from '../../store/useAuthStore';

type Props = NativeStackScreenProps<DiscoverTabParams, 'DiscoverScreen'>;

type Tab = 'farms' | 'events' | 'seeds' | 'forest';

export const DiscoverScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const userId = useAuthStore(s => s.user?.id);
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>(route.params?.initialTab ?? 'farms');
  const [isMapView, setIsMapView] = useState(false);

  useEffect(() => {
    if (route.params?.initialTab) {
      setActiveTab(route.params.initialTab);
    }
  }, [route.params?.initialTab]);

  const { data: farms, isLoading: farmsLoading } = useQuery({ queryKey: ['farms', userId], queryFn: () => fetchFarms() });
  const { data: events, isLoading: eventsLoading } = useQuery({ queryKey: ['events', userId], queryFn: () => fetchEvents() });
  const { data: seeds, isLoading: seedsLoading } = useQuery({ queryKey: ['seeds', query, userId], queryFn: () => fetchSeeds(query) });
  const { data: forestSpaces, isLoading: forestLoading } = useQuery({ queryKey: ['forest_spaces', userId], queryFn: fetchForestSpaces });

  const tabs: { key: Tab; label: string }[] = [
    { key: 'farms', label: t('discover.farms') },
    { key: 'events', label: t('discover.events') },
    { key: 'seeds', label: t('discover.seeds') },
    { key: 'forest', label: '🌳 Forest' },
  ];

  const filteredFarms = (farms ?? []).filter(f =>
    !query || f.name.toLowerCase().includes(query.toLowerCase()) || f.location.toLowerCase().includes(query.toLowerCase()),
  );
  const filteredEvents = (events ?? []).filter(e =>
    !query || e.title.toLowerCase().includes(query.toLowerCase()) || e.location.toLowerCase().includes(query.toLowerCase()),
  );
  const filteredSeeds = seeds ?? [];
  const filteredForest = (forestSpaces ?? []).filter(f =>
    !query || f.name.toLowerCase().includes(query.toLowerCase()) || f.description.toLowerCase().includes(query.toLowerCase()),
  );

  const isLoading =
    (activeTab === 'farms' && farmsLoading) ||
    (activeTab === 'events' && eventsLoading) ||
    (activeTab === 'seeds' && seedsLoading) ||
    (activeTab === 'forest' && forestLoading);

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      <View style={styles.header}>
        <Text style={styles.title}>{t('discover.title')}</Text>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Icon name="magnify" size={20} color={Colors.textMuted} style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder={t('discover.searchPlaceholder')}
              placeholderTextColor={Colors.textMuted}
              value={query}
              onChangeText={setQuery}
            />
          </View>
          <TouchableOpacity style={styles.mapToggle} onPress={() => setIsMapView(v => !v)}>
            <Icon name={isMapView ? 'format-list-bulleted' : 'map'} size={20} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll}>
          {tabs.map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, activeTab === tab.key && styles.tabActive]}
              onPress={() => setActiveTab(tab.key)}>
              <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>{tab.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {isMapView ? (
        <View style={styles.mapMock}>
          <Text style={styles.mapMockText}>🗺️</Text>
          <Text style={styles.mapMockLabel}>Map View</Text>
          <Text style={styles.mapMockSub}>Interactive map coming soon</Text>
          {(activeTab === 'farms' ? filteredFarms : activeTab === 'events' ? filteredEvents : activeTab === 'forest' ? filteredForest : seeds)?.map(item => (
            <View key={item.id} style={styles.mapPin}>
              <Text>📍 {'name' in item ? item.name : ('title' in item ? item.title : '')}</Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.flex}>
        {activeTab === 'farms' && (
          <FlatList
            data={filteredFarms}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('FarmProfile', { farmId: item.id })}>
                {item.images[0] && <Image source={{ uri: item.images[0] }} style={styles.cardImage} />}
                <View style={styles.cardBody}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.cardTitle}>{item.name}</Text>
                    {item.verified && <Badge label="✓ Verified" color="#E8F5E9" textColor={Colors.success} size="sm" />}
                  </View>
                  <Text style={styles.cardSub}>📍 {item.location}</Text>
                  {item.distance && <Text style={styles.distance}>{item.distance} km away</Text>}
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={isLoading ? <View style={{ padding: Spacing.md }}>{[1, 2, 3].map(i => <SkeletonCard key={i} />)}</View> : <View style={styles.empty}><Text style={styles.emptyText}>No results found</Text></View>}
          />
        )}
        {activeTab === 'events' && (
          <FlatList
            data={filteredEvents}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}>
                {item.image && <Image source={{ uri: item.image }} style={styles.cardImage} />}
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardSub}>📅 {item.date}  •  {item.time}</Text>
                  <Text style={styles.cardSub}>📍 {item.location}</Text>
                  <Text style={styles.cardOrg}>By {item.organizer}</Text>
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={isLoading ? <View style={{ padding: Spacing.md }}>{[1, 2, 3].map(i => <SkeletonCard key={i} />)}</View> : <View style={styles.empty}><Text style={styles.emptyText}>No results found</Text></View>}
          />
        )}
        {activeTab === 'seeds' && (
          <FlatList
            data={filteredSeeds}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('SeedDetail', { seedId: item.id })}>
                <View style={styles.seedIcon}><Text style={{ fontSize: 32 }}>🌱</Text></View>
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  {item.localName && <Text style={styles.localName}>{item.localName}</Text>}
                  <Text style={styles.cardSub}>{item.cropType}  •  {item.origin}</Text>
                  <Badge
                    label={item.availability}
                    color={item.availability === 'available' ? '#E8F5E9' : item.availability === 'limited' ? '#FFF8E1' : '#FFEBEE'}
                    textColor={item.availability === 'available' ? Colors.success : item.availability === 'limited' ? Colors.warning : Colors.error}
                    size="sm"
                  />
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={isLoading ? <View style={{ padding: Spacing.md }}>{[1, 2, 3].map(i => <SkeletonCard key={i} />)}</View> : <View style={styles.empty}><Text style={styles.emptyText}>No results found</Text></View>}
          />
        )}
        {activeTab === 'forest' && (
          <FlatList
            data={filteredForest}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.card}
                onPress={() => navigation.navigate('ForestSpaceDetail', { forestSpaceId: item.id })}>
                <Image
                  source={{ uri: item.images[0] ?? 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=400' }}
                  style={styles.cardImage}
                />
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.cardSub}>🌳 {item.areaInAcres} acres</Text>
                  {!!item.description && (
                    <Text style={styles.cardSub} numberOfLines={2}>{item.description}</Text>
                  )}
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={isLoading ? <View style={{ padding: Spacing.md }}>{[1, 2, 3].map(i => <SkeletonCard key={i} />)}</View> : <View style={styles.empty}><Text style={styles.emptyText}>No forest spaces found</Text></View>}
          />
        )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.background, paddingTop: 52, paddingBottom: 8 },
  title: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, paddingHorizontal: Spacing.lg, marginBottom: Spacing.sm },
  searchRow: { flexDirection: 'row', paddingHorizontal: Spacing.md, gap: 8, marginBottom: Spacing.sm },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderRadius: Radius.full, paddingHorizontal: Spacing.md, height: 44, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, fontSize: FontSize.sm, color: Colors.textMain },
  mapToggle: { width: 44, height: 44, backgroundColor: Colors.surface, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  tabsScroll: { paddingLeft: Spacing.md },
  tab: { paddingHorizontal: Spacing.md, paddingVertical: 8, marginRight: 8, borderRadius: Radius.full, borderWidth: 1.5, borderColor: Colors.border },
  tabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  tabText: { fontSize: FontSize.sm, color: Colors.textMuted, fontWeight: '600' },
  tabTextActive: { color: '#fff' },
  list: { padding: Spacing.md },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, overflow: 'hidden', marginBottom: Spacing.md, flexDirection: 'row', ...Shadow.sm },
  cardImage: { width: 100, height: 90 },
  seedIcon: { width: 80, height: 80, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.accent },
  cardBody: { flex: 1, padding: Spacing.sm },
  cardTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: { flex: 1, fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMain, marginRight: 8 },
  cardSub: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  cardOrg: { fontSize: FontSize.xs, color: Colors.primary, marginTop: 2 },
  localName: { fontSize: FontSize.xs, color: Colors.secondary, fontStyle: 'italic', marginTop: 1 },
  distance: { fontSize: FontSize.xs, color: Colors.primary, marginTop: 2 },
  mapMock: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  mapMockText: { fontSize: 64 },
  mapMockLabel: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.textMain, marginTop: 8 },
  mapMockSub: { fontSize: FontSize.sm, color: Colors.textMuted, marginBottom: Spacing.lg },
  mapPin: { backgroundColor: Colors.surface, padding: 8, borderRadius: Radius.sm, marginVertical: 4, ...Shadow.sm },
  empty: { padding: Spacing.xl, alignItems: 'center' },
  emptyText: { color: Colors.textMuted, fontSize: FontSize.md },
});
