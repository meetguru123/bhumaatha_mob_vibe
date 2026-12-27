import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { CommunityTabParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { addComment, deleteComment, fetchMuteUntil, fetchPostById } from '../../services/api/community';
import { ReportSheet } from '../../components/community/ReportSheet';
import { useAuthStore } from '../../store/useAuthStore';
import { Avatar, PostCard } from '../../components/community/PostCard';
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
  const { data: mutedUntil } = useQuery({ queryKey: ['muteUntil', userId], queryFn: () => fetchMuteUntil(userId), enabled: !!userId });
  const [reporting, setReporting] = useState<{ postId?: string; commentId?: string } | null>(null);

  const commentMenu = (c: { id: string; author: { id: string } }) => {
    if (c.author.id === userId) {
      Alert.alert(t('eg.cm.deleteComment'), t('eg.cm.deleteBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('eg.cm.delete'),
          style: 'destructive',
          onPress: () =>
            deleteComment(c.id)
              .then(() => queryClient.invalidateQueries({ queryKey: ['post', postId] }))
              .catch(e => Alert.alert(t('common.error'), e.message)),
        },
      ]);
    } else setReporting({ commentId: c.id });
  };

  const send = useMutation({
    mutationFn: () => addComment(postId, userId, comment),
    onSuccess: () => {
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['post', postId] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
    onError: (e: Error) => {
      if (e.message === 'MUTED') queryClient.invalidateQueries({ queryKey: ['muteUntil'] });
      Alert.alert(t('common.error'), e.message === 'MUTED' ? t('eg.cm.mutedSub') : e.message);
    },
  });

  if (isLoading) return <DetailSkeleton />;
  if (!post) return <NotFound label={t('community.title')} onBack={() => navigation.goBack()} />;

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={t('community.title')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <PostCard post={post} onPress={() => {}} expanded onReport={() => setReporting({ postId })} onDeleted={() => navigation.goBack()} />
        <Text style={styles.commentsTitle}>{t('community.comments')} ({post.comments.length})</Text>
        {post.comments.map(c => (
          <View key={c.id} style={styles.comment}>
            <Avatar name={c.author.name} uri={c.author.avatar} size={34} />
            <View style={styles.bubble}>
              <View style={styles.bubbleTop}>
                <Text style={styles.author}>{c.author.id === userId ? t('eg.rv.you') : c.author.name}</Text>
                <PressableScale onPress={() => commentMenu(c)} hitSlop={10} accessibilityLabel={c.author.id === userId ? t('eg.cm.delete') : t('eg.cm.report')}>
                  <Icon name="dots-horizontal" size={18} color={Colors.textMuted} />
                </PressableScale>
              </View>
              <Text style={styles.text}>{c.text}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      {mutedUntil ? (
        <View style={[styles.inputBar, styles.mutedBar, { paddingBottom: insets.bottom + 12 }]}>
          <Icon name="volume-off" size={18} color={Colors.warning} />
          <Text style={styles.mutedText}>{t('eg.cm.muted', { date: new Date(mutedUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) })}</Text>
        </View>
      ) : (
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
      )}
      <ReportSheet target={reporting} onClose={() => setReporting(null)} />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 24 },
  commentsTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 22, marginBottom: 10 },
  comment: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  bubbleTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mutedBar: { gap: 8 },
  mutedText: { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary },
  bubble: { flex: 1, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surface },
  author: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain },
  text: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 2, lineHeight: 21 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: Spacing.lg, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background },
  input: { flex: 1, height: 48, borderRadius: Radius.full, paddingHorizontal: 18, backgroundColor: Colors.surface, fontSize: FontSize.md, color: Colors.textMain, borderWidth: 1, borderColor: Colors.border },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primaryDark, alignItems: 'center', justifyContent: 'center' },
  sendOff: { opacity: 0.4 },
});
