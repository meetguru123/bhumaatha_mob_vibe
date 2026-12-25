import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useIsFocused } from '@react-navigation/native';
import { Colors } from '../../constants/theme';
import { useAppStore } from '../../store/useAppStore';
import { DriftingCloud, FlyingCritter, WanderingAnimal } from './Critters';

type Variant = 'day' | 'dawn';
type Density = 'full' | 'light';

interface Props {
  height: number;
  variant?: Variant;
  density?: Density;
  /** colour the bottom edge fades into, so the scene melts into the page */
  fadeTo?: string;
  /** stop all motion, e.g. when the scene has scrolled out of view */
  paused?: boolean;
  children?: React.ReactNode;
}

const SKY: Record<Variant, [string, string]> = {
  day: ['#93D3EC', '#DDF3E6'],
  dawn: ['#FFD8A6', '#E9F6E4'],
};

const SUN: Record<Variant, string> = { day: '#FFE27A', dawn: '#FFB25C' };

/**
 * A living meadow: sky, sun, rolling hills, trees, animals wandering, birds and butterflies.
 * Render content on top via `children` (absolutely positioned over the scene).
 */
export const NatureScene: React.FC<Props> = ({
  height: h, variant = 'day', density = 'full', fadeTo = Colors.background, paused = false, children,
}) => {
  const { width: w } = useWindowDimensions();
  const lite = useAppStore(s => s.liteMode);
  const focused = useIsFocused();
  // Tabs stay mounted: only animate the scene the user is actually looking at.
  const active = focused && !paused;
  const full = density === 'full' && !lite;
  // Critters and trees shrink with shorter scenes so they stay in proportion.
  const k = Math.min(1, Math.max(0.62, h / 330));
  const [skyTop, skyBottom] = SKY[variant];

  const far = `M0 ${h * 0.6} C ${w * 0.2} ${h * 0.46}, ${w * 0.4} ${h * 0.48}, ${w * 0.56} ${h * 0.57} S ${w * 0.86} ${h * 0.45}, ${w} ${h * 0.53} L ${w} ${h} L 0 ${h} Z`;
  const mid = `M0 ${h * 0.7} C ${w * 0.25} ${h * 0.6}, ${w * 0.48} ${h * 0.74}, ${w * 0.7} ${h * 0.64} S ${w * 0.94} ${h * 0.62}, ${w} ${h * 0.66} L ${w} ${h} L 0 ${h} Z`;
  const meadow = `M0 ${h * 0.8} C ${w * 0.3} ${h * 0.74}, ${w * 0.62} ${h * 0.85}, ${w} ${h * 0.77} L ${w} ${h} L 0 ${h} Z`;

  return (
    <View style={{ width: w, height: h, overflow: 'hidden' }}>
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={skyTop} />
            <Stop offset="1" stopColor={skyBottom} />
          </LinearGradient>
          <RadialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={SUN[variant]} stopOpacity="0.85" />
            <Stop offset="1" stopColor={SUN[variant]} stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="farHill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#B8E2A4" />
            <Stop offset="1" stopColor="#8FCF8A" />
          </LinearGradient>
          <LinearGradient id="midHill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#6CBF72" />
            <Stop offset="1" stopColor="#3FA35F" />
          </LinearGradient>
          <LinearGradient id="meadow" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#4CAF6A" />
            <Stop offset="1" stopColor="#2E8B57" />
          </LinearGradient>
          <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={fadeTo} stopOpacity="0" />
            <Stop offset="1" stopColor={fadeTo} stopOpacity="1" />
          </LinearGradient>
        </Defs>

        <Rect x="0" y="0" width={w} height={h} fill="url(#sky)" />
        <Circle cx={w * 0.72} cy={h * 0.4} r={h * 0.2} fill="url(#sunGlow)" />
        <Circle cx={w * 0.72} cy={h * 0.4} r={h * 0.06} fill={SUN[variant]} />
        <Path d={far} fill="url(#farHill)" />
        <Path d={mid} fill="url(#midHill)" />
        <Path d={meadow} fill="url(#meadow)" />
        <Rect x="0" y={h * 0.86} width={w} height={h * 0.14 + 1} fill="url(#fade)" />
      </Svg>

      {/* sky life */}
      <DriftingCloud active={active} top={h * 0.14} width={w} duration={70000} startX={w * 0.1} />
      {full && <DriftingCloud active={active} top={h * 0.3} width={w} scale={0.7} duration={95000} startX={w * 0.55} />}
      <FlyingCritter active={active} emoji="🐦" size={Math.round(16 * k)} top={h * 0.12} width={w} duration={16000} delay={1500} />
      {full && <FlyingCritter active={active} emoji="🐦" size={Math.round(12 * k)} top={h * 0.2} width={w} duration={19000} delay={3200} sway={10} />}

      {/* trees on the hills */}
      <Text style={[styles.tree, { left: w * 0.06, bottom: h * 0.35, fontSize: Math.round(34 * k) }]}>🌳</Text>
      <Text style={[styles.tree, { left: w * 0.16, bottom: h * 0.37, fontSize: Math.round(24 * k) }]}>🌲</Text>
      <Text style={[styles.tree, { right: w * 0.1, bottom: h * 0.33, fontSize: Math.round(38 * k) }]}>🌳</Text>
      {full && <Text style={[styles.tree, { left: w * 0.5, bottom: h * 0.42, fontSize: Math.round(20 * k) }]}>🌴</Text>}
      {full && <Text style={[styles.tree, { right: w * 0.26, bottom: h * 0.36, fontSize: Math.round(22 * k) }]}>🌲</Text>}

      {/* meadow life */}
      <WanderingAnimal active={active} emoji="🐄" size={Math.round(34 * k)} bottom={h * 0.23} from={w * 0.04} to={w * 0.42} duration={14000} graze={2400} />
      <WanderingAnimal active={active} emoji="🐐" size={Math.round(24 * k)} bottom={h * 0.27} from={w * 0.55} to={w * 0.85} duration={9000} delay={800} />
      <WanderingAnimal active={active} emoji="🐓" size={Math.round(20 * k)} bottom={h * 0.2} from={w * 0.62} to={w * 0.34} duration={7000} delay={400} graze={1200} />
      {full && <WanderingAnimal active={active} emoji="🦚" size={Math.round(28 * k)} bottom={h * 0.19} from={w * 0.78} to={w * 0.52} duration={11000} delay={2000} />}
      {full && <WanderingAnimal active={active} emoji="🐇" size={Math.round(18 * k)} bottom={h * 0.29} from={w * 0.2} to={w * 0.36} duration={4000} delay={1200} graze={3000} />}
      {full && <FlyingCritter active={active} emoji="🦋" size={Math.round(16 * k)} top={h * 0.62} width={w} duration={22000} delay={600} kind="butterfly" sway={18} />}

      <Text style={[styles.flower, { left: w * 0.08, bottom: h * 0.18 }]}>🌼</Text>
      <Text style={[styles.flower, { left: w * 0.47, bottom: h * 0.17 }]}>🌸</Text>
      <Text style={[styles.flower, { right: w * 0.07, bottom: h * 0.2 }]}>🌼</Text>

      {children && <View style={StyleSheet.absoluteFill}>{children}</View>}
    </View>
  );
};

const styles = StyleSheet.create({
  tree: { position: 'absolute' },
  flower: { position: 'absolute', fontSize: 13 },
});
