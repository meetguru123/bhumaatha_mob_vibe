import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SmartImage } from '../common/SmartImage';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Colors, Radius, FontSize, Shadow } from '../../constants/theme';
import { Post } from '../../types';
import { getCategoryByKey } from '../../constants/categories';
import { setLike } from '../../services/api/community';
import { useAuthStore } from '../../store/useAuthStore';
import { shareText } from '../../lib/contact';
import { PressableScale } from '../common/PressableScale';

interface Props {
  post: Post;
  onPress: () => void;
  expanded?: boolean;
}

export const PostCard: React.FC<Props> = ({ post, onPress, expanded }) => {
  const { t } = useTranslation();
  const userId = useAuthStore(s => s.user?.id);
  const [liked, setLiked] = useState(post.liked ?? false);
  const [likes, setLikes] = useState(post.likes);
  const category = getCategoryByKey(post.category);

  // Optimistic like, saved to the server; rolls back if it fails.
  const handleLike = () => {
    if (!userId) return;
    const next = !liked;
    setLiked(next);
    setLikes(c => c + (next ? 1 : -1));
    setLike(post.id, userId, next).catch(() => {
      setLiked(!next);
      setLikes(c => c + (next ? -1 : 1));
    });
  };

  return (
    <PressableScale style={styles.card} onPress={onPress} to={expanded ? 1 : 0.98}>
      <View style={styles.header}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{post.author.name[0]}</Text></View>
        <View style={styles.authorInfo}>
          <Text style={styles.authorName}>{post.author.name}</Text>
          <Text style={styles.date}>{new Date(post.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
        </View>
        {category && (
          <View style={[styles.catPill, { backgroundColor: `${category.color}18` }]}>
            <Text style={[styles.catPillText, { color: category.color }]}>{t(category.labelKey)}</Text>
          </View>
        )}
      </View>

      <Text style={styles.content} numberOfLines={expanded ? undefined : 4}>{post.content}</Text>
      {post.image && <SmartImage uri={post.image} style={styles.postImage} />}

      <View style={styles.actions}>
        <PressableScale style={styles.action} onPress={handleLike} accessibilityLabel={t('common.like')}>
          <Icon name={liked ? 'heart' : 'heart-outline'} size={20} color={liked ? Colors.error : Colors.textMuted} />
          <Text style={[styles.actionText, liked && styles.liked]}>{likes}</Text>
        </PressableScale>
        <PressableScale style={styles.action} onPress={onPress} accessibilityLabel={t('common.comment')}>
          <Icon name="comment-outline" size={20} color={Colors.textMuted} />
          <Text style={styles.actionText}>{post.comments.length}</Text>
        </PressableScale>
        <PressableScale style={styles.action} onPress={() => shareText(`${post.author.name}: ${post.content.slice(0, 200)} — BHUMATA 🌿`)} accessibilityLabel={t('common.share')}>
          <Icon name="share-variant-outline" size={20} color={Colors.textMuted} />
        </PressableScale>
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 16, ...Shadow.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: FontSize.md },
  authorInfo: { flex: 1 },
  authorName: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  date: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 1 },
  catPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full, maxWidth: 130 },
  catPillText: { fontSize: 11, fontWeight: '800' },
  content: { fontSize: FontSize.md, color: Colors.textMain, lineHeight: 23, marginTop: 12 },
  postImage: { width: '100%', height: 200, borderRadius: Radius.md, marginTop: 12 },
  actions: { flexDirection: 'row', gap: 22, marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { fontSize: FontSize.sm, color: Colors.textMuted, fontWeight: '700' },
  liked: { color: Colors.error },
});
