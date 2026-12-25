import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { CommunityTabParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { addComment, fetchPostById } from '../../services/api/community';
import { useAuthStore } from '../../store/useAuthStore';
import { PostCard } from '../../components/community/PostCard';
import { TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { DetailSkeleton, NotFound } from '../discover/FarmProfileScreen';

type Props = NativeStackScreenProps<CommunityTabParams, 'PostDetail'>;

export const PostDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { postId } = route.params;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const userId = useAuthStore(s => s.user?.id)!;
  const [comment, setComment] = useState('');
  const { data: post, isLoading } = useQuery({ queryKey: ['post', postId, userId], queryFn: () => fetchPostById(postId, userId) });

  const send = useMutation({
    mutationFn: () => addComment(postId, userId, comment),
    onSuccess: () => {
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['post', postId] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  if (isLoading) return <DetailSkeleton />;
  if (!post) return <NotFound label={t('community.title')} onBack={() => navigation.goBack()} />;

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={t('community.title')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <PostCard post={post} onPress={() => {}} expanded />
        <Text style={styles.commentsTitle}>{t('community.comments')} ({post.comments.length})</Text>
        {post.comments.map(c => (
          <View key={c.id} style={styles.comment}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{c.author.name[0]}</Text></View>
            <View style={styles.bubble}>
              <Text style={styles.author}>{c.author.name}</Text>
              <Text style={styles.text}>{c.text}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={[styles.inputBar, { paddingBottom: insets.bottom + 10 }]}>
        <TextInput
          style={styles.input}
          placeholder={t('community.writeComment')}
          placeholderTextColor={Colors.textMuted}
          value={comment}
          onChangeText={setComment}
          maxLength={1000}
        />
        <PressableScale style={[styles.send, !comment.trim() && styles.sendOff]} onPress={() => send.mutate()} disabled={!comment.trim() || send.isPending} accessibilityLabel={t('common.send')}>
          {send.isPending ? <ActivityIndicator size="small" color="#fff" /> : <Icon name="send" size={20} color="#fff" />}
        </PressableScale>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 24 },
  commentsTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 22, marginBottom: 10 },
  comment: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800' },
  bubble: { flex: 1, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surface },
  author: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain },
  text: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 2, lineHeight: 21 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: Spacing.lg, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background },
  input: { flex: 1, height: 48, borderRadius: Radius.full, paddingHorizontal: 18, backgroundColor: Colors.surface, fontSize: FontSize.md, color: Colors.textMain, borderWidth: 1, borderColor: Colors.border },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primaryDark, alignItems: 'center', justifyContent: 'center' },
  sendOff: { opacity: 0.4 },
});
