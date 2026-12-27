import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, FontSize, Radius } from '../../constants/theme';
import { useBadges } from '../../badges/useBadges';
import { SkeletonBox } from '../common/SkeletonCard';
import { PressableScale } from '../common/PressableScale';
import { LEVEL_MEDAL, tierFinish } from '../../badges/definitions';
import { BadgeMedal } from './BadgeMedal';
import { StarIcon } from './StarIcon';

/** Eco level (Seed → Forest), points and progress. Compact variant shows earned badge emojis and opens the Badges screen. */
export const LevelCard: React.FC<{ compact?: boolean; onPress?: () => void }> = ({ compact, onPress }) => {
  const { t } = useTranslation();
  const { isLoading, points, level, earnedCount, badges, stars } = useBadges();

  if (isLoading) return <SkeletonBox height={compact ? 150 : 130} borderRadius={Radius.lg} />;

  const earned = [
    ...stars.map(s => <StarIcon key={s.id} star={s} size={20} />),
    ...badges.filter(b => b.tier > 0).map(b => <BadgeMedal key={b.def.id} badge={{ ...b.def.medal, finish: tierFinish(b.tier, b.maxTier) }} size={27} />),
  ];

  const body = (
    <View style={styles.card}>
      <View style={styles.top}>
        <BadgeMedal badge={LEVEL_MEDAL[level.current.key] ?? LEVEL_MEDAL.seed} size={54} />
        <View style={styles.flex}>
          <Text style={styles.levelName}>{t(`badges.levels.${level.current.key}`)}</Text>
          <Text style={styles.points}>{t('badges.points', { n: points })} · {t('badges.earnedCount', { n: earnedCount })}</Text>
        </View>
        {compact && <Text style={styles.chev}>›</Text>}
      </View>
      <View style={styles.track}><View style={[styles.fill, { width: `${Math.round(level.progress * 100)}%` }]} /></View>
      <Text style={styles.next}>
        {level.next
          ? t('badges.nextLevel', { n: level.toNext, level: t(`badges.levels.${level.next.key}`) })
          : t('badges.maxLevel')}
      </Text>
      {compact && earned.length > 0 && (
        <View style={styles.emojis}>
          {earned.slice(0, 8)}
          {earned.length > 8 && <Text style={styles.moreText}>{t('badges.more', { n: earned.length - 8 })}</Text>}
        </View>
      )}
    </View>
  );

  return onPress ? <PressableScale onPress={onPress} to={0.98} accessibilityRole="button" accessibilityLabel={t('badges.seeAll')}>{body}</PressableScale> : body;
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { padding: 18, borderRadius: Radius.lg, backgroundColor: Colors.primaryDark },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  levelBubble: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  levelEmoji: { fontSize: 30 },
  levelName: { fontSize: FontSize.xl, fontWeight: '900', color: '#fff' },
  points: { fontSize: FontSize.sm, color: Colors.lime, fontWeight: '700', marginTop: 2 },
  chev: { fontSize: 30, color: 'rgba(255,255,255,0.7)', fontWeight: '300' },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.15)', marginTop: 16, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: Colors.lime },
  next: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.8)', marginTop: 8 },
  emojis: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 14 },
  mini: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  miniEmoji: { fontSize: 17 },
  moreText: { fontSize: FontSize.xs, color: Colors.lime, fontWeight: '800', marginLeft: 4 },
});
