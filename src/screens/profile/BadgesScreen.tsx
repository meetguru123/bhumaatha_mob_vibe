import React from 'react';
import { RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { TopBar } from '../../components/common/ui';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { BadgeTile } from '../../components/badges/BadgeTile';
import { LevelCard } from '../../components/badges/LevelCard';
import { useBadges } from '../../badges/useBadges';
import { navigateToAction } from '../../badges/navigateToAction';
import { starName } from '../../services/api/natureStars';
import { StarIcon } from '../../components/badges/StarIcon';
import { GlyphText } from '../../components/art/Glyph';

export const BadgesScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useAppNavigation();
  const { badges, stars, isLoading, refetch, isRefetching } = useBadges();

  // Earned first, then closest to unlocking; features not live yet go last.
  const sorted = [...badges].sort((a, b) =>
    Number(a.unavailable) - Number(b.unavailable) || b.tier - a.tier || b.progress - a.progress);
  const rows: (typeof sorted)[] = [];
  for (let i = 0; i < sorted.length; i += 2) rows.push(sorted.slice(i, i + 2));

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={t('badges.title')} subtitle={t('badges.subtitle')} onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary} colors={[Colors.primary]} />}>
        <LevelCard />

        <GlyphText name="star" style={styles.section}>{t('badges.natureStars')}</GlyphText>
        <Text style={styles.sectionSub}>{t('badges.natureStarsSub')}</Text>
        {isLoading ? <SkeletonBox height={90} borderRadius={Radius.lg} /> : stars.length ? (
          <View style={styles.stars}>
            {stars.map(s => (
              <View key={s.id} style={styles.star}>
                <StarIcon star={s} size={34} />
                <View style={styles.flex}>
                  <Text style={styles.starName}>{starName(s, t)}</Text>
                  {!!s.reason && <Text style={styles.starReason} numberOfLines={3}>{s.reason}</Text>}
                </View>
              </View>
            ))}
          </View>
        ) : <Text style={styles.empty}>{t('badges.noStars')}</Text>}

        <GlyphText name="medal" style={styles.section}>{t('badges.title')}</GlyphText>
        {isLoading ? (
          [0, 1, 2].map(i => (
            <View key={i} style={styles.row}>
              <SkeletonBox height={200} borderRadius={Radius.lg} style={styles.flex} />
              <SkeletonBox height={200} borderRadius={Radius.lg} style={styles.flex} />
            </View>
          ))
        ) : rows.map((pair, i) => (
          <View key={i} style={styles.row}>
            {pair.map(b => (
              <BadgeTile
                key={b.def.id}
                badge={b}
                onAction={b.def.action && !b.unavailable ? () => navigateToAction(navigation, b.def.action!) : undefined}
              />
            ))}
            {pair.length === 1 && <View style={styles.flex} />}
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 48 },
  flex: { flex: 1 },
  section: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, marginTop: 26, letterSpacing: -0.4 },
  sectionSub: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 2, marginBottom: 12 },
  stars: { gap: 10 },
  star: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: Radius.lg, backgroundColor: '#FFF6DE', borderWidth: 1, borderColor: '#F5E3B0' },
  starName: { fontSize: FontSize.md, fontWeight: '900', color: '#6B4A0F' },
  starReason: { fontSize: FontSize.sm, color: '#6B4A0F', opacity: 0.8, marginTop: 2 },
  empty: { fontSize: FontSize.sm, color: Colors.textMuted, lineHeight: 20 },
  row: { flexDirection: 'row', gap: 12, marginTop: 12 },
});
