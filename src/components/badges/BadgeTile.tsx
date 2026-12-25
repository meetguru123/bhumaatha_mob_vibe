import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius, Shadow } from '../../constants/theme';
import { BadgeProgress } from '../../badges/definitions';
import { PressableScale } from '../common/PressableScale';

interface Props {
  badge: BadgeProgress;
  onAction?: () => void;
}

/** One badge: earned (coloured, tier stars) or locked (muted, progress bar, what to do next). */
export const BadgeTile: React.FC<Props> = ({ badge, onAction }) => {
  const { t } = useTranslation();
  const { def, tier, maxTier, value, nextGoal, progress, unavailable } = badge;
  const earned = tier > 0;
  const title = t(`badges.${def.id}.title`);

  return (
    <View style={[styles.card, earned && { backgroundColor: def.bg, borderColor: `${def.color}33` }]}
      accessible accessibilityLabel={`${title}. ${earned ? t('badges.tier', { n: tier }) : t('badges.toGo', { n: nextGoal ? nextGoal - value : 0 })}`}>
      <View style={[styles.medal, earned ? { backgroundColor: '#fff', borderColor: def.color } : styles.medalLocked]}>
        <Text style={[styles.emoji, !earned && styles.emojiLocked]}>{def.emoji}</Text>
        {!earned && <View style={styles.lock}><Icon name="lock" size={11} color="#fff" /></View>}
      </View>
      <Text style={[styles.title, earned && { color: def.color }]} numberOfLines={2}>{title}</Text>

      {maxTier > 1 && (
        <View style={styles.stars}>
          {Array.from({ length: maxTier }, (_, i) => (
            <Icon key={i} name={i < tier ? 'star' : 'star-outline'} size={14} color={i < tier ? Colors.accent : Colors.separator} />
          ))}
        </View>
      )}

      <Text style={styles.desc} numberOfLines={2}>{t(`badges.${def.id}.desc`)}</Text>

      {unavailable ? (
        <Text style={styles.soon}>{t('badges.comingSoon')}</Text>
      ) : nextGoal === null ? (
        <Text style={[styles.done, { color: def.color }]}>✓ {t('badges.done')}</Text>
      ) : (
        <>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(progress * 100)}%`, backgroundColor: def.color }]} />
          </View>
          <Text style={styles.count}>{t('badges.progress', { cur: value, goal: nextGoal })} · {t('badges.toGo', { n: nextGoal - value })}</Text>
          {onAction && (
            <PressableScale style={[styles.go, { borderColor: def.color }]} onPress={onAction}>
              <Text style={[styles.goText, { color: def.color }]}>{t('badges.go')}</Text>
              <Icon name="arrow-right" size={14} color={def.color} />
            </PressableScale>
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { flex: 1, alignItems: 'center', padding: 14, borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, ...Shadow.sm },
  medal: { width: 64, height: 64, borderRadius: 32, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  medalLocked: { backgroundColor: Colors.surfaceSecondary, borderColor: Colors.border },
  emoji: { fontSize: 30 },
  emojiLocked: { opacity: 0.35 },
  lock: { position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: Colors.textMuted, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  title: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, textAlign: 'center', marginTop: 10 },
  stars: { flexDirection: 'row', gap: 2, marginTop: 4 },
  desc: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'center', marginTop: 4, lineHeight: 16, minHeight: 32 },
  track: { alignSelf: 'stretch', height: 6, borderRadius: 3, backgroundColor: Colors.border, marginTop: 10, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  count: { fontSize: 11, color: Colors.textSecondary, marginTop: 6, textAlign: 'center' },
  go: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10, paddingHorizontal: 12, paddingVertical: 5, borderRadius: Radius.full, borderWidth: 1.5 },
  goText: { fontSize: FontSize.xs, fontWeight: '800' },
  done: { fontSize: FontSize.xs, fontWeight: '800', marginTop: 10 },
  soon: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.warning, marginTop: 10 },
});
