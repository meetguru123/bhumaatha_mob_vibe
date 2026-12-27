import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, FontSize, Radius, Shadow } from '../../constants/theme';
import { BlogCard } from '../../services/api/blog';
import { PressableScale } from '../common/PressableScale';
import { SmartImage } from '../common/SmartImage';

const FALLBACK = 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800';

/** Blog post card. `wide` is the big featured layout; otherwise a compact row. */
export const BlogCardView: React.FC<{ post: BlogCard; onPress: () => void; wide?: boolean; width?: number }> = ({ post, onPress, wide, width }) => {
  const { t } = useTranslation();
  const meta = `${t(`eg.bl.cats.${post.category}`)} · ${t('eg.bl.minRead', { n: post.minutes })}`;
  if (wide)
    return (
      <PressableScale style={[styles.wide, width ? { width } : null]} onPress={onPress} to={0.98} accessibilityRole="button" accessibilityLabel={post.title}>
        <SmartImage uri={post.cover ?? FALLBACK} style={styles.wideImg} />
        <View style={styles.wideBody}>
          <Text style={styles.meta}>{meta}</Text>
          <Text style={styles.wideTitle} numberOfLines={2}>{post.title}</Text>
          {!!post.excerpt && <Text style={styles.excerpt} numberOfLines={2}>{post.excerpt}</Text>}
        </View>
      </PressableScale>
    );
  return (
    <PressableScale style={styles.row} onPress={onPress} to={0.98} accessibilityRole="button" accessibilityLabel={post.title}>
      <SmartImage uri={post.cover ?? FALLBACK} style={styles.thumb} />
      <View style={styles.rowBody}>
        <Text style={styles.meta} numberOfLines={1}>{meta}</Text>
        <Text style={styles.rowTitle} numberOfLines={2}>{post.title}</Text>
        {!!post.excerpt && <Text style={styles.rowExcerpt} numberOfLines={2}>{post.excerpt}</Text>}
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  wide: { borderRadius: Radius.lg, backgroundColor: Colors.surface, overflow: 'hidden', ...Shadow.sm },
  wideImg: { width: '100%', height: 180 },
  wideBody: { padding: 14 },
  meta: { fontSize: 11, fontWeight: '800', color: Colors.primary, textTransform: 'uppercase', letterSpacing: 0.5 },
  wideTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, marginTop: 4, lineHeight: 26 },
  excerpt: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 4, lineHeight: 20 },
  row: { flexDirection: 'row', gap: 12, padding: 10, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  thumb: { width: 96, height: 96, borderRadius: Radius.md },
  rowBody: { flex: 1, justifyContent: 'center' },
  rowTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain, marginTop: 3, lineHeight: 21 },
  rowExcerpt: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 3, lineHeight: 17 },
});
