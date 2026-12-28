import React, { useState } from 'react';
import { Alert, View, Text, StyleSheet } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { SmartImage } from '../common/SmartImage';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Colors, Radius, FontSize, Shadow } from '../../constants/theme';
import { Post } from '../../types';
import { getCategoryByKey } from '../../constants/categories';
import { deletePost, setLike } from '../../services/api/community';
import { useAuthStore } from '../../store/useAuthStore';
import { shareText } from '../../lib/contact';
import { PressableScale } from '../common/PressableScale';
import { Glyph } from '../art/Glyph';

interface Props {
  post: Post;
  onPress: () => void;
  expanded?: boolean;
  /** opens the report sheet for this post */
  onReport?: () => void;
  onDeleted?: () => void;
}

/** Member avatar: their photo, or their initial. */
export const Avatar: React.FC<{ name: string; uri?: string; size?: number; team?: boolean }> = ({ name, uri, size = 40, team }) =>
  team ? (
    <View style={[styles.avatar, styles.teamAvatar, { width: size, height: size, borderRadius: size / 2 }]}><Icon name="leaf" size={size * 0.5} color="#fff" /></View>
  ) : uri ? (
    <SmartImage uri={uri} style={{ width: size, height: size, borderRadius: size / 2 }} />
  ) : (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}><Text style={styles.avatarText}>{(name[0] ?? '?').toUpperCase()}</Text></View>
  );

const Photos: React.FC<{ photos: string[]; expanded?: boolean }> = ({ photos, expanded }) => {
  if (!photos.length) return null;
  if (photos.length === 1) return <SmartImage uri={photos[0]} style={[styles.postImage, expanded && styles.postImageTall]} />;
  const shown = photos.slice(0, 4);
  return (
    <View style={styles.grid}>
      {shown.map((p, i) => (
        <View key={p} style={[styles.cell, shown.length === 3 && i === 0 && styles.cellWide]}>
          <SmartImage uri={p} style={styles.cellImg} />
          {i === 3 && photos.length > 4 && <View style={styles.moreShade}><Text style={styles.moreText}>+{photos.length - 4}</Text></View>}
        </View>
      ))}
    </View>
  );
};

export const PostCard: React.FC<Props> = ({ post, onPress, expanded, onReport, onDeleted }) => {
  const { t } = useTranslation();
  const userId = useAuthStore(s => s.user?.id);
  const [liked, setLiked] = useState(post.liked ?? false);
  const [likes, setLikes] = useState(post.likes);
  const category = getCategoryByKey(post.category);
  const queryClient = useQueryClient();
  const mine = !!userId && post.author.id === userId;

  const more = () => {
    if (mine) {
      Alert.alert(t('eg.cm.deletePost'), t('eg.cm.deleteBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('eg.cm.delete'),
          style: 'destructive',
          onPress: () =>
            deletePost(post.id)
              .then(() => {
                queryClient.invalidateQueries({ queryKey: ['posts'] });
                onDeleted?.();
              })
              .catch(e => Alert.alert(t('common.error'), e.message)),
        },
      ]);
    } else onReport?.();
  };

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
        <Avatar name={post.author.name} uri={post.author.avatar} team={post.announcement} />
        <View style={styles.authorInfo}>
          <View style={styles.nameRow}>
            <Text style={styles.authorName} numberOfLines={1}>{post.announcement ? t('eg.cm.team') : post.author.name}</Text>
            {post.announcement && <Icon name="check-decagram" size={15} color={Colors.primary} />}
          </View>
          <View style={styles.dateRow}>
          {post.pinned && <Glyph name="pushpin" size={14} />}
          <Text style={styles.date}>
            {post.pinned ? `${t('eg.cm.pinned')} · ` : ''}
            {new Date(post.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
          </Text>
          </View>
        </View>
        {category && !post.announcement && (
          <View style={[styles.catPill, { backgroundColor: `${category.color}18` }]}>
            <Text style={[styles.catPillText, { color: category.color }]}>{t(category.labelKey)}</Text>
          </View>
        )}
        {(mine || onReport) && (
          <PressableScale style={styles.moreBtn} onPress={more} accessibilityLabel={mine ? t('eg.cm.delete') : t('eg.cm.report')} hitSlop={10}>
            <Icon name="dots-vertical" size={20} color={Colors.textMuted} />
          </PressableScale>
        )}
      </View>

      {post.hidden && (
        <View style={styles.hiddenNote}>
          <Icon name="eye-off-outline" size={16} color={Colors.warning} />
          <Text style={styles.hiddenText}>{t('eg.cm.hiddenNote', { reason: post.hiddenReason ?? '' })}</Text>
        </View>
      )}

      <Text style={styles.content} numberOfLines={expanded ? undefined : 4}>{post.content}</Text>
      <Photos photos={post.photos ?? (post.image ? [post.image] : [])} expanded={expanded} />

      <View style={styles.actions}>
        <PressableScale style={styles.action} onPress={handleLike} accessibilityLabel={t('common.like')}>
          <Icon name={liked ? 'heart' : 'heart-outline'} size={20} color={liked ? Colors.error : Colors.textMuted} />
          <Text style={[styles.actionText, liked && styles.liked]}>{likes}</Text>
        </PressableScale>
        <PressableScale style={styles.action} onPress={onPress} accessibilityLabel={t('common.comment')}>
          <Icon name="comment-outline" size={20} color={Colors.textMuted} />
          <Text style={styles.actionText}>{post.comments.length}</Text>
        </PressableScale>
        <PressableScale style={styles.action} onPress={() => shareText(`${post.author.name}: ${post.content.slice(0, 200)} — BHUMAATHA`)} accessibilityLabel={t('common.share')}>
          <Icon name="share-variant-outline" size={20} color={Colors.textMuted} />
        </PressableScale>
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 16, ...Shadow.sm },
  teamAvatar: { backgroundColor: Colors.primaryDark },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  moreBtn: { padding: 4, marginRight: -6 },
  hiddenNote: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 12, padding: 10, borderRadius: Radius.md, backgroundColor: `${Colors.warning}14` },
  hiddenText: { flex: 1, fontSize: FontSize.sm, color: Colors.textMain, lineHeight: 19 },
  postImageTall: { height: 280 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 12, borderRadius: Radius.md, overflow: 'hidden' },
  cell: { width: '49.3%', height: 130 },
  cellWide: { width: '100%' },
  cellImg: { width: '100%', height: '100%' },
  moreShade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  moreText: { color: '#fff', fontSize: FontSize.xl, fontWeight: '900' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: FontSize.md },
  authorInfo: { flex: 1 },
  authorName: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain, flexShrink: 1 },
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
