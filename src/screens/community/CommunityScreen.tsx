import React, { useState } from 'react';
import { FlatList, RefreshControl, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { CommunityTabParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing, TAB_BAR_SPACE } from '../../constants/theme';
import { PostCard } from '../../components/community/PostCard';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { ScreenHeader } from '../../components/nature/ScreenHeader';
import { PressableScale } from '../../components/common/PressableScale';
import { fetchMuteUntil, fetchPosts } from '../../services/api/community';
import { ReportSheet } from '../../components/community/ReportSheet';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { useAuthStore } from '../../store/useAuthStore';
import { FadeIn } from '../../components/common/FadeIn';
import { Glyph } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<CommunityTabParams, 'CommunityScreen'>;

export const CommunityScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { selectedCategories } = usePreferencesStore();
  const userId = useAuthStore(s => s.user?.id);
  const { data, isLoading, isRefetching, refetch } = useQuery({ queryKey: ['posts', selectedCategories, userId], queryFn: () => fetchPosts(selectedCategories, userId) });
  const { data: mutedUntil } = useQuery({ queryKey: ['muteUntil', userId], queryFn: () => fetchMuteUntil(userId!), enabled: !!userId });
  const [reporting, setReporting] = useState<string | null>(null);

  const header = <ScreenHeader title={t('community.title')} subtitle={t('community.subtitle')} />;

  // Backend not ready yet → say so honestly instead of a fake feed.
  if (!isLoading && data && !data.available) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
        {header}
        <View style={styles.soon}>
          <Text style={styles.soonTitle}>{t('community.soonTitle')}</Text>
          <Text style={styles.soonBody}>{t('community.soonBody')}</Text>
          {(['soon1', 'soon2', 'soon3'] as const).map((k, i) => (
            <View key={k} style={styles.soonRow}>
              <Glyph name={(['camera', 'raiseHand', 'celebrate'] as const)[i]} size={30} />
              <Text style={styles.soonText}>{t(`community.${k}`)}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <FlatList
        data={data?.posts ?? []}
        keyExtractor={p => p.id}
        ListHeaderComponent={
          <View>
            {header}
            {mutedUntil ? (
              <View style={[styles.composer, styles.mutedBox]}>
                <View style={[styles.composerAvatar, styles.mutedIcon]}><Icon name="volume-off" size={18} color="#fff" /></View>
                <View style={styles.flex}>
                  <Text style={styles.mutedTitle}>{t('eg.cm.muted', { date: new Date(mutedUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) })}</Text>
                  <Text style={styles.mutedSub}>{t('eg.cm.mutedSub')}</Text>
                </View>
              </View>
            ) : (
              <PressableScale style={styles.composer} onPress={() => navigation.navigate('CreatePost')} to={0.98}>
                <View style={styles.composerAvatar}><Icon name="pencil-outline" size={18} color="#fff" /></View>
                <Text style={styles.composerText}>{t('community.write')}</Text>
                <Icon name="image-outline" size={22} color={Colors.textMuted} />
              </PressableScale>
            )}
          </View>
        }
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary} colors={[Colors.primary]} />}
        renderItem={({ item, index }) => (
          <FadeIn index={index} style={styles.pad}>
            <PostCard post={item} onPress={() => navigation.navigate('PostDetail', { postId: item.id })} onReport={() => setReporting(item.id)} />
          </FadeIn>
        )}
        ListEmptyComponent={isLoading
          ? <View style={styles.pad}>{[0, 1].map(i => <SkeletonBox key={i} height={140} borderRadius={Radius.lg} style={styles.skel} />)}</View>
          : (
            <View style={styles.empty}>
              <Glyph name="sunflower" size={53} />
              <Text style={styles.emptyTitle}>{t('community.empty')}</Text>
              <Text style={styles.emptySub}>{t('community.beFirst')}</Text>
            </View>
          )}
      />
      <ReportSheet target={reporting ? { postId: reporting } : null} onClose={() => setReporting(null)} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  mutedBox: { borderRadius: Radius.lg, alignItems: 'flex-start', paddingVertical: 14 },
  mutedIcon: { backgroundColor: Colors.warning },
  mutedTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  mutedSub: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 3, lineHeight: 19 },
  pad: { paddingHorizontal: Spacing.lg },
  skel: { marginBottom: 12 },
  list: { gap: 12, paddingBottom: TAB_BAR_SPACE },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: Spacing.lg, marginTop: -28, marginBottom: 6, padding: 10, paddingRight: 18, borderRadius: Radius.full, backgroundColor: Colors.surface, ...Shadow.md },
  composerAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  composerText: { flex: 1, fontSize: FontSize.md, color: Colors.textMuted },
  soon: { marginHorizontal: Spacing.lg, marginTop: -20, padding: 22, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.md },
  soonTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain },
  soonBody: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 8, lineHeight: 23, marginBottom: 10 },
  soonRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  soonEmoji: { fontSize: 24 },
  soonText: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, fontWeight: '600' },
  empty: { alignItems: 'center', padding: Spacing.xl },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, marginTop: 8 },
  emptySub: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 4 },
});
