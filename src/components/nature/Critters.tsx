import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '../../hooks/useReduceMotion';

/**
 * Most Noto animal emoji face left. scaleX = 1 → facing left, -1 → facing right.
 */

interface WanderProps {
  emoji: string;
  size: number;
  bottom: number;
  from: number;
  to: number;
  /** ms to walk from `from` to `to` */
  duration: number;
  delay?: number;
  /** ms spent grazing at each end before turning around */
  graze?: number;
  active?: boolean;
}

/** An animal that walks across the meadow, pauses to graze, turns around and walks back. */
export const WanderingAnimal: React.FC<WanderProps> = ({
  emoji, size, bottom, from, to, duration, delay = 0, graze = 1800, active = true,
}) => {
  const reduce = useReduceMotion() || !active;
  const x = useRef(new Animated.Value(from)).current;
  const facing = useRef(new Animated.Value(-1)).current;
  const step = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduce) return;
    const walk = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(facing, { toValue: -1, duration: 0, useNativeDriver: true }),
        Animated.timing(x, { toValue: to, duration, easing: Easing.linear, useNativeDriver: true }),
        Animated.delay(graze),
        Animated.timing(facing, { toValue: 1, duration: 0, useNativeDriver: true }),
        Animated.timing(x, { toValue: from, duration, easing: Easing.linear, useNativeDriver: true }),
        Animated.delay(graze),
      ]),
    );
    const gait = Animated.loop(
      Animated.sequence([
        Animated.timing(step, { toValue: 1, duration: 260, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(step, { toValue: 0, duration: 260, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    walk.start();
    gait.start();
    return () => { walk.stop(); gait.stop(); };
  }, [reduce, x, facing, step, from, to, duration, delay, graze]);

  const translateY = step.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.08] });
  const rotate = step.interpolate({ inputRange: [0, 1], outputRange: ['-3deg', '3deg'] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.abs, { bottom, transform: [{ translateX: x }, { translateY }, { rotate }, { scaleX: facing }] }]}>
      <Animated.Text style={{ fontSize: size }}>{emoji}</Animated.Text>
      <View style={[styles.shadow, { width: size * 0.7, marginLeft: size * 0.15 }]} />
    </Animated.View>
  );
};

interface FlyProps {
  emoji: string;
  size: number;
  top: number;
  width: number;
  duration: number;
  delay?: number;
  /** vertical sway in px */
  sway?: number;
  kind?: 'bird' | 'butterfly';
  active?: boolean;
}

/** A bird or butterfly crossing the sky with a gentle wave path and flapping wings. */
export const FlyingCritter: React.FC<FlyProps> = ({
  emoji, size, top, width, duration, delay = 0, sway = 14, kind = 'bird', active = true,
}) => {
  const reduce = useReduceMotion() || !active;
  const x = useRef(new Animated.Value(-60)).current;
  const wave = useRef(new Animated.Value(0)).current;
  const flap = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduce) return;
    const cross = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(x, { toValue: width + 60, duration, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(x, { toValue: -60, duration: 0, useNativeDriver: true }),
      ]),
    );
    const bob = Animated.loop(
      Animated.sequence([
        Animated.timing(wave, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(wave, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    const wings = Animated.loop(
      Animated.sequence([
        Animated.timing(flap, { toValue: 1, duration: kind === 'bird' ? 180 : 120, useNativeDriver: true }),
        Animated.timing(flap, { toValue: 0, duration: kind === 'bird' ? 180 : 120, useNativeDriver: true }),
      ]),
    );
    cross.start(); bob.start(); wings.start();
    return () => { cross.stop(); bob.stop(); wings.stop(); };
  }, [reduce, x, wave, flap, width, duration, delay, kind]);

  const translateY = wave.interpolate({ inputRange: [0, 1], outputRange: [-sway, sway] });
  const wingScale = flap.interpolate({ inputRange: [0, 1], outputRange: [1, kind === 'bird' ? 0.72 : 0.45] });
  const transform = kind === 'bird'
    ? [{ translateX: x }, { translateY }, { scaleX: -1 }, { scaleY: wingScale }]
    : [{ translateX: x }, { translateY }, { scaleX: wingScale }];

  return (
    <Animated.View pointerEvents="none" style={[styles.abs, { top, transform }]}>
      <Animated.Text style={{ fontSize: size }}>{emoji}</Animated.Text>
    </Animated.View>
  );
};

interface CloudProps {
  top: number;
  width: number;
  scale?: number;
  duration: number;
  startX?: number;
  active?: boolean;
}

/** A soft cloud drifting slowly across the sky. */
export const DriftingCloud: React.FC<CloudProps> = ({ top, width, scale = 1, duration, startX = 0, active = true }) => {
  const reduce = useReduceMotion() || !active;
  const x = useRef(new Animated.Value(startX)).current;

  useEffect(() => {
    if (reduce) return;
    const remaining = ((width + 140 - startX) / (width + 280)) * duration;
    const drift = Animated.sequence([
      Animated.timing(x, { toValue: width + 140, duration: remaining, easing: Easing.linear, useNativeDriver: true }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(x, { toValue: -140, duration: 0, useNativeDriver: true }),
          Animated.timing(x, { toValue: width + 140, duration, easing: Easing.linear, useNativeDriver: true }),
        ]),
      ),
    ]);
    drift.start();
    return () => drift.stop();
  }, [reduce, x, width, duration, startX]);

  return (
    <Animated.View pointerEvents="none" style={[styles.abs, { top, transform: [{ translateX: x }, { scale }] }]}>
      <View style={styles.cloud}>
        <View style={[styles.puff, { width: 54, height: 54, left: 18, top: -22 }]} />
        <View style={[styles.puff, { width: 40, height: 40, left: 52, top: -12 }]} />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  abs: { position: 'absolute', left: 0 },
  shadow: { height: 4, borderRadius: 4, backgroundColor: 'rgba(11,61,46,0.18)', marginTop: -6 },
  cloud: { width: 100, height: 30, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.92)' },
  puff: { position: 'absolute', borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.92)' },
});
