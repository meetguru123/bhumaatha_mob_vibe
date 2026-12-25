import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ImageStyle, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Colors } from '../../constants/theme';
import { useReduceMotion } from '../../hooks/useReduceMotion';

interface Props {
  uri?: string;
  style?: StyleProp<ViewStyle>;
  /** ms for one zoom pass */
  duration?: number;
  /** restart the zoom whenever this changes (e.g. the active slide index) */
  playKey?: string | number;
  active?: boolean;
}

/** A slowly zooming and drifting photo — the "autoplay" feel of stories and reels, without video. */
export const KenBurnsImage: React.FC<Props> = ({ uri, style, duration = 7000, playKey, active = true }) => {
  const reduce = useReduceMotion();
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    t.setValue(0);
    if (reduce || !active) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [t, duration, playKey, reduce, active]);

  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [1.02, 1.16] });
  const translateX = t.interpolate({ inputRange: [0, 1], outputRange: [0, -14] });

  return (
    <View style={[styles.wrap, style]}>
      <Text style={styles.leaf}>🌿</Text>
      {uri ? (
        <Animated.Image
          source={{ uri }}
          resizeMode="cover"
          style={[StyleSheet.absoluteFill as StyleProp<ImageStyle>, { transform: [{ scale }, { translateX }] }]}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  leaf: { fontSize: 28, opacity: 0.35 },
});
