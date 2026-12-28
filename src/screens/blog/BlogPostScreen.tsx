import React, { useRef } from 'react';
import { Animated, StatusBar, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { fetchBlogPost } from '../../services/api/blog';
import { DetailHero } from '../../components/common/DetailHero';
import { CollapsingBar } from '../../components/common/CollapsingBar';
import { BlogBody } from '../../components/blog/BlogBody';
import { DetailSkeleton, NotFound } from '../discover/FarmProfileScreen';
import { shareText } from '../../lib/contact';

type Props = NativeStackScreenProps<AppStackParams, 'BlogPost'>;

const FALLBACK = 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200';

export const BlogPostScreen: React.FC<Props> = ({ navigation, route }) => {
  const { id } = route.params;
  const { t, i18n } = useTranslation();
  const { data: post, isLoading } = useQuery({ queryKey: ['blogPost', id, i18n.language], queryFn: () => fetchBlogPost(id, i18n.language) });

  const scrollY = useRef(new Animated.Value(0)).current;

  if (isLoading) return <DetailSkeleton />;
  if (!post) return <NotFound label={t('eg.bl.notFound')} onBack={() => navigation.goBack()} />;

  const date = new Date(post.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Animated.ScrollView onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })} scrollEventThrottle={16} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <DetailHero
          scrollY={scrollY}
          images={post.cover ? [post.cover] : []}
          fallback={FALLBACK}
          height={300}
          onBack={() => navigation.goBack()}
          onShare={() => shareText(`${post.title}\n\n${post.excerpt ?? ''}\n\n— BHUMAATHA`)}
        />
        <View style={styles.sheet}>
          <Text style={styles.meta}>{t(`eg.bl.cats.${post.category}`)} · {t('eg.bl.minRead', { n: post.minutes })}</Text>
          <Text style={styles.title}>{post.title}</Text>
          {!!post.excerpt && <Text style={styles.excerpt}>{post.excerpt}</Text>}
          <Text style={styles.by}>{t('eg.bl.by', { name: post.author })} · {date}</Text>
          <View style={styles.rule} />
          <BlogBody md={post.body} />
          {post.tags.length > 0 && (
            <View style={styles.tags}>
              {post.tags.map(tag => <Text key={tag} style={styles.tag}>#{tag}</Text>)}
            </View>
          )}
        </View>
      </Animated.ScrollView>
      <CollapsingBar scrollY={scrollY} title={post.title} heroHeight={300} onBack={() => navigation.goBack()} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 48 },
  sheet: { marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: Colors.background, paddingHorizontal: Spacing.lg, paddingTop: 22 },
  meta: { fontSize: FontSize.xs, fontWeight: '800', color: Colors.primary, textTransform: 'uppercase', letterSpacing: 0.6 },
  title: { fontSize: 28, fontWeight: '900', color: Colors.textMain, marginTop: 6, lineHeight: 36 },
  excerpt: { fontSize: FontSize.lg, color: Colors.textSecondary, marginTop: 8, lineHeight: 25 },
  by: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 12 },
  rule: { height: 1, backgroundColor: Colors.border, marginVertical: 18 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  tag: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.primary, backgroundColor: `${Colors.primary}10`, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full },
});
