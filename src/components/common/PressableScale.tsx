import React, { useRef } from 'react';
import { Animated, Pressable, PressableProps, StyleProp, StyleSheet, ViewStyle } from 'react-native';

interface Props extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** how far it shrinks on press */
  to?: number;
  children?: React.ReactNode;
}

// Layout props belong on the outer touch target so flex/margins/positioning behave as expected.
const OUTER_KEYS = [
  'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'position', 'top', 'left', 'right', 'bottom', 'zIndex',
  'width', 'minWidth', 'maxWidth',
  'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical',
] as const;

/** Pressable that springs down slightly when touched — the tactile feel modern apps have. */
export const PressableScale: React.FC<Props> = ({ style, to = 0.96, children, onPressIn, onPressOut, ...rest }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const spring = (v: number) =>
    Animated.spring(scale, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 6 }).start();

  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  Object.keys(flat).forEach(k => {
    ((OUTER_KEYS as readonly string[]).includes(k) ? outer : inner)[k] = flat[k];
  });
  if (outer.flex != null) inner.flexGrow = 1;

  return (
    <Pressable
      {...rest}
      style={outer as ViewStyle}
      onPressIn={e => { spring(to); onPressIn?.(e); }}
      onPressOut={e => { spring(1); onPressOut?.(e); }}>
      <Animated.View style={[inner as ViewStyle, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};
