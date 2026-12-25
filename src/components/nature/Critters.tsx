import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

/**
 * Static meadow decorations. These used to loop forever (walking, flapping, drifting),
 * which kept the GPU busy and drained battery — the scene now stays still.
 * Most emoji animals face left; `faceRight` mirrors them.
 */
export const Animal: React.FC<{ emoji: string; size: number; bottom: number; left: number; faceRight?: boolean }> = ({
  emoji, size, bottom, left, faceRight,
}) => (
  <View pointerEvents="none" style={[styles.abs, { bottom, left }, faceRight && styles.flip]}>
    <Text style={{ fontSize: size }}>{emoji}</Text>
    <View style={[styles.shadow, { width: size * 0.7, marginLeft: size * 0.15 }]} />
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
