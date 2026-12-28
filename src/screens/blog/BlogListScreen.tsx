import React, { useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { TopBar } from '../../components/common/ui';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { PressableScale } from '../../components/common/PressableScale';
import { BlogCardView } from '../../components/blog/BlogCardView';
import { BLOG_CATEGORIES, BlogCategory, fetchBlogPosts } from '../../services/api/blog';
import { FadeIn } from '../../components/common/FadeIn';
import { Glyph } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'Blog'>;

export const BlogListScreen: React.FC<Props> = ({ navigation }) => {
  const { t, i18n } = useTranslation();
  const [cat, setCat] = useState<BlogCategory | 'all'>('all');
  const { data, isLoading, isRefetching, refetch } = useQuery({ queryKey: ['blog', i18n.language], queryFn: () => fetchBlogPosts(i18n.language) });
  const posts = (data ?? []).filter(p => cat === 'all' || p.category === cat);
  const featured = cat === 'all' ? posts.find(p => p.featured) ?? posts[0] : undefined;
  const rest = posts.filter(p => p !== featured);
  const cats = BLOG_CATEGORIES.filter(c => (data ?? []).some(p => p.category === c));
  const open = (id: string) => navigation.navigate('BlogPost', { id });

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={t('eg.bl.title')} subtitle={t('eg.bl.subtitle')} onBack={() => navigation.goBack()} />
      <FlatList
        data={rest}
        keyExtractor={p => p.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary} colors={[Colors.primary]} />}
        ListHeaderComponent={
          <View>
            {cats.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {(['all', ...cats] as const).map(c => (
                  <PressableScale key={c} style={[styles.chip, cat === c && styles.chipOn]} onPress={() => setCat(c)}>
                    <Text style={[styles.chipText, cat === c && styles.chipTextOn]}>{c === 'all' ? t('eg.bl.all') : t(`eg.bl.cats.${c}`)}</Text>
                  </PressableScale>
                ))}
              </ScrollView>
            )}
            {featured && (
              <View style={styles.featured}>
                <BlogCardView post={featured} wide onPress={() => open(featured.id)} />
              </View>
            )}
          </View>
        }
        renderItem={({ item, index }) => <FadeIn index={index}><BlogCardView post={item} onPress={() => open(item.id)} /></FadeIn>}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.gap}>{[0, 1, 2].map(i => <SkeletonBox key={i} height={116} borderRadius={Radius.lg} />)}</View>
          ) : !featured ? (
            <View style={styles.empty}>
              <Glyph name="book" size={53} />
              <Text style={styles.emptyTitle}>{t('eg.bl.empty')}</Text>
              <Text style={styles.emptySub}>{t('eg.bl.emptySub')}</Text>
            </View>
          ) : null
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  list: { paddingHorizontal: Spacing.lg, paddingBottom: 40, gap: 12 },
  gap: { gap: 12 },
  chips: { gap: 8, paddingBottom: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  chipOn: { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  chipText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMain },
  chipTextOn: { color: '#fff' },
  featured: { marginBottom: 2 },
  empty: { alignItems: 'center', padding: Spacing.xl },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, marginTop: 8 },
  emptySub: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 4, textAlign: 'center' },
});
