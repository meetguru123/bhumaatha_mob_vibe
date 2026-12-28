import React, { useEffect, useRef } from 'react';
import { Animated, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Shadow } from '../../constants/theme';
import { PressableScale } from './PressableScale';

const BAR = 56;

interface Props {
  scrollY: Animated.Value;
  title: string;
  onBack: () => void;
  /** hero height: the bar slides in as the photo scrolls away */
  heroHeight?: number;
  right?: React.ReactNode;
  /** status icons over the photo: 'light' for dark photos (default), 'dark' for white product shots */
  photoStatus?: 'light' | 'dark';
}

/**
 * Compact title bar that slides down once the hero photo has scrolled off, so the page
 * name and back button are always one tap away. It sits above the screen while hidden,
 * so it never blocks the hero's own buttons.
 */
export const CollapsingBar: React.FC<Props> = ({ scrollY, title, onBack, heroHeight = 420, right, photoStatus = 'light' }) => {
  const insets = useSafeAreaInsets();
  const h = insets.top + BAR;
  const start = heroHeight - h - 90;
  const end = heroHeight - h - 20;
  const translateY = scrollY.interpolate({ inputRange: [start, end], outputRange: [-h, 0], extrapolate: 'clamp' });
  const opacity = scrollY.interpolate({ inputRange: [start, end], outputRange: [0, 1], extrapolate: 'clamp' });
  // Light photo → white status icons; light bar → dark icons.
  const dark = useRef(false);
  useEffect(() => {
    if (photoStatus === 'dark') return;
    const id = scrollY.addListener(({ value }) => {
      const want = value > (start + end) / 2;
      if (want !== dark.current) {
        dark.current = want;
        StatusBar.setBarStyle(want ? 'dark-content' : 'light-content', true);
      }
    });
    return () => scrollY.removeListener(id);
  }, [scrollY, start, end, photoStatus]);
  const titleY = scrollY.interpolate({ inputRange: [end - 10, end + 40], outputRange: [10, 0], extrapolate: 'clamp' });

  return (
    <Animated.View style={[styles.bar, { height: h, paddingTop: insets.top, opacity, transform: [{ translateY }] }]}>
      <PressableScale style={styles.btn} onPress={onBack} accessibilityLabel="Go back">
        <Icon name="arrow-left" size={22} color={Colors.primaryDark} />
      </PressableScale>
      <Animated.Text style={[styles.title, { transform: [{ translateY: titleY }] }]} numberOfLines={1}>{title}</Animated.Text>
      <View style={styles.right}>{right}</View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 10, backgroundColor: 'rgba(243,248,240,0.98)',
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border, ...Shadow.sm,
  },
  btn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.3 },
  right: { minWidth: 44, alignItems: 'flex-end', flexDirection: 'row', justifyContent: 'flex-end' },
});

