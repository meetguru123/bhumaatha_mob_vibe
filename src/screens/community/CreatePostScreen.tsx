import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, StatusBar, StyleSheet, Text, TextInput } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CommunityTabParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { Button } from '../../components/common/Button';
import { ChoiceChips, TopBar } from '../../components/common/ui';
import { CATEGORIES } from '../../constants/categories';
import { CategoryKey } from '../../types';
import { createPost } from '../../services/api/community';
import { PhotoPicker } from '../../components/common/PhotoPicker';
import { useAuthStore } from '../../store/useAuthStore';

type Props = NativeStackScreenProps<CommunityTabParams, 'CreatePost'>;

export const CreatePostScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const userId = useAuthStore(s => s.user?.id)!;
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<CategoryKey | ''>('');
  const [photos, setPhotos] = useState<string[]>([]);

  const mutation = useMutation({
    mutationFn: () => createPost(userId, content, category, photos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['badgeStats'] }); // may unlock a badge
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      navigation.goBack();
    },
    onError: (e: Error) => {
      if (e.message === 'MUTED') {
        queryClient.invalidateQueries({ queryKey: ['muteUntil'] });
        Alert.alert(t('eg.rv.muted'), t('eg.cm.mutedSub'), [{ text: t('common.ok'), onPress: () => navigation.goBack() }]);
      } else Alert.alert(t('common.error'), e.message);
    },
  });

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={t('community.newPost')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextInput
          style={styles.textArea}
          placeholder={t('community.write')}
          placeholderTextColor={Colors.textMuted}
          value={content}
          onChangeText={setContent}
          multiline
          maxLength={2000}
          textAlignVertical="top"
          autoFocus
        />
        <Text style={styles.label}>{t('eg.cm.addPhotos')}</Text>
        <PhotoPicker photos={photos} onChange={setPhotos} folder="community" max={4} />
        <Text style={styles.label}>{t('community.topic')}</Text>
        <ChoiceChips<CategoryKey>
          options={CATEGORIES.map(c => ({ key: c.key, label: t(c.labelKey), icon: c.icon }))}
          value={category as CategoryKey}
          onChange={k => setCategory(prev => (prev === k ? '' : k))}
        />
        <Button title={t('community.post')} onPress={() => mutation.mutate()} loading={mutation.isPending} disabled={!content.trim()} fullWidth size="lg" style={styles.btn} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 48 },
  textArea: { minHeight: 160, fontSize: FontSize.lg, color: Colors.textMain, lineHeight: 26, padding: 16, borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  label: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain, marginTop: 22, marginBottom: 10 },
  btn: { marginTop: 26 },
});
