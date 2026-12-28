import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { useIsFocused } from '@react-navigation/native';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { GradientOverlay } from '../common/GradientOverlay';
import { SmartImage } from '../common/SmartImage';
import { PressableScale } from '../common/PressableScale';
import { Glyph, GlyphName } from '../art/Glyph';

export interface Slide {
  id: string;
  title: string;
  subtitle?: string;
  image?: string;
  tag: string;
  glyph?: GlyphName;
  onPress: () => void;
}

const GAP = 14;
const INTERVAL = 4500;

/** Full-bleed spotlight cards that auto-advance with a slow zoom — the "reel" of the home screen. */
export const AutoCarousel: React.FC<{ slides: Slide[]; height?: number }> = ({ slides, height = 230 }) => {
  const { width } = useWindowDimensions();
  const reduce = useReduceMotion();
  const focused = useIsFocused();
  const cardW = width - Spacing.lg * 2;
  const snap = cardW + GAP;
  const listRef = useRef<FlatList<Slide>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);

  const goTo = useCallback((i: number) => {
    listRef.current?.scrollToOffset({ offset: i * snap, animated: true });
    setActive(i);
  }, [snap]);

  useEffect(() => {
    // No autoplay in Lite mode or when this tab isn't on screen.
    if (reduce || !focused || dragging || slides.length < 2) return;
    const t = setTimeout(() => goTo((active + 1) % slides.length), INTERVAL);
    return () => clearTimeout(t);
  }, [active, dragging, slides.length, goTo, reduce, focused]);

  if (!slides.length) return null;

  return (
    <View>
      <Animated.FlatList
        ref={listRef}
        data={slides}
        horizontal
        keyExtractor={s => s.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={snap}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: Spacing.lg, gap: GAP }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => setDragging(true)}
        onMomentumScrollEnd={e => {
          setDragging(false);
          setActive(Math.round(e.nativeEvent.contentOffset.x / snap));
        }}
        renderItem={({ item }) => (
          <PressableScale onPress={item.onPress} to={0.98} style={[styles.card, { width: cardW, height }]}>
            <SmartImage uri={item.image} style={StyleSheet.absoluteFill} />
            <GradientOverlay start={0.25} toOpacity={0.88} />
            <View style={[styles.tag, item.glyph && styles.tagRow]}>
              {item.glyph && <Glyph name={item.glyph} size={16} />}
              {!!item.tag && <Text style={styles.tagText}>{item.tag}</Text>}
            </View>
            <View style={styles.body}>
              <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
              {!!item.subtitle && (
                <View style={styles.subRow}>
                  <Icon name="map-marker" size={13} color={Colors.lime} />
                  <Text style={styles.subtitle} numberOfLines={1}>{item.subtitle}</Text>
                </View>
              )}
            </View>
            <View style={styles.go}>
              <Icon name="arrow-top-right" size={20} color={Colors.primaryDark} />
            </View>
          </PressableScale>
        )}
      />
      <View style={styles.dots}>
        {slides.map((s, i) => {
          const range = [(i - 1) * snap, i * snap, (i + 1) * snap];
          return (
            <Animated.View
              key={s.id}
              style={[
                styles.dot,
                {
                  opacity: scrollX.interpolate({ inputRange: range, outputRange: [0.3, 1, 0.3], extrapolate: 'clamp' }),
                  transform: [{ scaleX: scrollX.interpolate({ inputRange: range, outputRange: [1, 3, 1], extrapolate: 'clamp' }) }],
                },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.primaryLight, ...Shadow.md },
  tag: {
    position: 'absolute', top: 16, left: 16, backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full,
  },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tagText: { fontSize: FontSize.xs, fontWeight: '800', color: Colors.primaryDark, letterSpacing: 0.6, textTransform: 'uppercase' },
  body: { position: 'absolute', left: 20, right: 76, bottom: 20 },
  title: { color: '#fff', fontSize: FontSize.xl + 2, fontWeight: '900', letterSpacing: -0.5, lineHeight: 28 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  subtitle: { color: 'rgba(255,255,255,0.88)', fontSize: FontSize.sm, flex: 1 },
  go: {
    position: 'absolute', right: 18, bottom: 20, width: 46, height: 46, borderRadius: 23,
    backgroundColor: Colors.lime, alignItems: 'center', justifyContent: 'center',
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 14 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.primary },
});
