import React from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, StatusBar } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { CommunityTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Shadow } from '../../constants/theme';
import { PostCard } from '../../components/community/PostCard';
import { SkeletonCard } from '../../components/common/SkeletonCard';
import { EmptyState } from '../../components/common/EmptyState';
import { fetchPosts } from '../../services/api/community';
import { usePreferencesStore } from '../../store/usePreferencesStore';

type Props = NativeStackScreenProps<CommunityTabParams, 'CommunityScreen'>;

export const CommunityScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { selectedCategories } = usePreferencesStore();

  const { data: posts, isLoading } = useQuery({
    queryKey: ['posts', selectedCategories],
    queryFn: () => fetchPosts(selectedCategories),
  });

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.header}>
        <Text style={styles.title}>{t('community.title')}</Text>
      </View>

      <FlatList
        data={posts}
        keyExtractor={p => p.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onPress={() => navigation.navigate('PostDetail', { postId: item.id })}
          />
        )}
        ListEmptyComponent={
          isLoading
            ? <View>{[1, 2, 3].map(i => <SkeletonCard key={i} />)}</View>
            : <EmptyState title={t('community.noPostsYet')} subtitle="Share your farming experience with the community" actionLabel={t('community.createPost')} onAction={() => navigation.navigate('CreatePost')} />
        }
      />

      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('CreatePost')}>
        <Icon name="pencil-plus" size={26} color="#fff" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  header: { paddingTop: 56, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm },
  title: { fontSize: FontSize.xxl, fontWeight: '800', color: Colors.textMain, letterSpacing: -0.5 },
  list: { padding: Spacing.lg, gap: 12, paddingBottom: 100 },
  fab: { position: 'absolute', bottom: 28, right: 20, width: 54, height: 54, borderRadius: 27, backgroundColor: Colors.primaryBright, alignItems: 'center', justifyContent: 'center', ...Shadow.md },
});
