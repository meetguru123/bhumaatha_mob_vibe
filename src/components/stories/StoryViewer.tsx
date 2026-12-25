import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated, Easing, Image, Modal, PanResponder, Pressable, StatusBar, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { GradientOverlay } from '../common/GradientOverlay';
import { SmartImage } from '../common/SmartImage';
import { PressableScale } from '../common/PressableScale';
import { StoryItem } from './StoriesRail';

const STORY_MS = 5000;
const KIND_LABEL: Record<StoryItem['kind'], string> = { farm: 'Farm', forest: 'Forest space', event: 'Event' };

interface Props {
  items: StoryItem[];
  startIndex: number | null;
  onClose: () => void;
  onSeen: (id: string) => void;
  onAction: (item: StoryItem) => void;
}

/** Full-screen auto-advancing story player. */
export const StoryViewer: React.FC<Props> = ({ items, startIndex, onClose, onSeen, onAction }) => {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const anim = useRef<Animated.CompositeAnimation | null>(null);
  const pausedAt = useRef(0);
  const visible = startIndex !== null;
  const paused = useRef(false);

  useEffect(() => {
    if (startIndex !== null) {
      setIndex(startIndex);
      dragY.setValue(0);
    }
  }, [startIndex, dragY]);

  const play = useCallback((from: number) => {
    anim.current?.stop();
    progress.setValue(from);
    anim.current = Animated.timing(progress, {
      toValue: 1,
      duration: STORY_MS * (1 - from),
      easing: Easing.linear,
      useNativeDriver: true,
    });
    anim.current.start(({ finished }) => {
      if (finished) setIndex(i => i + 1);
    });
  }, [progress]);

  // Each story waits for its photo before the timer starts, so slow networks don't skip unseen stories.
  const [imageReady, setImageReady] = useState(false);
  const onImageReady = useCallback(() => setImageReady(true), []);

  useEffect(() => {
    if (!visible) return;
    if (index >= items.length || index < 0) { onClose(); return; }
    onSeen(items[index].id);
    anim.current?.stop();
    progress.setValue(0);
    setImageReady(!items[index].image);
    // Never get stuck: start anyway if the photo takes too long.
    const fallback = setTimeout(() => setImageReady(true), 6000);
    return () => { clearTimeout(fallback); anim.current?.stop(); };
  }, [index, visible, items, progress, onClose, onSeen]);

  useEffect(() => {
    if (visible && imageReady && !paused.current) play(0);
  }, [imageReady, visible, play]);

  const pause = () => {
    paused.current = true;
    anim.current?.stop();
    progress.stopAnimation(v => { pausedAt.current = v; });
  };
  const resume = () => {
    if (!paused.current) return;
    paused.current = false;
    play(pausedAt.current);
  };
  const prev = () => setIndex(i => Math.max(0, i - 1));
  const next = () => setIndex(i => i + 1);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 12 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderGrant: () => pause(),
      onPanResponderMove: (_, g) => dragY.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 120) onClose();
        else {
          Animated.spring(dragY, { toValue: 0, useNativeDriver: true }).start();
          resume();
        }
      },
    }),
  ).current;

  const item = items[Math.min(index, items.length - 1)];
  if (!visible || !item) return null;

  const scale = dragY.interpolate({ inputRange: [0, 400], outputRange: [1, 0.85], extrapolate: 'clamp' });

  return (
    <Modal visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <View style={styles.backdrop}>
        <Animated.View style={[styles.flex, { transform: [{ translateY: dragY }, { scale }] }]} {...pan.panHandlers}>
          <SmartImage key={item.id} uri={item.image} style={StyleSheet.absoluteFill} onReady={onImageReady} />
          <GradientOverlay start={0} fromOpacity={0.45} toOpacity={0} style={styles.topFade} />
          <GradientOverlay start={0.45} toOpacity={0.9} />

          {/* tap zones: left = previous, right = next, hold = pause */}
          <View style={styles.tapRow}>
            <Pressable style={styles.flex} onPress={prev} onLongPress={pause} onPressOut={resume} delayLongPress={180} />
            <Pressable style={styles.flex2} onPress={next} onLongPress={pause} onPressOut={resume} delayLongPress={180} />
          </View>

          <View style={[styles.top, { paddingTop: insets.top + 10 }]} pointerEvents="box-none">
            <View style={styles.bars}>
              {items.map((s, i) => (
                <View key={s.id} style={styles.barTrack}>
                  <Animated.View
                    style={[
                      styles.barFill,
                      i < index && styles.barDone,
                      i === index && { transform: [{ scaleX: progress }] },
                      i > index && styles.barTodo,
                    ]}
                  />
                </View>
              ))}
            </View>
            <View style={styles.header}>
              {item.image ? <Image source={{ uri: item.image }} style={styles.headAvatar} /> : <View style={styles.headAvatar} />}
              <View style={styles.flex}>
                <Text style={styles.headTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.headKind}>{KIND_LABEL[item.kind]}</Text>
              </View>
              <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close story">
                <Icon name="close" size={26} color="#fff" />
              </Pressable>
            </View>
          </View>

          <View style={[styles.bottom, { paddingBottom: insets.bottom + 28 }]} pointerEvents="box-none">
            <Text style={styles.title}>{item.title}</Text>
            {!!item.subtitle && (
              <View style={styles.subRow}>
                <Icon name="map-marker" size={15} color={Colors.lime} />
                <Text style={styles.subtitle} numberOfLines={2}>{item.subtitle}</Text>
              </View>
            )}
            <PressableScale style={styles.cta} onPress={() => onAction(item)}>
              <Text style={styles.ctaText}>View {KIND_LABEL[item.kind].toLowerCase()}</Text>
              <Icon name="arrow-right" size={18} color={Colors.primaryDark} />
            </PressableScale>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000' },
  flex: { flex: 1 },
  flex2: { flex: 2 },
  topFade: { height: 180, bottom: undefined },
  tapRow: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row' },
  top: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 12 },
  bars: { flexDirection: 'row', gap: 4 },
  barTrack: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' },
  barFill: { height: 3, backgroundColor: '#fff', transformOrigin: 'left' },
  barDone: { transform: [{ scaleX: 1 }] },
  barTodo: { transform: [{ scaleX: 0 }] },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 10 },
  headAvatar: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: '#fff', backgroundColor: Colors.primary },
  headTitle: { color: '#fff', fontSize: FontSize.md, fontWeight: '700' },
  headKind: { color: 'rgba(255,255,255,0.75)', fontSize: FontSize.xs },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: Spacing.lg },
  title: { color: '#fff', fontSize: FontSize.xxxl, fontWeight: '900', letterSpacing: -0.8, lineHeight: 40 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  subtitle: { color: 'rgba(255,255,255,0.88)', fontSize: FontSize.md, flex: 1 },
  cta: {
    marginTop: 22, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.lime, paddingHorizontal: 22, paddingVertical: 14, borderRadius: Radius.full,
  },
  ctaText: { color: Colors.primaryDark, fontWeight: '800', fontSize: FontSize.md },
});
