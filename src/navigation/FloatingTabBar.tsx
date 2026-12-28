import React, { useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius, Shadow } from '../constants/theme';
import { haptic } from '../utils/haptics';
import { useReduceMotion } from '../hooks/useReduceMotion';

/** Icon that pops when its tab becomes active. */
const TabIcon: React.FC<{ name: string; focused: boolean; color: string }> = ({ name, focused, color }) => {
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!focused || reduce) return;
    scale.setValue(0.6);
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 14 }).start();
  }, [focused, reduce, scale]);
  return <Animated.View style={{ transform: [{ scale }] }}><Icon name={name} size={22} color={color} /></Animated.View>;
};

const ICONS: Record<string, [string, string]> = {
  Home: ['home-variant', 'home-variant-outline'],
  Discover: ['compass', 'compass-outline'],
  Marketplace: ['storefront', 'storefront-outline'],
  Community: ['account-group', 'account-group-outline'],
  Profile: ['account-circle', 'account-circle-outline'],
};

const TAB_ROOTS = new Set(['HomeScreen', 'DiscoverScreen', 'MarketplaceScreen', 'CommunityScreen', 'ProfileScreen']);

/** Floating dark pill tab bar; the active tab expands into a lime capsule with its label. */
/** True while the on-screen keyboard is open, so the bar doesn't sit on top of it. */
const useKeyboardOpen = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return open;
};

export const FloatingTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation, insets }) => {
  const keyboardOpen = useKeyboardOpen();
  // Show only on each tab's main screen. Detail screens (product, farm, seed…) have their
  // own footers (Add to cart, Book…) that the bar would cover. Checking the route name, not
  // the stack index, also covers screens opened directly from another tab (e.g. Home → product).
  const focused = state.routes[state.index];
  const nested = focused.state as { index?: number; routes?: { name: string }[] } | undefined;
  const current = nested?.routes?.[nested.index ?? 0]?.name;
  if (current && !TAB_ROOTS.has(current)) return null;
  if (keyboardOpen) return null;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) + 6 }]}>
      <View style={styles.bar}>
        {state.routes.map((route, i) => {
          const isFocused = state.index === i;
          const { options } = descriptors[route.key];
          const label = typeof options.tabBarLabel === 'string' ? options.tabBarLabel : route.name;
          const [on, off] = ICONS[route.name] ?? ['circle', 'circle-outline'];

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!isFocused && !event.defaultPrevented) {
              haptic.select();
              LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'scaleXY'));
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={label}
              style={[styles.item, isFocused && styles.itemActive]}>
              <TabIcon name={isFocused ? on : off} focused={isFocused} color={isFocused ? Colors.primaryDark : 'rgba(255,255,255,0.62)'} />
              {isFocused && <Text style={styles.label} numberOfLines={1}>{label}</Text>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16 },
  bar: {
    flexDirection: 'row', alignItems: 'center', height: 66, borderRadius: Radius.full,
    backgroundColor: 'rgba(12,38,26,0.97)', paddingHorizontal: 8, ...Shadow.lg,
  },
  item: { flex: 1, height: 50, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  itemActive: { flex: 2.1, backgroundColor: Colors.lime, gap: 6, paddingHorizontal: 10 },
  label: { color: Colors.primaryDark, fontSize: FontSize.sm, fontWeight: '800' },
});
