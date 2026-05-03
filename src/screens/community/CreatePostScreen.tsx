import React, { useState } from 'react';
import {
  View, Text, TextInput, ScrollView, StyleSheet, TouchableOpacity, StatusBar, KeyboardAvoidingView, Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { CommunityTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius } from '../../constants/theme';
import { Button } from '../../components/common/Button';
import { CATEGORIES } from '../../constants/categories';
import { CategoryKey } from '../../types';

type Props = NativeStackScreenProps<CommunityTabParams, 'CreatePost'>;

export const CreatePostScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [content, setContent] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey | ''>('');
  const [loading, setLoading] = useState(false);

  const handlePost = async () => {
    if (!content.trim()) return;
    setLoading(true);
    await new Promise<void>(r => { setTimeout(r, 600); });
    setLoading(false);
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.cancel}>{t('common.cancel')}</Text>
        </TouchableOpacity>
        <Text style={styles.heading}>New Post</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TextInput
          style={styles.textArea}
          placeholder={t('community.writePost')}
          placeholderTextColor={Colors.textMuted}
          value={content}
          onChangeText={setContent}
          multiline
          autoFocus
        />

        <TouchableOpacity style={styles.photoBtn}>
          <Icon name="image-plus" size={22} color={Colors.primary} />
          <Text style={styles.photoBtnText}>{t('community.addImage')}</Text>
        </TouchableOpacity>

        <Text style={styles.sectionLabel}>{t('community.selectCategory')}</Text>
        <View style={styles.categoryGrid}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat.key}
              style={[styles.catBtn, selectedCategory === cat.key && { backgroundColor: cat.color, borderColor: cat.color }]}
              onPress={() => setSelectedCategory(cat.key as CategoryKey)}>
              <Text style={[styles.catText, selectedCategory === cat.key && styles.catTextActive]}>
                {t(cat.labelKey)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button
          title="Post"
          onPress={handlePost}
          loading={loading}
          fullWidth
          disabled={!content.trim()}
          style={{ marginTop: Spacing.lg }}
          size="lg"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.md, paddingTop: 52, borderBottomWidth: 1, borderBottomColor: Colors.border },
  cancel: { fontSize: FontSize.md, color: Colors.primary },
  heading: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain },
  container: { padding: Spacing.lg },
  textArea: { minHeight: 160, fontSize: FontSize.lg, color: Colors.textMain, textAlignVertical: 'top', lineHeight: 26, marginBottom: Spacing.lg },
  photoBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: Spacing.md, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, marginBottom: Spacing.lg },
  photoBtnText: { fontSize: FontSize.md, color: Colors.primary },
  sectionLabel: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain, marginBottom: Spacing.sm },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  catBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.full, borderWidth: 1.5, borderColor: Colors.border },
  catText: { fontSize: FontSize.xs, color: Colors.textMuted, fontWeight: '500' },
  catTextActive: { color: '#fff', fontWeight: '700' },
});
