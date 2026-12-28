import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Glyph } from '../art/Glyph';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Colors } from '../../constants/theme';
import { useAppStore } from '../../store/useAppStore';
import { Animal, Cloud } from './Critters';

type Variant = 'day' | 'dawn';
type Density = 'full' | 'light';

interface Props {
  height: number;
  variant?: Variant;
  density?: Density;
  /** colour the bottom edge fades into, so the scene melts into the page */
  fadeTo?: string;
  children?: React.ReactNode;
}

const SKY: Record<Variant, [string, string]> = {
  day: ['#93D3EC', '#DDF3E6'],
  dawn: ['#FFD8A6', '#E9F6E4'],
};

const SUN: Record<Variant, string> = { day: '#FFE27A', dawn: '#FFB25C' };

/**
 * A still meadow: sky, sun, rolling hills, trees and farm animals. Nothing loops, so it costs
 * nothing after the first paint. Lite mode draws only the sky and hills.
 * Render content on top via `children` (absolutely positioned over the scene).
 */
export const NatureScene: React.FC<Props> = ({
  height: h, variant = 'day', density = 'full', fadeTo = Colors.background, children,
}) => {
  const { width: w } = useWindowDimensions();
  const lite = useAppStore(s => s.liteMode);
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
        {!lite && <Circle cx={w * 0.72} cy={h * 0.4} r={h * 0.2} fill="url(#sunGlow)" />}
        <Circle cx={w * 0.72} cy={h * 0.4} r={h * 0.06} fill={SUN[variant]} />
        <Path d={far} fill="url(#farHill)" />
        <Path d={mid} fill="url(#midHill)" />
        <Path d={meadow} fill="url(#meadow)" />
        <Rect x="0" y={h * 0.86} width={w} height={h * 0.14 + 1} fill="url(#fade)" />
      </Svg>

      {/* Lite mode keeps just sky and hills — no decorations to draw. */}
      {!lite && (
        <>
          {/* kept clear of the greeting (left) and the avatar (top-right) */}
          <Cloud top={h * 0.1} left={w * 0.48} scale={0.8} />
          <Glyph name="bird" size={Math.round((Math.round(15 * k)) * 1.3)} style={[styles.deco, { left: w * 0.42, top: h * 0.05 }]} />

          <Glyph name="tree" size={Math.round((Math.round(34 * k)) * 1.3)} style={[styles.deco, { left: w * 0.06, bottom: h * 0.35 }]} />
          <Glyph name="pine" size={Math.round((Math.round(24 * k)) * 1.3)} style={[styles.deco, { left: w * 0.16, bottom: h * 0.37 }]} />
          <Glyph name="tree" size={Math.round((Math.round(38 * k)) * 1.3)} style={[styles.deco, { right: w * 0.1, bottom: h * 0.33 }]} />
          {full && <Glyph name="palm" size={Math.round((Math.round(20 * k)) * 1.3)} style={[styles.deco, { left: w * 0.5, bottom: h * 0.42 }]} />}
          {full && <Glyph name="pine" size={Math.round((Math.round(22 * k)) * 1.3)} style={[styles.deco, { right: w * 0.26, bottom: h * 0.36 }]} />}

          <Animal glyph="cow" size={Math.round(34 * k)} bottom={h * 0.23} left={w * 0.12} faceRight />
          <Animal glyph="goat" size={Math.round(24 * k)} bottom={h * 0.27} left={w * 0.72} />
          <Animal glyph="hen" size={Math.round(20 * k)} bottom={h * 0.2} left={w * 0.42} />
          {full && <Animal glyph="peacock" size={Math.round(28 * k)} bottom={h * 0.19} left={w * 0.58} />}
          {full && <Animal glyph="rabbit" size={Math.round(18 * k)} bottom={h * 0.29} left={w * 0.3} faceRight />}
          {full && <Glyph name="butterfly" size={Math.round((Math.round(15 * k)) * 1.3)} style={[styles.deco, { left: w * 0.82, top: h * 0.6 }]} />}

          <Glyph name="daisy" size={18} style={[styles.flower, { left: w * 0.06, bottom: h * 0.18 }]} />
          <Glyph name="blossom" size={18} style={[styles.flower, { left: w * 0.5, bottom: h * 0.17 }]} />
          <Glyph name="daisy" size={18} style={[styles.flower, { right: w * 0.07, bottom: h * 0.2 }]} />
        </>
      )}

      {children && <View style={StyleSheet.absoluteFill}>{children}</View>}
    </View>
  );
};

const styles = StyleSheet.create({
  deco: { position: 'absolute' },
  flower: { position: 'absolute' },
});
