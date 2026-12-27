import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius } from '../../constants/theme';
import { PressableScale } from '../common/PressableScale';
import { SmartImage } from '../common/SmartImage';
import { toast } from '../shop/Toast';
import { pickAndUploadPhotos } from '../../lib/upload';

/** Row of uploaded photos with an "add" tile. `size` is the tile edge; `wide` makes 16:9 tiles (for a poster). */
export const PhotoStrip: React.FC<{
  photos: string[];
  onChange: (p: string[]) => void;
  max: number;
  addLabel: string;
  removeLabel: string;
  firstLabel?: string;
  wide?: boolean;
  size?: number;
}> = ({ photos, onChange, max, addLabel, removeLabel, firstLabel, wide, size = 96 }) => {
  const [busy, setBusy] = useState(false);
  const tile = { width: wide ? size * 1.78 : size, height: size };
  const add = async () => {
    setBusy(true);
    try {
      const urls = await pickAndUploadPhotos('stays', max - photos.length);
      onChange([...photos, ...urls].slice(0, max));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {photos.map((p, i) => (
        <View key={p} style={[styles.photo, tile]}>
          <SmartImage uri={p} style={StyleSheet.absoluteFill} />
          {i === 0 && !!firstLabel && <Text style={styles.tag}>{firstLabel}</Text>}
          <PressableScale style={styles.remove} onPress={() => onChange(photos.filter(x => x !== p))} accessibilityLabel={removeLabel}>
            <Icon name="close" size={14} color="#fff" />
          </PressableScale>
        </View>
      ))}
      {photos.length < max && (
        <PressableScale style={[styles.photo, styles.add, tile]} onPress={add} disabled={busy} accessibilityLabel={addLabel}>
          {busy ? <ActivityIndicator color={Colors.primary} /> : (
            <>
              <Icon name="camera-plus-outline" size={24} color={Colors.primary} />
              <Text style={styles.addText}>{addLabel}</Text>
            </>
          )}
        </PressableScale>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: { gap: 10, paddingBottom: 14 },
  photo: { borderRadius: Radius.md, overflow: 'hidden', backgroundColor: Colors.primaryLight },
  add: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.primary, paddingHorizontal: 6 },
  addText: { fontSize: FontSize.xs, fontWeight: '800', color: Colors.primary, marginTop: 4, textAlign: 'center' },
  tag: { position: 'absolute', left: 6, bottom: 6, backgroundColor: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: 10, fontWeight: '800', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  remove: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
});
