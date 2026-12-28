import React, { useEffect, useRef } from 'react';
import { Animated, StatusBar, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { DiscoverTabParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { DetailHero } from '../../components/common/DetailHero';
import { PressableScale } from '../../components/common/PressableScale';
import { CollapsingBar } from '../../components/common/CollapsingBar';
import { fetchForestSpaceById } from '../../services/api/forestSpaces';
import { openMaps, shareText } from '../../lib/contact';
import { DetailSkeleton, NotFound } from './FarmProfileScreen';
import { useActivityStore } from '../../store/useActivityStore';
import { ReviewsSection } from '../../components/reviews/ReviewsSection';
import { GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<DiscoverTabParams, 'ForestSpaceDetail'>;

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=800';
const ETIQUETTE = [
  { key: 'e1', icon: 'shoe-print' },
  { key: 'e2', icon: 'bag-personal-outline' },
  { key: 'e3', icon: 'music-note-off' },
  { key: 'e4', icon: 'flower-outline' },
];

export const ForestSpaceDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { forestSpaceId } = route.params;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;
  const { data: space, isLoading } = useQuery({ queryKey: ['forest_space', forestSpaceId], queryFn: () => fetchForestSpaceById(forestSpaceId) });
  const visitForest = useActivityStore(s => s.visitForest);
  // Counts toward the Forest Friend badge.
  useEffect(() => { if (space) visitForest(space.id); }, [space, visitForest]);

  if (isLoading) return <DetailSkeleton />;
  if (!space) return <NotFound label={t('home.forestSpaces')} onBack={() => navigation.goBack()} />;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Animated.ScrollView
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}>
        <DetailHero
          scrollY={scrollY}
          images={space.images}
          fallback={FALLBACK_IMAGE}
          onBack={() => navigation.goBack()}
          badge={t('farmDetail.acres', { n: space.areaInAcres })}
          badgeGlyph="tree"
          onShare={() => shareText(`${space.name} — BHUMAATHA`)}
          saveItem={{ id: space.id, kind: 'forest', title: space.name, subtitle: t('farmDetail.acres', { n: space.areaInAcres }), image: space.images[0] ?? FALLBACK_IMAGE }}
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.kicker}>{t('forestDetail.kicker')}</Text>
          <Text style={styles.name}>{space.name}</Text>

          <PressableScale style={styles.mapRow} onPress={() => openMaps(space.lat, space.lng, space.name)} to={0.98}>
            <View style={styles.mapIcon}><Icon name="map-marker-path" size={22} color={Colors.primaryDark} /></View>
            <View style={styles.flex}>
              <Text style={styles.mapTitle}>{t('forestDetail.openMaps')}</Text>
              <Text style={styles.mapSub}>{t('forestDetail.area')}: {t('farmDetail.acres', { n: space.areaInAcres })}</Text>
            </View>
            <Icon name="chevron-right" size={22} color={Colors.textMuted} />
          </PressableScale>

          <Text style={styles.sectionTitle}>{t('forestDetail.about')}</Text>
          <Text style={styles.description}>{space.description || t('forestDetail.defaultAbout')}</Text>

          <GlyphText name="parrot" style={styles.sectionTitle}>{t('forestDetail.etiquetteTitle')}</GlyphText>
          {ETIQUETTE.map(e => (
            <View key={e.key} style={styles.rule}>
              <View style={styles.ruleIcon}><Icon name={e.icon} size={18} color={Colors.primary} /></View>
              <Text style={styles.ruleText}>{t(`forestDetail.${e.key}`)}</Text>
            </View>
          ))}

          <ReviewsSection type="forest_space" id={forestSpaceId} />
        </View>
      </Animated.ScrollView>
      <CollapsingBar scrollY={scrollY} title={space.name} onBack={() => navigation.goBack()} />

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <PressableScale style={styles.primaryBtn} onPress={() => openMaps(space.lat, space.lng, space.name)}>
          <Icon name="directions" size={22} color={Colors.primaryDark} />
          <Text style={styles.primaryText}>{t('forestDetail.openMaps')}</Text>
        </PressableScale>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scroll: { paddingBottom: 130 },
  sheet: { marginTop: -36, backgroundColor: Colors.background, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: Spacing.lg, paddingTop: 14 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: Colors.separator, marginBottom: 18 },
  kicker: { fontSize: FontSize.xs, fontWeight: '900', color: Colors.primary, letterSpacing: 1.5 },
  name: { fontSize: FontSize.xxxl - 4, fontWeight: '900', color: Colors.textMain, letterSpacing: -1, lineHeight: 36, marginTop: 4 },
  mapRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, padding: 14, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  mapIcon: { width: 44, height: 44, borderRadius: 16, backgroundColor: Colors.lime, alignItems: 'center', justifyContent: 'center' },
  mapTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  mapSub: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  sectionTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.5, marginTop: 28, marginBottom: 12 },
  description: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 25 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surface, marginBottom: 8 },
  ruleIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  ruleText: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, fontWeight: '600' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: Spacing.lg, paddingTop: 14, backgroundColor: 'rgba(243,248,240,0.97)', borderTopWidth: 1, borderTopColor: Colors.border },
  primaryBtn: { height: 56, borderRadius: 28, backgroundColor: Colors.lime, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { fontSize: FontSize.md, fontWeight: '900', color: Colors.primaryDark },
});
