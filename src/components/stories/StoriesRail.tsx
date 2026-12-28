import React from 'react';
import { FlatList, Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Colors, FontSize, Gradients, Spacing } from '../../constants/theme';
import { PressableScale } from '../common/PressableScale';
import { Glyph, GlyphName } from '../art/Glyph';

export interface StoryItem {
  id: string;
  title: string;
  subtitle?: string;
  image?: string;
  kind: 'farm' | 'forest' | 'event';
}

const KIND_GLYPH: Record<StoryItem['kind'], GlyphName> = { farm: 'wheat', forest: 'tree', event: 'calendar' };
const RING = 78;
const AVATAR = 66;

const Ring: React.FC<{ seen: boolean }> = ({ seen }) => (
  <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
    <Defs>
      <LinearGradient id="storyRing" x1="0" y1="1" x2="1" y2="0">
        <Stop offset="0" stopColor={Gradients.story[0]} />
        <Stop offset="0.5" stopColor={Gradients.story[1]} />
        <Stop offset="1" stopColor={Gradients.story[2]} />
      </LinearGradient>
    </Defs>
    <Circle
      cx={RING / 2}
      cy={RING / 2}
      r={RING / 2 - 2}
      stroke={seen ? Colors.separator : 'url(#storyRing)'}
      strokeWidth={seen ? 1.5 : 3}
      fill="none"
    />
  </Svg>
);

interface Props {
  items: StoryItem[];
  seen: Set<string>;
  onOpen: (index: number) => void;
}

/** Instagram-style row of ringed avatars. */
export const StoriesRail: React.FC<Props> = ({ items, seen, onOpen }) => (
  <FlatList
    horizontal
    data={items}
    keyExtractor={i => i.id}
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.row}
    renderItem={({ item, index }) => (
      <PressableScale style={styles.item} onPress={() => onOpen(index)} accessibilityLabel={`Open story ${item.title}`}>
        <View style={styles.ringWrap}>
          <Ring seen={seen.has(item.id)} />
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.placeholder]}>
              <Glyph name={KIND_GLYPH[item.kind]} size={34} />
            </View>
          )}
          <View style={styles.kindBadge}>
            <Glyph name={KIND_GLYPH[item.kind]} size={15} />
          </View>
        </View>
        <Text style={styles.label} numberOfLines={1}>{item.title.split(' ')[0]}</Text>
      </PressableScale>
    )}
  />
);

const styles = StyleSheet.create({
  row: { paddingHorizontal: Spacing.lg, gap: 14 },
  item: { alignItems: 'center', width: RING },
  ringWrap: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, borderWidth: 2, borderColor: Colors.surface },
  placeholder: { backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  placeholderEmoji: { fontSize: 28 },
  kindBadge: {
    position: 'absolute', right: 2, bottom: 2, width: 24, height: 24, borderRadius: 12,
    backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center',
  },
  kindEmoji: { fontSize: 12 },
  label: { marginTop: 6, fontSize: FontSize.xs, fontWeight: '600', color: Colors.textSecondary, maxWidth: RING },
});
