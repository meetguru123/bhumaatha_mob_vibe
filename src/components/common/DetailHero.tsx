import React, { useState } from 'react';
import { Animated, FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius } from '../../constants/theme';
import { GradientOverlay } from './GradientOverlay';
import { SmartImage } from './SmartImage';
import { PressableScale } from './PressableScale';
import { SavedItem, useSavedStore } from '../../store/useSavedStore';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { haptic } from '../../utils/haptics';
import { GlyphName, GlyphText } from '../art/Glyph';

interface Props {
  images: string[];
  fallback?: string;
  height?: number;
  onBack: () => void;
  /** small pill shown bottom-left over the photo */
  badge?: string;
  /** small glyph shown in front of the badge text */
  badgeGlyph?: GlyphName;
  onBadgePress?: () => void;
  onShare?: () => void;
  /** when given, the heart saves this item to the user's Saved list */
  saveItem?: SavedItem;
  /** page scroll position: enables parallax, pull-to-stretch and fading controls */
  scrollY?: Animated.Value;
}

/** Full-bleed photo hero for detail pages: swipeable, slow-zooming, with glass controls. */
export const DetailHero: React.FC<Props> = ({ images, fallback, height = 420, onBack, badge, badgeGlyph, onBadgePress, onShare, saveItem, scrollY }) => {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const toggleSaved = useSavedStore(st => st.toggle);
  const liked = useSavedStore(st => !!saveItem && st.items.some(i => i.id === saveItem.id));
  const photos = images.length ? images : fallback ? [fallback] : [''];
  const reduce = useReduceMotion();
  const motion = scrollY && !reduce;
  // Photo drifts at half speed as the page scrolls, and grows when pulled down past the top.
  const photoStyle = motion ? {
    transform: [
      { translateY: scrollY.interpolate({ inputRange: [-height, 0, height], outputRange: [-height / 2, 0, height * 0.45], extrapolateRight: 'clamp' }) },
      { scale: scrollY.interpolate({ inputRange: [-height, 0], outputRange: [2, 1], extrapolate: 'clamp' }) },
    ],
  } : undefined;
  const controlsOpacity = motion ? scrollY.interpolate({ inputRange: [height * 0.35, height * 0.6], outputRange: [1, 0], extrapolate: 'clamp' }) : 1;

  return (
    <View style={{ height, width, overflow: 'hidden' }}>
      <Animated.View style={[StyleSheet.absoluteFill, photoStyle]}>
      <FlatList
        data={photos}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, i) => String(i)}
        onMomentumScrollEnd={e => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <SmartImage uri={item || undefined} style={{ width, height }} />
        )}
      />
      <GradientOverlay start={0} fromOpacity={0.35} toOpacity={0} style={styles.topShade} />
      <GradientOverlay start={0.55} toOpacity={0.55} />
      </Animated.View>

      <Animated.View style={[styles.controls, { top: insets.top + 10, opacity: controlsOpacity }]}>
        <PressableScale style={styles.glass} onPress={onBack} accessibilityLabel="Go back">
          <Icon name="arrow-left" size={22} color={Colors.primaryDark} />
        </PressableScale>
        <View style={styles.rightControls}>
          {onShare && (
            <PressableScale style={styles.glass} onPress={onShare} accessibilityLabel="Share">
              <Icon name="share-variant-outline" size={20} color={Colors.primaryDark} />
            </PressableScale>
          )}
          {saveItem && (
            <PressableScale style={styles.glass} onPress={() => { haptic.tap(); toggleSaved(saveItem); }} accessibilityLabel={liked ? 'Remove from saved' : 'Save'}>
              <Icon name={liked ? 'heart' : 'heart-outline'} size={21} color={liked ? Colors.error : Colors.primaryDark} />
            </PressableScale>
          )}
        </View>
      </Animated.View>

      <View style={styles.bottomRow}>
        {badge ? (
          <PressableScale style={styles.badge} onPress={onBadgePress} disabled={!onBadgePress}>
            {badgeGlyph ? <GlyphText name={badgeGlyph} style={styles.badgeText} gap={4}>{badge}{onBadgePress ? '  ⓘ' : ''}</GlyphText>
              : <Text style={styles.badgeText}>{badge}{onBadgePress ? '  ⓘ' : ''}</Text>}
          </PressableScale>
        ) : <View />}
        {photos.length > 1 && (
          <View style={styles.dots}>
            {photos.map((_, i) => <View key={i} style={[styles.dot, i === index && styles.dotActive]} />)}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  topShade: { height: 140, bottom: undefined },
  controls: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  rightControls: { flexDirection: 'row', gap: 10 },
  glass: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.glass, alignItems: 'center', justifyContent: 'center' },
  bottomRow: { position: 'absolute', left: 20, right: 20, bottom: 52, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { backgroundColor: Colors.lime, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full },
  badgeText: { color: Colors.primaryDark, fontWeight: '800', fontSize: FontSize.xs },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { width: 22, backgroundColor: '#fff' },
});
