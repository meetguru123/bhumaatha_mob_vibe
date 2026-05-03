import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, Radius, FontSize, Spacing, Shadow } from '../../constants/theme';
import { Post } from '../../types';
import { Badge } from '../common/Badge';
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
        {post.author.avatar ? (
          <Image source={{ uri: post.author.avatar }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>{post.author.name[0]}</Text>
          </View>
        )}
        <View style={styles.authorInfo}>
          <Text style={styles.authorName}>{post.author.name}</Text>
          <Text style={styles.date}>{new Date(post.createdAt).toLocaleDateString()}</Text>
        </View>
        {category && <Badge label={t(category.labelKey)} color={`${category.color}22`} textColor={category.color} size="sm" />}
      </View>

      <Text style={styles.content} numberOfLines={4}>{post.content}</Text>

      {post.image && (
        <Image source={{ uri: post.image }} style={styles.postImage} resizeMode="cover" />
      )}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.action} onPress={handleLike}>
          <Icon name={liked ? 'heart' : 'heart-outline'} size={20} color={liked ? Colors.error : Colors.textMuted} />
          <Text style={styles.actionText}>{likes}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.action} onPress={onPress}>
          <Icon name="comment-outline" size={20} color={Colors.textMuted} />
          <Text style={styles.actionText}>{post.comments.length}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.action}>
          <Icon name="share-outline" size={20} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md, ...Shadow.sm },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  avatar: { width: 40, height: 40, borderRadius: 20, marginRight: Spacing.sm },
  avatarPlaceholder: { backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  authorInfo: { flex: 1 },
  authorName: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMain },
  date: { fontSize: FontSize.xs, color: Colors.textMuted },
  content: { fontSize: FontSize.sm, color: Colors.textMain, lineHeight: 20, marginBottom: Spacing.sm },
  postImage: { width: '100%', height: 180, borderRadius: Radius.sm, marginBottom: Spacing.sm },
  actions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: Spacing.sm, gap: Spacing.lg },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontSize: FontSize.sm, color: Colors.textMuted },
});
