import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Glyph, GlyphName } from '../art/Glyph';

/**
 * Static meadow decorations. These used to loop forever (walking, flapping, drifting),
 * which kept the GPU busy and drained battery — the scene now stays still.
 * The animals are BHUMAATHA glyphs and face left; `faceRight` mirrors them.
 */
export const Animal: React.FC<{ glyph: GlyphName; size: number; bottom: number; left: number; faceRight?: boolean }> = ({
  glyph, size, bottom, left, faceRight,
}) => (
  <View pointerEvents="none" style={[styles.abs, { bottom, left }, faceRight && styles.flip]}>
    <Glyph name={glyph} size={Math.round(size * 1.3)} />
    <View style={[styles.shadow, { width: size * 0.9, marginLeft: size * 0.2 }]} />
  </View>
);

export const Cloud: React.FC<{ top: number; left: number; scale?: number }> = ({ top, left, scale = 1 }) => (
  <View pointerEvents="none" style={[styles.abs, { top, left, transform: [{ scale }] }]}>
    <View style={styles.cloud}>
      <View style={[styles.puff, styles.puffBig]} />
      <View style={[styles.puff, styles.puffSmall]} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  shadow: { height: 4, borderRadius: 4, backgroundColor: 'rgba(11,61,46,0.18)', marginTop: -6 },
  cloud: { width: 100, height: 30, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.92)' },
  puff: { position: 'absolute', borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.92)' },
  puffBig: { width: 54, height: 54, left: 18, top: -22 },
  puffSmall: { width: 40, height: 40, left: 52, top: -12 },
});
