import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';
import { useReduceMotion } from '../../hooks/useReduceMotion';

/** Only the first screenful animates; items further down appear instantly so fast scrolling stays smooth. */
const MAX_ANIMATED = 10;

/**
 * Fades and lifts a list item into place the first time it appears, one after another.
 * Runs on the native thread and switches off in Lite mode or when the phone asks for less motion.
 */
export const FadeIn: React.FC<{ index?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }> = ({ index = 0, style, children }) => {
  const reduce = useReduceMotion();
  const skip = reduce || index >= MAX_ANIMATED;
  const v = useRef(new Animated.Value(skip ? 1 : 0)).current;

  useEffect(() => {
    if (skip) return;
    Animated.timing(v, { toValue: 1, duration: 320, delay: index * 45, useNativeDriver: true }).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (skip) return <Animated.View style={style}>{children}</Animated.View>;
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY }] }]}>{children}</Animated.View>;
};
