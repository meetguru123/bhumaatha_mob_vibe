import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { Colors, Radius, Spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useReduceMotion } from '../../hooks/useReduceMotion';

interface Props {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: object;
}

export const SkeletonBox: React.FC<Props> = ({
  width = '100%',
  height = 16,
  borderRadius = Radius.sm,
  style,
}) => {
  const anim = useRef(new Animated.Value(0)).current;
  const { isDarkMode } = useTheme();

  const reduce = useReduceMotion();

  // Gentle pulse only while the placeholder is on screen; stopped on unmount and in Lite mode.
  useEffect(() => {
    if (reduce) { anim.setValue(0.5); return; }
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 900, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [anim, reduce]);

  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.9] });

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: isDarkMode ? Colors.dark.border : Colors.border,
          opacity,
        },
        style,
      ]}
    />
  );
};

export const SkeletonCard: React.FC = () => (
  <View style={styles.card}>
    <SkeletonBox height={160} borderRadius={Radius.md} />
    <View style={styles.content}>
      <SkeletonBox width="70%" height={16} style={{ marginBottom: 8 }} />
      <SkeletonBox width="50%" height={13} style={{ marginBottom: 6 }} />
      <SkeletonBox width="40%" height={13} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    overflow: 'hidden',
    marginBottom: Spacing.md,
    ...{
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 3,
      elevation: 2,
    },
  },
  content: { padding: Spacing.md },
});
