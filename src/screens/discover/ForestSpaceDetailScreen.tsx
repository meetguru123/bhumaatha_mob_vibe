import React from 'react';
import {
  View, Text, ScrollView, Image, StyleSheet, TouchableOpacity, FlatList, StatusBar,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { DiscoverTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius } from '../../constants/theme';
import { SkeletonCard } from '../../components/common/SkeletonCard';
import { fetchForestSpaceById } from '../../services/api/forestSpaces';

type Props = NativeStackScreenProps<DiscoverTabParams, 'ForestSpaceDetail'>;

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=800';

export const ForestSpaceDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { forestSpaceId } = route.params;
  const { data: space, isLoading } = useQuery({
    queryKey: ['forest_space', forestSpaceId],
    queryFn: () => fetchForestSpaceById(forestSpaceId),
  });

  if (isLoading) return <View style={styles.flex}><SkeletonCard /></View>;
  if (!space) return <View style={styles.flex}><Text style={styles.error}>Forest space not found</Text></View>;

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false}>

        <View style={styles.heroWrapper}>
          <Image
            source={{ uri: space.images[0] ?? FALLBACK_IMAGE }}
            style={styles.hero}
            resizeMode="cover"
          />
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <View style={styles.areaBadge}>
            <Text style={styles.areaText}>🌳 {space.areaInAcres} acres</Text>
          </View>
        </View>

        <View style={styles.body}>
          <Text style={styles.name}>{space.name}</Text>
          {!!space.registeredBy && (
            <Text style={styles.sub}>Registered by {space.registeredBy}</Text>
          )}
          <Text style={styles.coords}>📍 {space.lat.toFixed(4)}, {space.lng.toFixed(4)}</Text>

          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.description}>{space.description || 'No description available.'}</Text>

          {space.images.length > 1 && (
            <>
              <Text style={styles.sectionTitle}>Gallery</Text>
              <FlatList
                horizontal
                data={space.images}
                keyExtractor={(_, i) => `${i}`}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10 }}
                renderItem={({ item }) => (
                  <Image source={{ uri: item }} style={styles.galleryImg} resizeMode="cover" />
                )}
              />
            </>
          )}

          <View style={{ height: Spacing.xl }} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>🌳 Explore This Space</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  heroWrapper: { position: 'relative' },
  hero: { width: '100%', height: 280 },
  backBtn: {
    position: 'absolute', top: 48, left: 16,
    backgroundColor: 'rgba(0,0,0,0.45)', width: 36, height: 36,
    borderRadius: 18, alignItems: 'center', justifyContent: 'center',
  },
  backArrow: { color: '#fff', fontSize: 18 },
  areaBadge: {
    position: 'absolute', bottom: 14, right: 14,
    backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 12,
    paddingVertical: 5, borderRadius: Radius.full,
  },
  areaText: { color: '#fff', fontSize: FontSize.xs, fontWeight: '700' },
  body: { padding: Spacing.lg },
  name: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain },
  sub: { fontSize: FontSize.md, color: Colors.textMuted, marginTop: 3 },
  coords: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 4, marginBottom: Spacing.sm },
  sectionTitle: {
    fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain,
    marginTop: Spacing.lg, marginBottom: Spacing.sm,
  },
  description: { fontSize: FontSize.md, color: Colors.textMain, lineHeight: 24 },
  galleryImg: { width: 180, height: 130, borderRadius: Radius.md },
  footer: {
    padding: Spacing.md, borderTopWidth: 1,
    borderTopColor: Colors.border, backgroundColor: Colors.surface,
  },
  primaryBtn: {
    backgroundColor: Colors.primary, paddingVertical: 14,
    borderRadius: Radius.md, alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: FontSize.md },
  error: { padding: Spacing.lg, color: Colors.error },
});
