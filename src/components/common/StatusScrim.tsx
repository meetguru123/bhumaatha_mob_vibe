import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/theme';

interface Props {
  scrollY: Animated.Value;
  /** scroll distance at which the scrim is fully opaque */
  until?: number;
}

/** Fades in behind the status bar as content scrolls under it, keeping the clock readable. */
export const StatusScrim: React.FC<Props> = ({ scrollY, until = 220 }) => {
  const insets = useSafeAreaInsets();
  const opacity = scrollY.interpolate({ inputRange: [until * 0.6, until], outputRange: [0, 1], extrapolate: 'clamp' });
  return <Animated.View pointerEvents="none" style={[styles.scrim, { height: insets.top, opacity }]} />;
};

const styles = StyleSheet.create({
  scrim: {
    position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: 'rgba(243,248,240,0.96)',
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border,
  },
});
