import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, Radius } from '../../constants/theme';
import { pickAndUploadPhotos } from '../../lib/upload';
import { SmartImage } from './SmartImage';
import { PressableScale } from './PressableScale';

/** A row of photo thumbnails with an "add" tile. Uploads straight away. */
export const PhotoPicker: React.FC<{ photos: string[]; onChange: (p: string[]) => void; folder: string; max?: number }> = ({ photos, onChange, folder, max = 4 }) => {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const add = async () => {
    setBusy(true);
    try {
      const urls = await pickAndUploadPhotos(folder, max - photos.length);
      if (urls.length) onChange([...photos, ...urls].slice(0, max));
    } catch {
      Alert.alert(t('common.error'), t('eg.cm.uploadFail'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} keyboardShouldPersistTaps="handled">
      {photos.map(p => (
        <View key={p}>
          <SmartImage uri={p} style={styles.thumb} />
          <PressableScale style={styles.remove} onPress={() => onChange(photos.filter(x => x !== p))} accessibilityLabel={t('eg.cm.delete')}>
            <Icon name="close" size={14} color="#fff" />
          </PressableScale>
        </View>
      ))}
      {photos.length < max && (
        <PressableScale style={styles.add} onPress={add} disabled={busy} accessibilityLabel={t('eg.cm.addPhotos')}>
          {busy ? <ActivityIndicator color={Colors.primary} /> : <Icon name="image-plus" size={26} color={Colors.primary} />}
          <Text style={styles.addText}>{photos.length ? t('eg.cm.photosLeft', { n: photos.length }) : t('eg.cm.addPhotos')}</Text>
        </PressableScale>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: { gap: 10, paddingVertical: 4 },
  thumb: { width: 92, height: 92, borderRadius: Radius.md },
  remove: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  add: { width: 92, height: 92, borderRadius: Radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.primary, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: `${Colors.primary}08` },
  addText: { fontSize: 11, fontWeight: '700', color: Colors.primary, textAlign: 'center', paddingHorizontal: 4 },
});
