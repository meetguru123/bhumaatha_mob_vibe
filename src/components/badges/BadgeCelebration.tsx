import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { useAuthStore } from '../../store/useAuthStore';
import { useActivityStore } from '../../store/useActivityStore';
import { useBadges } from '../../badges/useBadges';
import { BADGES, earnedKeys, tierFinish } from '../../badges/definitions';
import { starName } from '../../services/api/natureStars';
import { BadgeMedal } from './BadgeMedal';
import { StarIcon } from './StarIcon';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Button } from '../common/Button';
import { PressableScale } from '../common/PressableScale';
import { Glyph } from '../art/Glyph';

/**
 * Watches the user's badges and celebrates newly earned ones once.
 * First run on a device: everything already earned is marked as seen and only the welcome badge is shown.
 */
export const BadgeCelebration: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useAppNavigation();
  const userId = useAuthStore(s => s.user?.id);
  const seen = useActivityStore(s => (userId ? s.seenBadges[userId] : undefined));
  const markSeen = useActivityStore(s => s.markSeen);
  const { ready, badges, stars } = useBadges();
  const [queue, setQueue] = useState<string[]>([]);
  const scale = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    if (!ready || !userId) return;
    const keys = [...earnedKeys(badges), ...stars.map(s => `star:${s.id}:${s.badge}`)];
    if (seen === undefined) {
      markSeen(userId, keys);
      setQueue(['welcome:1']);
      return;
    }
    const fresh = keys.filter(k => !seen.includes(k));
    if (fresh.length) {
      markSeen(userId, fresh);
      setQueue(q => [...q, ...fresh]);
    }
  }, [ready, userId, badges, stars, seen, markSeen]);

  const current = queue[0];
  useEffect(() => {
    if (!current) return;
    scale.setValue(0.6);
    // One-time pop-in; no looping animation.
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5, tension: 80 }).start();
  }, [current, scale]);

  if (!current) return null;

  let medal: { shape: string; color: string; symbol: string; finish: string } = { shape: 'medal', color: 'green', symbol: 'medal', finish: 'gold' };
  let name = '';
  let star: (typeof stars)[number] | undefined;
  if (current.startsWith('star:')) {
    const [, id, type] = current.split(':');
    const found = stars.find(s => s.id === id) ?? { id, badge: type, reason: '', awardedAt: '', name: null, emoji: null, imageUrl: null, shape: null, finish: null, color: null, symbol: null };
    star = found;
    name = starName(found, t);
  } else {
    const [id, tier] = current.split(':');
    const def = BADGES.find(b => b.id === id);
    if (def) medal = { ...def.medal, finish: tierFinish(Number(tier) || 1, def.tiers.length) };
    const title = t(`badges.${id}.title`);
    name = def && def.tiers.length > 1 ? t('badges.newTier', { badge: title, n: tier }) : title;
  }
  const rest = queue.length - 1;
  const close = () => setQueue([]);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
          <View style={styles.confettiRow}><Glyph name="celebrate" size={40} /><Glyph name="leaf" size={34} /><Glyph name="sparkle" size={40} /></View>
          <View style={styles.medal}>{star ? <StarIcon star={star} size={92} /> : <BadgeMedal badge={medal} size={124} />}</View>
          <Text style={styles.title}>{t('badges.newTitle')}</Text>
          <Text style={styles.body}>{t('badges.newBody', { badge: name })}</Text>
          {rest > 0 && <Text style={styles.more}>{t('badges.more', { n: rest })}</Text>}
          <Button title={t('badges.awesome')} onPress={() => setQueue(q => q.slice(1))} fullWidth size="lg" style={styles.btn} />
          <PressableScale onPress={() => { close(); navigation.navigate('Badges'); }} style={styles.link}>
            <Text style={styles.linkText}>{t('badges.seeAll')}</Text>
          </PressableScale>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(6,24,16,0.55)', alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  card: { width: '100%', maxWidth: 360, alignItems: 'center', padding: 26, borderRadius: Radius.xl, backgroundColor: Colors.background, ...Shadow.lg },
  confettiRow: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  confetti: { fontSize: 26, letterSpacing: 6 },
  medal: { marginTop: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, marginTop: 18 },
  body: { fontSize: FontSize.lg, color: Colors.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 24 },
  more: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '800', marginTop: 6 },
  btn: { marginTop: 22 },
  link: { marginTop: 14, padding: 6 },
  linkText: { fontSize: FontSize.md, color: Colors.primary, fontWeight: '800' },
});
