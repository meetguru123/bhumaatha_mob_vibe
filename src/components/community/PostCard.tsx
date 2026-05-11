import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, Radius, FontSize, Spacing, Shadow } from '../../constants/theme';
import { Post } from '../../types';
import { getCategoryByKey } from '../../constants/categories';
import { useTranslation } from 'react-i18next';

interface Props {
  post: Post;
  onPress: () => void;
}

export const PostCard: React.FC<Props> = ({ post, onPress }) => {
  const [liked, setLiked] = useState(post.liked ?? false);
  const [likes, setLikes] = useState(post.likes);
  const { t } = useTranslation();
  const category = getCategoryByKey(post.category);

  const handleLike = () => {
    setLiked(l => !l);
    setLikes(c => liked ? c - 1 : c + 1);
  };

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
      <View style={styles.header}>
        <View style={[styles.avatar, styles.avatarPlaceholder]}>
          <Text style={styles.avatarText}>{post.author.name[0]}</Text>
        </View>
        <View style={styles.authorInfo}>
          <Text style={styles.authorName}>{post.author.name}</Text>
          <Text style={styles.date}>{new Date(post.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
        </View>
        {category && (
          <View style={[styles.catPill, { backgroundColor: `${category.color}18` }]}>
            <Text style={[styles.catPillText, { color: category.color }]}>{t(category.labelKey).split(' ')[0]}</Text>
          </View>
        )}
      </View>

      <Text style={styles.content} numberOfLines={3}>{post.content}</Text>

      {post.image && (
        <Image source={{ uri: post.image }} style={styles.postImage} resizeMode="cover" />
      )}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.action} onPress={handleLike}>
          <Icon name={liked ? 'heart' : 'heart-outline'} size={18} color={liked ? Colors.error : Colors.textMuted} />
          <Text style={[styles.actionText, liked && { color: Colors.error }]}>{likes}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.action} onPress={onPress}>
          <Icon name="comment-outline" size={18} color={Colors.textMuted} />
          <Text style={styles.actionText}>{post.comments.length}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.action}>
          <Icon name="export-variant" size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, ...Shadow.sm },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 10 },
  avatar: { width: 38, height: 38, borderRadius: 19 },
  avatarPlaceholder: { backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: FontSize.md },
  authorInfo: { flex: 1 },
  authorName: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMain },
  date: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 1 },
  catPill: { borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  catPillText: { fontSize: FontSize.xs, fontWeight: '700' },
  content: { fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 21, marginBottom: 10 },
  postImage: { width: '100%', height: 180, borderRadius: Radius.sm, marginBottom: 10 },
  actions: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border, paddingTop: 10, gap: Spacing.lg },
  action: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionText: { fontSize: FontSize.sm, color: Colors.textMuted, fontWeight: '500' },
});
