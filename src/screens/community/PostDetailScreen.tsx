import React, { useState } from 'react';
import {
  View, Text, ScrollView, Image, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, StatusBar,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { CommunityTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius } from '../../constants/theme';
import { fetchPostById } from '../../services/api/community';
import { getCategoryByKey } from '../../constants/categories';
import { Badge } from '../../components/common/Badge';

type Props = NativeStackScreenProps<CommunityTabParams, 'PostDetail'>;

export const PostDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { postId } = route.params;
  const { t } = useTranslation();
  const [comment, setComment] = useState('');
  const { data: post, isLoading } = useQuery({ queryKey: ['post', postId], queryFn: () => fetchPostById(postId) });

  if (isLoading || !post) return <View style={styles.flex} />;
  const category = getCategoryByKey(post.category);

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.heading}>Post</Text>
        <View style={{ width: 30 }} />
      </View>

      <ScrollView style={styles.flex} showsVerticalScrollIndicator={false}>
        <View style={styles.body}>
          <View style={styles.authorRow}>
            {post.author.avatar ? (
              <Image source={{ uri: post.author.avatar }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Text style={{ color: '#fff' }}>{post.author.name[0]}</Text>
              </View>
            )}
            <View style={styles.authorInfo}>
              <Text style={styles.authorName}>{post.author.name}</Text>
              <Text style={styles.date}>{new Date(post.createdAt).toLocaleDateString()}</Text>
            </View>
            {category && <Badge label={t(category.labelKey)} color={`${category.color}22`} textColor={category.color} size="sm" />}
          </View>

          <Text style={styles.content}>{post.content}</Text>
          {post.image && <Image source={{ uri: post.image }} style={styles.postImage} resizeMode="cover" />}

          <View style={styles.stats}>
            <Icon name="heart-outline" size={18} color={Colors.textMuted} />
            <Text style={styles.statText}>{post.likes}</Text>
            <Icon name="comment-outline" size={18} color={Colors.textMuted} style={{ marginLeft: 16 }} />
            <Text style={styles.statText}>{post.comments.length}</Text>
          </View>
        </View>

        <View style={styles.commentsSection}>
          <Text style={styles.commentsTitle}>Comments ({post.comments.length})</Text>
          {post.comments.map(c => (
            <View key={c.id} style={styles.commentItem}>
              {c.author.avatar ? (
                <Image source={{ uri: c.author.avatar }} style={styles.commentAvatar} />
              ) : (
                <View style={[styles.commentAvatar, { backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' }]}>
                  <Text style={{ color: '#fff', fontSize: 11 }}>{c.author.name[0]}</Text>
                </View>
              )}
              <View style={styles.commentBody}>
                <Text style={styles.commentAuthor}>{c.author.name}</Text>
                <Text style={styles.commentText}>{c.text}</Text>
              </View>
            </View>
          ))}
          <View style={{ height: Spacing.xl }} />
        </View>
      </ScrollView>

      <View style={styles.commentInput}>
        <TextInput
          style={styles.commentBox}
          placeholder="Write a comment..."
          placeholderTextColor={Colors.textMuted}
          value={comment}
          onChangeText={setComment}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={() => setComment('')}>
          <Icon name="send" size={20} color={comment ? Colors.primary : Colors.textMuted} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.md, paddingTop: 52, borderBottomWidth: 1, borderBottomColor: Colors.border },
  backText: { fontSize: FontSize.xl, color: Colors.primary },
  heading: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain },
  body: { padding: Spacing.lg },
  authorRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md },
  avatar: { width: 44, height: 44, borderRadius: 22, marginRight: Spacing.sm },
  avatarPlaceholder: { backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  authorInfo: { flex: 1 },
  authorName: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  date: { fontSize: FontSize.xs, color: Colors.textMuted },
  content: { fontSize: FontSize.md, color: Colors.textMain, lineHeight: 24, marginBottom: Spacing.md },
  postImage: { width: '100%', height: 220, borderRadius: Radius.md, marginBottom: Spacing.md },
  stats: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: Spacing.sm },
  statText: { fontSize: FontSize.sm, color: Colors.textMuted, marginLeft: 4 },
  commentsSection: { padding: Spacing.lg },
  commentsTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain, marginBottom: Spacing.md },
  commentItem: { flexDirection: 'row', marginBottom: Spacing.md },
  commentAvatar: { width: 32, height: 32, borderRadius: 16, marginRight: Spacing.sm },
  commentBody: { flex: 1, backgroundColor: Colors.surface, padding: Spacing.sm, borderRadius: Radius.md },
  commentAuthor: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.textMain, marginBottom: 2 },
  commentText: { fontSize: FontSize.sm, color: Colors.textMain, lineHeight: 20 },
  commentInput: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surface },
  commentBox: { flex: 1, backgroundColor: Colors.background, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 8, fontSize: FontSize.sm, color: Colors.textMain, marginRight: 8 },
  sendBtn: { padding: 8 },
});
