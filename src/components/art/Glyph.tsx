import React from 'react';
import { StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

/**
 * BHUMAATHA glyphs: the app's own illustrated icons, used instead of emoji.
 * One style throughout: flat earthy colours, a soft dark outline and a small highlight,
 * drawn on a 48 × 48 grid. Add new glyphs here so every screen stays consistent.
 */

export const GP = {
  ink: '#22352A', // outline
  forest: '#1F7A4D',
  deep: '#14532D',
  lime: '#A9D86E',
  limeLight: '#D6EEB0',
  soil: '#9A6A35',
  soilDark: '#6B4423',
  sun: '#F4B740',
  sunLight: '#FFE08A',
  terracotta: '#E0682A',
  rose: '#E8637F',
  roseLight: '#F9B9C6',
  sky: '#5FA8E8',
  skyLight: '#CFE6FA',
  cream: '#FFF7E6',
  white: '#FFFFFF',
} as const;

const O = { stroke: GP.ink, strokeWidth: 1.6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const L = (color: string, width = 1.6) => ({ stroke: color, strokeWidth: width, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' });

const grain = (x: number, y: number, r: number, k: string | number) => (
  <Ellipse key={k} cx={x} cy={y} rx={2.6} ry={4.6} fill={GP.sun} {...O} strokeWidth={1.2} transform={`rotate(${r} ${x} ${y})`} />
);
const petals = (cx: number, cy: number, n: number, rx: number, ry: number, dist: number, fill: string) =>
  Array.from({ length: n }, (_, i) => (
    <Ellipse key={`p${i}`} cx={cx} cy={cy - dist} rx={rx} ry={ry} fill={fill} {...O} strokeWidth={1.2} transform={`rotate(${(360 / n) * i} ${cx} ${cy})`} />
  ));

const ART = {
  sprout: () => (
    <G>
      <Ellipse cx={24} cy={40} rx={14} ry={4.5} fill={GP.soil} {...O} />
      <Path d="M24 39 V23" {...L(GP.ink, 3.4)} />
      <Path d="M24 39 V23" {...L(GP.forest, 1.8)} />
      <Path d="M24 27 C23 18 16 13 7 14 C7 22 13 28 24 27Z" fill={GP.forest} {...O} />
      <Path d="M24 23 C24 13 32 8 41 9 C41 18 34 24 24 23Z" fill={GP.lime} {...O} />
      <Path d="M25 22 C30 17 34 14 38 12" {...L(GP.forest, 1.3)} />
    </G>
  ),
  seedling: () => (
    <G>
      <Path d="M13 30 H35 L32 43 H16Z" fill={GP.terracotta} {...O} />
      <Rect x={11} y={27} width={26} height={5} rx={2} fill={GP.terracotta} {...O} />
      <Path d="M24 27 V16" {...L(GP.forest, 2.2)} />
      <Path d="M24 19 C22 12 15 9 9 11 C10 17 16 21 24 19Z" fill={GP.forest} {...O} />
      <Path d="M24 16 C25 9 32 5 39 7 C38 14 31 18 24 16Z" fill={GP.lime} {...O} />
    </G>
  ),
  seed: () => (
    <G>
      <Path d="M24 7 C33 13 37 23 34 32 C31 40 17 40 14 32 C11 23 15 13 24 7Z" fill={GP.soil} {...O} />
      <Path d="M24 11 C22 19 22 28 24 36" {...L(GP.soilDark, 1.4)} />
      <Path d="M19 18 C18 21 18 24 19 27" {...L(GP.sunLight, 1.6)} />
    </G>
  ),
  wheat: () => (
    <G>
      <Path d="M24 44 V10" {...L(GP.soil, 2.2)} />
      {grain(24, 9, 0, 'a')}
      {grain(20, 15, -32, 'b')}{grain(28, 15, 32, 'c')}
      {grain(20, 22, -32, 'd')}{grain(28, 22, 32, 'e')}
      {grain(20, 29, -32, 'f')}{grain(28, 29, 32, 'g')}
      <Path d="M24 36 C19 34 15 36 12 40" {...L(GP.forest, 2)} />
      <Path d="M24 38 C29 36 33 38 36 42" {...L(GP.lime, 2)} />
    </G>
  ),
  leaf: () => (
    <G>
      <Path d="M9 39 C7 21 20 8 41 7 C42 28 29 41 9 39Z" fill={GP.forest} {...O} />
      <Path d="M9 39 C21 28 30 19 40 8 C41 28 29 40 9 39Z" fill={GP.lime} opacity={0.9} />
      <Path d="M9 39 C19 29 29 19 38 10" {...L(GP.deep, 1.6)} />
      <Path d="M18 30 L18 22 M24 25 L25 17 M29 20 L31 14 M20 29 L28 29 M25 24 L32 23" {...L(GP.deep, 1.1)} />
      <Path d="M7 44 L11 38" {...L(GP.ink, 2)} />
    </G>
  ),
  tree: () => (
    <G>
      <Path d="M21 44 L22 30 H26 L27 44Z" fill={GP.soil} {...O} />
      <Circle cx={16} cy={24} r={9} fill={GP.forest} {...O} />
      <Circle cx={32} cy={24} r={9} fill={GP.forest} {...O} />
      <Circle cx={24} cy={15} r={11} fill={GP.lime} {...O} />
      <Circle cx={20} cy={12} r={3} fill={GP.limeLight} />
      <Circle cx={30} cy={27} r={1.6} fill={GP.rose} />
      <Circle cx={15} cy={26} r={1.6} fill={GP.rose} />
    </G>
  ),
  pine: () => (
    <G>
      <Rect x={21.5} y={36} width={5} height={8} rx={1} fill={GP.soil} {...O} />
      <Path d="M24 4 L33 16 H28 L37 27 H31 L40 38 H8 L17 27 H11 L20 16 H15Z" fill={GP.forest} {...O} />
      <Path d="M24 8 L19 15 M21 19 L15 26 M18 30 L12 37" {...L(GP.lime, 1.6)} />
    </G>
  ),
  palm: () => (
    <G>
      <Path d="M22 44 C23 34 25 25 24 17 L27 17 C29 26 27 35 27 44Z" fill={GP.soil} {...O} />
      <Path d="M25 17 C19 10 11 10 5 15 C12 14 18 16 25 18Z" fill={GP.forest} {...O} />
      <Path d="M25 17 C31 9 39 9 44 15 C37 13 31 15 25 18Z" fill={GP.lime} {...O} />
      <Path d="M25 17 C22 9 16 5 10 6 C16 9 20 13 25 18Z" fill={GP.lime} {...O} />
      <Path d="M25 17 C29 9 35 5 41 6 C35 9 30 13 25 18Z" fill={GP.forest} {...O} />
      <Circle cx={24} cy={20} r={2.2} fill={GP.soilDark} {...O} strokeWidth={1} />
      <Circle cx={28} cy={20} r={2.2} fill={GP.soilDark} {...O} strokeWidth={1} />
    </G>
  ),
  sunflower: () => (
    <G>
      <Path d="M24 44 V30" {...L(GP.forest, 2.6)} />
      <Path d="M24 40 C19 36 14 37 12 40 C16 42 20 42 24 40Z" fill={GP.lime} {...O} />
      {petals(24, 20, 12, 3.4, 6, 10, GP.sun)}
      <Circle cx={24} cy={20} r={7.5} fill={GP.soilDark} {...O} />
      <Circle cx={22} cy={18} r={1} fill={GP.sunLight} /><Circle cx={26} cy={19} r={1} fill={GP.sunLight} /><Circle cx={24} cy={23} r={1} fill={GP.sunLight} />
    </G>
  ),
  blossom: () => (
    <G>
      {petals(24, 24, 5, 7, 9, 9, GP.roseLight)}
      <Circle cx={24} cy={24} r={5.5} fill={GP.sun} {...O} />
      <Circle cx={22.5} cy={22.5} r={1.5} fill={GP.sunLight} />
    </G>
  ),
  daisy: () => (
    <G>
      {petals(24, 24, 8, 4.6, 8, 10, GP.white)}
      <Circle cx={24} cy={24} r={6} fill={GP.sun} {...O} />
    </G>
  ),
  home: () => (
    <G>
      <Rect x={10} y={22} width={28} height={20} rx={2} fill={GP.cream} {...O} />
      <Path d="M5 24 L24 8 L43 24" fill={GP.terracotta} {...O} />
      <Path d="M8 23 L24 10 L40 23 L40 25 L24 12 L8 25Z" fill={GP.terracotta} {...O} />
      <Rect x={20} y={30} width={8} height={12} rx={1.5} fill={GP.forest} {...O} />
      <Rect x={30} y={27} width={6} height={6} rx={1} fill={GP.skyLight} {...O} strokeWidth={1.2} />
      <Path d="M33 27 V33 M30 30 H36" {...L(GP.ink, 1)} />
      <Path d="M31 14 V8 H35 V17" fill={GP.soil} {...O} />
      <Path d="M4 43 H44" {...L(GP.forest, 2.4)} />
    </G>
  ),
  basket: () => (
    <G>
      <Circle cx={17} cy={19} r={6} fill={GP.terracotta} {...O} />
      <Path d="M17 13 C17 11 19 10 20 10" {...L(GP.forest, 1.6)} />
      <Path d="M25 21 L34 7 L37 9 L29 22Z" fill={GP.sun} {...O} />
      <Path d="M33 7 C34 4 37 4 38 6" {...L(GP.forest, 1.8)} />
      <Path d="M28 21 C28 13 36 11 41 14 C38 19 33 22 28 21Z" fill={GP.lime} {...O} />
      <Path d="M6 22 H42 L37 42 H11Z" fill={GP.soil} {...O} />
      <Path d="M9 29 H39 M10 35 H38" {...L(GP.soilDark, 1.4)} />
      <Path d="M17 22 L18 42 M24 22 V42 M31 22 L30 42" {...L(GP.soilDark, 1.2)} />
      <Path d="M8 22 C10 10 38 10 40 22" {...L(GP.ink, 2)} />
    </G>
  ),
  care: () => (
    <G>
      <Path d="M24 25 C24 25 13 18 13 11 C13 7 17 5 20 6 C22 7 23 8 24 10 C25 8 26 7 28 6 C31 5 35 7 35 11 C35 18 24 25 24 25Z" fill={GP.rose} {...O} />
      <Path d="M17 10 C17 9 18 8 19 8" {...L(GP.white, 1.6)} />
      <Path d="M4 30 C10 28 15 30 19 33 L29 33 C31 33 31 36 29 36 L21 36 L30 37 L40 30 C42 29 44 31 43 33 L33 42 C31 43 29 44 26 44 L4 44Z" fill={GP.sun} {...O} />
      <Path d="M4 36 H9" {...L(GP.soil, 1.4)} />
    </G>
  ),
  calendar: () => (
    <G>
      <Rect x={7} y={10} width={34} height={32} rx={5} fill={GP.cream} {...O} />
      <Path d="M7 15 C7 12 9 10 12 10 H36 C39 10 41 12 41 15 V19 H7Z" fill={GP.terracotta} {...O} />
      <Path d="M15 6 V13 M33 6 V13" {...L(GP.ink, 2.6)} />
      {[0, 1, 2, 3].map(c => [0, 1, 2].map(r => (
        <Rect key={`${c}${r}`} x={12 + c * 7} y={23 + r * 6} width={4} height={3.4} rx={1} fill={c === 2 && r === 1 ? GP.forest : GP.limeLight} />
      )))}
    </G>
  ),
  clock: () => (
    <G>
      <Circle cx={24} cy={24} r={17} fill={GP.cream} {...O} />
      <Circle cx={24} cy={24} r={17} fill="none" stroke={GP.forest} strokeWidth={3} />
      <Path d="M24 14 V24 L31 28" {...L(GP.ink, 2.6)} />
      <Circle cx={24} cy={24} r={2} fill={GP.terracotta} />
      <Path d="M24 9.5 V11.5 M24 36.5 V38.5 M9.5 24 H11.5 M36.5 24 H38.5" {...L(GP.forest, 1.6)} />
    </G>
  ),
  pin: () => (
    <G>
      <Ellipse cx={24} cy={43} rx={8} ry={2.4} fill={GP.ink} opacity={0.18} />
      <Path d="M24 43 C24 43 10 29 10 19 C10 11 16 5 24 5 C32 5 38 11 38 19 C38 29 24 43 24 43Z" fill={GP.terracotta} {...O} />
      <Circle cx={24} cy={19} r={6} fill={GP.cream} {...O} />
      <Path d="M15 15 C16 12 18 10 21 9" {...L(GP.white, 1.8)} />
    </G>
  ),
  pushpin: () => (
    <G>
      <Path d="M24 30 L22 44" {...L(GP.ink, 2)} />
      <Path d="M15 8 H33 L30 18 C35 20 37 24 37 28 H11 C11 24 13 20 18 18Z" fill={GP.rose} {...O} />
      <Path d="M19 11 H23" {...L(GP.white, 1.8)} />
    </G>
  ),
  phone: () => (
    <G>
      <Rect x={13} y={5} width={22} height={38} rx={5} fill={GP.deep} {...O} />
      <Rect x={16} y={10} width={16} height={25} rx={2} fill={GP.limeLight} />
      <Path d="M20 39 H28" {...L(GP.lime, 2)} />
      <Path d="M19 17 C21 15 27 15 29 17 M21 21 C22.5 20 25.5 20 27 21" {...L(GP.forest, 1.6)} />
      <Circle cx={24} cy={25} r={1.6} fill={GP.forest} />
    </G>
  ),
  chat: () => (
    <G>
      <Path d="M8 10 H40 C42 10 43 11 43 13 V31 C43 33 42 34 40 34 H22 L13 42 V34 H8 C6 34 5 33 5 31 V13 C5 11 6 10 8 10Z" fill={GP.forest} {...O} />
      <Circle cx={16} cy={22} r={2.4} fill={GP.cream} /><Circle cx={24} cy={22} r={2.4} fill={GP.cream} /><Circle cx={32} cy={22} r={2.4} fill={GP.cream} />
    </G>
  ),
  camera: () => (
    <G>
      <Path d="M17 12 L20 8 H28 L31 12Z" fill={GP.deep} {...O} />
      <Rect x={5} y={12} width={38} height={27} rx={6} fill={GP.forest} {...O} />
      <Circle cx={24} cy={25} r={9} fill={GP.cream} {...O} />
      <Circle cx={24} cy={25} r={5.5} fill={GP.sky} {...O} />
      <Circle cx={22} cy={23} r={1.6} fill={GP.white} />
      <Rect x={34} y={16} width={5} height={3} rx={1} fill={GP.sun} />
    </G>
  ),
  celebrate: () => (
    <G>
      <Path d="M6 43 L17 15 L33 31Z" fill={GP.sun} {...O} />
      <Path d="M10 33 L23 39 M13 25 L28 34" {...L(GP.terracotta, 2)} />
      <Path d="M24 16 C26 11 31 12 30 7 M32 22 C37 19 40 23 43 19" {...L(GP.forest, 2)} />
      <Circle cx={37} cy={10} r={2} fill={GP.rose} /><Circle cx={42} cy={28} r={2} fill={GP.sky} />
      <Rect x={22} y={4} width={4} height={4} rx={1} fill={GP.lime} transform="rotate(20 24 6)" />
      <Rect x={39} y={36} width={4} height={4} rx={1} fill={GP.sun} transform="rotate(-20 41 38)" />
    </G>
  ),
  sparkle: () => (
    <G>
      <Path d="M20 6 C21 16 24 19 34 20 C24 21 21 24 20 34 C19 24 16 21 6 20 C16 19 19 16 20 6Z" fill={GP.sun} {...O} />
      <Path d="M36 28 C36.5 33 38 34.5 43 35 C38 35.5 36.5 37 36 42 C35.5 37 34 35.5 29 35 C34 34.5 35.5 33 36 28Z" fill={GP.lime} {...O} />
      <Circle cx={37} cy={10} r={2.4} fill={GP.rose} />
    </G>
  ),
  heart: () => (
    <G>
      <Path d="M24 41 C24 41 6 30 6 17 C6 11 10 7 16 7 C20 7 22 9 24 12 C26 9 28 7 32 7 C38 7 42 11 42 17 C42 30 24 41 24 41Z" fill={GP.forest} {...O} />
      <Path d="M24 41 C24 41 42 30 42 17 C42 11 38 7 32 7 C28 7 26 9 24 12Z" fill={GP.lime} opacity={0.55} />
      <Path d="M11 15 C11 13 13 11 15 11" {...L(GP.white, 2)} />
    </G>
  ),
  search: () => (
    <G>
      <Path d="M29 29 L41 41" {...L(GP.ink, 7)} />
      <Path d="M29 29 L41 41" {...L(GP.soil, 4)} />
      <Circle cx={20} cy={20} r={13} fill={GP.skyLight} {...O} />
      <Circle cx={20} cy={20} r={13} fill="none" stroke={GP.forest} strokeWidth={3.4} />
      <Path d="M13 17 C14 14 16 12 19 12" {...L(GP.white, 2.2)} />
    </G>
  ),
  offline: () => (
    <G>
      <Path d="M13 36 C7 36 4 32 4 28 C4 23 8 20 12 20 C13 13 19 9 25 9 C32 9 37 14 38 20 C42 20 45 24 45 28 C45 32 42 36 37 36Z" fill={GP.skyLight} {...O} />
      <Path d="M18 23 L30 35 M30 23 L18 35" {...L(GP.terracotta, 3)} />
    </G>
  ),
  box: () => (
    <G>
      <Path d="M24 6 L42 14 V34 L24 43 L6 34 V14Z" fill={GP.soil} {...O} />
      <Path d="M6 14 L24 22 L42 14 M24 22 V43" fill="none" {...O} />
      <Path d="M24 22 L42 14 V34 L24 43Z" fill={GP.soilDark} opacity={0.35} />
      <Path d="M15 10 L33 18 V25" {...L(GP.sunLight, 3)} />
    </G>
  ),
  truck: () => (
    <G>
      <Rect x={4} y={12} width={25} height={21} rx={3} fill={GP.forest} {...O} />
      <Path d="M29 18 H37 L44 26 V33 H29Z" fill={GP.lime} {...O} />
      <Path d="M32 21 H36 L40 26 H32Z" fill={GP.skyLight} {...O} strokeWidth={1.2} />
      <Circle cx={13} cy={35} r={4.5} fill={GP.ink} /><Circle cx={13} cy={35} r={1.8} fill={GP.cream} />
      <Circle cx={36} cy={35} r={4.5} fill={GP.ink} /><Circle cx={36} cy={35} r={1.8} fill={GP.cream} />
      <Path d="M9 19 C11 17 13 17 15 19 C17 21 19 21 21 19" {...L(GP.limeLight, 1.8)} />
    </G>
  ),
  lock: () => (
    <G>
      <Path d="M15 22 V15 C15 10 19 6 24 6 C29 6 33 10 33 15 V22" {...L(GP.ink, 4.4)} />
      <Path d="M15 22 V15 C15 10 19 6 24 6 C29 6 33 10 33 15 V22" {...L(GP.deep, 2.2)} />
      <Rect x={9} y={21} width={30} height={22} rx={5} fill={GP.sun} {...O} />
      <Circle cx={24} cy={30} r={3} fill={GP.ink} />
      <Path d="M24 31 V37" {...L(GP.ink, 2.6)} />
    </G>
  ),
  ticket: () => (
    <G>
      <Path d="M6 14 H42 V20 C39 20 37 22 37 24 C37 26 39 28 42 28 V34 H6 V28 C9 28 11 26 11 24 C11 22 9 20 6 20Z" fill={GP.rose} {...O} transform="rotate(-10 24 24)" />
      <Path d="M30 14 V34" stroke={GP.white} strokeWidth={1.6} strokeDasharray="2 2.4" transform="rotate(-10 24 24)" />
      <Path d="M14 21 H24 M14 26 H21" {...L(GP.white, 2)} transform="rotate(-10 24 24)" />
    </G>
  ),
  person: () => (
    <G>
      <Path d="M8 43 C8 33 15 28 24 28 C33 28 40 33 40 43Z" fill={GP.forest} {...O} />
      <Circle cx={24} cy={16} r={9} fill={GP.sunLight} {...O} />
      <Path d="M15 15 C16 9 20 6 25 7 C30 7 33 11 33 15 C29 13 22 13 15 15Z" fill={GP.soilDark} {...O} strokeWidth={1.2} />
    </G>
  ),
  people: () => (
    <G>
      <Path d="M22 42 C22 34 27 30 34 30 C41 30 46 34 46 42Z" fill={GP.lime} {...O} />
      <Circle cx={34} cy={21} r={7} fill={GP.sunLight} {...O} />
      <Path d="M2 43 C2 33 8 28 17 28 C26 28 32 33 32 43Z" fill={GP.forest} {...O} />
      <Circle cx={17} cy={17} r={8.5} fill={GP.sunLight} {...O} />
      <Path d="M9 16 C10 10 14 8 18 8 C22 8 25 11 25 15 C21 13 15 13 9 16Z" fill={GP.soilDark} {...O} strokeWidth={1.2} />
    </G>
  ),
  farmer: () => (
    <G>
      <Path d="M8 44 C8 34 15 30 24 30 C33 30 40 34 40 44Z" fill={GP.forest} {...O} />
      <Path d="M19 30 L24 37 L29 30" {...L(GP.cream, 2)} />
      <Circle cx={24} cy={20} r={8.5} fill={GP.sunLight} {...O} />
      <Ellipse cx={24} cy={13} rx={17} ry={3.6} fill={GP.sun} {...O} />
      <Path d="M15 13 C15 6 19 4 24 4 C29 4 33 6 33 13Z" fill={GP.sun} {...O} />
      <Path d="M15.5 11 H32.5" {...L(GP.terracotta, 2.2)} />
      <Path d="M21 23 C22.5 24.5 25.5 24.5 27 23" {...L(GP.ink, 1.4)} />
    </G>
  ),
  hello: () => (
    <G>
      <Path d="M17 40 C11 36 9 30 9 24 L9 19 C9 17 12 17 12 19 V25 L13 10 C13 8 16 8 16 10 L17 22 L18 7 C18 5 21 5 21 7 L22 22 L24 9 C24 7 27 7 27 9 L27 23 L30 14 C31 12 34 13 33 15 L31 30 C30 36 26 41 17 40Z" fill={GP.sunLight} {...O} />
      <Path d="M36 7 C39 9 41 12 41 16 M39 4 C43 7 45 11 45 16" {...L(GP.forest, 2)} />
    </G>
  ),
  raiseHand: () => (
    <G>
      <Path d="M9 44 C9 36 14 31 22 31 C27 31 30 33 32 36 L33 44Z" fill={GP.forest} {...O} />
      <Circle cx={22} cy={22} r={7.5} fill={GP.sunLight} {...O} />
      <Path d="M30 30 L34 14" {...L(GP.ink, 6)} />
      <Path d="M30 30 L34 14" {...L(GP.forest, 3.4)} />
      <Path d="M31 12 C30 8 31 4 34 4 C37 4 39 6 38 10 L37 14 H32Z" fill={GP.sunLight} {...O} />
    </G>
  ),
  book: () => (
    <G>
      <Path d="M24 13 C19 9 11 9 5 11 V39 C11 37 19 37 24 41Z" fill={GP.cream} {...O} />
      <Path d="M24 13 C29 9 37 9 43 11 V39 C37 37 29 37 24 41Z" fill={GP.cream} {...O} />
      <Path d="M24 13 V41" {...L(GP.forest, 2)} />
      <Path d="M9 17 C13 16 17 16 20 18 M9 23 C13 22 17 22 20 24 M28 18 C31 16 35 16 39 17 M28 24 C31 22 35 22 39 23" {...L(GP.lime, 1.8)} />
      <Path d="M30 30 C30 27 34 26 36 28 C35 31 33 32 30 30Z" fill={GP.forest} />
    </G>
  ),
  news: () => (
    <G>
      <Rect x={9} y={7} width={30} height={35} rx={3} fill={GP.cream} {...O} />
      <Path d="M5 15 V38 C5 40 7 42 9 42" fill="none" {...O} />
      <Rect x={14} y={12} width={20} height={5} rx={1.5} fill={GP.forest} />
      <Rect x={14} y={21} width={9} height={9} rx={1.5} fill={GP.lime} />
      <Path d="M26 22 H34 M26 26 H34 M14 34 H34 M14 37.5 H28" {...L(GP.ink, 1.4)} />
    </G>
  ),
  sun: () => (
    <G>
      {Array.from({ length: 8 }, (_, i) => (
        <Path key={i} d="M24 3 V9" {...L(GP.terracotta, 3)} transform={`rotate(${i * 45} 24 24)`} />
      ))}
      <Circle cx={24} cy={24} r={11} fill={GP.sun} {...O} />
      <Path d="M18 21 C19 18 21 16 24 16" {...L(GP.sunLight, 2.2)} />
    </G>
  ),
  weather: () => (
    <G>
      <Circle cx={31} cy={15} r={8} fill={GP.sun} {...O} />
      <Path d="M31 3 V5 M41 6 L40 7.5 M44 15 H42" {...L(GP.terracotta, 2.2)} />
      <Path d="M12 33 C7 33 4 30 4 26 C4 22 7 19 11 19 C12 13 17 10 22 10 C28 10 32 14 33 19 C37 19 40 22 40 26 C40 30 37 33 33 33Z" fill={GP.white} {...O} />
      <Path d="M13 38 L11 43 M22 38 L20 43 M31 38 L29 43" {...L(GP.sky, 2.6)} />
    </G>
  ),
  drop: () => (
    <G>
      <Path d="M24 5 C24 5 37 20 37 29 C37 36 31 42 24 42 C17 42 11 36 11 29 C11 20 24 5 24 5Z" fill={GP.sky} {...O} />
      <Path d="M17 30 C17 34 19 36 22 37" {...L(GP.white, 2.4)} />
    </G>
  ),
  star: () => (
    <G>
      <Path d="M24 5 L29.5 17 L42.5 18.5 L32.8 27.4 L35.6 40.2 L24 33.6 L12.4 40.2 L15.2 27.4 L5.5 18.5 L18.5 17Z" fill={GP.sun} {...O} />
      <Path d="M24 11 L27 18" {...L(GP.sunLight, 2)} />
    </G>
  ),
  medal: () => (
    <G>
      <Path d="M14 4 H22 L27 18 H19Z" fill={GP.forest} {...O} />
      <Path d="M34 4 H26 L21 18 H29Z" fill={GP.lime} {...O} />
      <Circle cx={24} cy={30} r={12} fill={GP.sun} {...O} />
      <Circle cx={24} cy={30} r={8} fill="none" stroke={GP.terracotta} strokeWidth={1.6} />
      <Path d="M24 25 L25.8 28.6 L29.6 29 L26.8 31.6 L27.6 35.4 L24 33.4 L20.4 35.4 L21.2 31.6 L18.4 29 L22.2 28.6Z" fill={GP.terracotta} />
    </G>
  ),
  check: () => (
    <G>
      <Circle cx={24} cy={24} r={18} fill={GP.forest} {...O} />
      <Path d="M15 24.5 L21.5 31 L33.5 18" {...L(GP.white, 4)} />
    </G>
  ),
  cart: () => (
    <G>
      <Path d="M4 8 H10 L15 32 H38" {...L(GP.ink, 2.8)} />
      <Path d="M11 13 H42 L38 27 H14Z" fill={GP.lime} {...O} />
      <Path d="M18 13 L19 27 M25 13 V27 M32 13 L31 27" {...L(GP.forest, 1.4)} />
      <Circle cx={18} cy={39} r={3.4} fill={GP.forest} {...O} />
      <Circle cx={34} cy={39} r={3.4} fill={GP.forest} {...O} />
    </G>
  ),
  jar: () => (
    <G>
      <Rect x={17} y={4} width={14} height={7} rx={2} fill={GP.forest} {...O} />
      <Path d="M18 11 H30 V15 C36 17 38 22 38 27 V38 C38 41 36 43 33 43 H15 C12 43 10 41 10 38 V27 C10 22 12 17 18 15Z" fill={GP.sun} {...O} />
      <Path d="M10.5 26 C18 23 30 29 37.5 26 V38 C37.5 41 36 43 33 43 H15 C12 43 10.5 41 10.5 38Z" fill={GP.terracotta} opacity={0.45} />
      <Path d="M15 22 V34" {...L(GP.sunLight, 2.4)} />
    </G>
  ),
  honey: () => (
    <G>
      <Path d="M30 4 L22 20" {...L(GP.soil, 2.6)} />
      <Ellipse cx={21} cy={22} rx={4} ry={2.4} fill={GP.soil} {...O} transform="rotate(-60 21 22)" />
      <Path d="M10 18 H38 C38 18 41 24 41 31 C41 39 34 43 24 43 C14 43 7 39 7 31 C7 24 10 18 10 18Z" fill={GP.sun} {...O} />
      <Path d="M8 22 C14 25 18 21 24 24 C30 27 34 22 40 24" fill="none" {...O} />
      <Path d="M12 30 C12 35 15 38 19 39" {...L(GP.sunLight, 2.2)} />
      <Rect x={8} y={14} width={32} height={5} rx={2.4} fill={GP.soil} {...O} />
    </G>
  ),
  mango: () => (
    <G>
      <Path d="M24 10 C34 9 41 17 40 27 C39 37 30 43 21 42 C12 41 7 34 9 26 C10 19 15 11 24 10Z" fill={GP.sun} {...O} />
      <Path d="M24 10 C34 9 41 17 40 27 C39 33 35 38 30 40 C36 33 36 18 24 10Z" fill={GP.terracotta} opacity={0.55} />
      <Path d="M24 10 C24 7 25 5 27 4" {...L(GP.soilDark, 2)} />
      <Path d="M26 7 C30 2 37 3 40 7 C36 10 30 10 26 7Z" fill={GP.forest} {...O} />
      <Path d="M15 22 C15 19 17 16 20 15" {...L(GP.sunLight, 2.4)} />
    </G>
  ),
  worm: () => (
    <G>
      <Ellipse cx={24} cy={40} rx={18} ry={4} fill={GP.soil} {...O} />
      <Path d="M8 34 C8 26 16 26 18 32 C20 38 28 38 30 30 C31 25 35 22 39 24" {...L(GP.ink, 8)} />
      <Path d="M8 34 C8 26 16 26 18 32 C20 38 28 38 30 30 C31 25 35 22 39 24" {...L(GP.roseLight, 5)} />
      <Path d="M13 28.5 V31 M17 30 L15.5 32.5 M25 35 L24 37.5 M29 32 L27 33" {...L(GP.rose, 1.2)} />
      <Circle cx={38.5} cy={23.5} r={1.1} fill={GP.ink} />
    </G>
  ),
  compass: () => (
    <G>
      <Circle cx={24} cy={24} r={18} fill={GP.cream} {...O} />
      <Circle cx={24} cy={24} r={18} fill="none" stroke={GP.forest} strokeWidth={3} />
      <Path d="M24 11 L29 24 L24 37 L19 24Z" fill={GP.cream} {...O} />
      <Path d="M24 11 L29 24 H19Z" fill={GP.terracotta} {...O} />
      <Circle cx={24} cy={24} r={2} fill={GP.ink} />
    </G>
  ),
  landscape: () => (
    <G>
      <Rect x={4} y={7} width={40} height={34} rx={7} fill={GP.skyLight} {...O} />
      <Circle cx={33} cy={16} r={4.5} fill={GP.sun} {...O} strokeWidth={1.2} />
      <Path d="M4.8 33 L16 19 L25 29 L30 24 L43.2 36 V34 C43.2 38 41 40.2 37 40.2 H11 C7 40.2 4.8 38 4.8 34Z" fill={GP.forest} {...O} />
      <Path d="M4.8 36 C14 31 30 31 43.2 37 V34 C43.2 38 41 40.2 37 40.2 H11 C7 40.2 4.8 38 4.8 34Z" fill={GP.lime} />
      <Path d="M16 19 L19 23 L16.5 22.5 L14 24Z" fill={GP.white} />
    </G>
  ),
  globe: () => (
    <G>
      <Circle cx={24} cy={24} r={18} fill={GP.sky} {...O} />
      <Path d="M12 14 C16 12 20 15 19 19 C18 23 22 24 21 28 C20 31 15 31 14 27 C13 23 9 21 12 14Z" fill={GP.lime} {...O} strokeWidth={1.2} />
      <Path d="M27 9 C31 9 34 12 33 15 C32 18 28 17 27 20 C26 23 31 25 34 24 C38 23 41 27 40 31 C37 37 31 40 28 38 C26 36 29 32 27 30 C25 28 25 24 24 21 C23 17 24 10 27 9Z" fill={GP.forest} {...O} strokeWidth={1.2} />
      <Path d="M12 16 C13 13 15 11 17 10" {...L(GP.white, 1.6)} />
    </G>
  ),
  tools: () => (
    <G>
      <Path d="M10 38 L28 20" {...L(GP.ink, 7)} />
      <Path d="M10 38 L28 20" {...L(GP.soil, 4)} />
      <Path d="M27 21 C24 17 25 11 30 8 C32 7 34 7 36 7 L31 12 L32 16 L36 17 L41 12 C41 14 41 16 40 18 C37 23 31 24 27 21Z" fill={GP.sky} {...O} />
    </G>
  ),
  india: () => (
    <G>
      <Rect x={4} y={10} width={40} height={28} rx={5} fill={GP.white} {...O} />
      <Path d="M4.8 19.3 V15 C4.8 12.5 6.5 10.8 9 10.8 H39 C41.5 10.8 43.2 12.5 43.2 15 V19.3Z" fill="#FF9933" />
      <Path d="M4.8 28.7 H43.2 V33 C43.2 35.5 41.5 37.2 39 37.2 H9 C6.5 37.2 4.8 35.5 4.8 33Z" fill="#138808" />
      <Circle cx={24} cy={24} r={3.6} fill="none" stroke="#000080" strokeWidth={1.2} />
      <Circle cx={24} cy={24} r={0.9} fill="#000080" />
      <Rect x={4} y={10} width={40} height={28} rx={5} fill="none" {...O} />
    </G>
  ),
  hourglass: () => (
    <G>
      <Rect x={10} y={4} width={28} height={5} rx={2} fill={GP.soil} {...O} />
      <Rect x={10} y={39} width={28} height={5} rx={2} fill={GP.soil} {...O} />
      <Path d="M14 9 H34 C34 17 27 20 27 24 C27 28 34 31 34 39 H14 C14 31 21 28 21 24 C21 20 14 17 14 9Z" fill={GP.skyLight} {...O} />
      <Path d="M17 37 C18 33 22 31 24 31 C26 31 30 33 31 37Z M19 15 H29 C28 18 25 20 24 22 C23 20 20 18 19 15Z" fill={GP.sun} />
    </G>
  ),
  mic: () => (
    <G>
      <Rect x={17} y={4} width={14} height={24} rx={7} fill={GP.forest} {...O} />
      <Path d="M21 10 V18" {...L(GP.lime, 2.2)} />
      <Path d="M11 22 C11 30 17 35 24 35 C31 35 37 30 37 22" {...L(GP.ink, 2.6)} />
      <Path d="M24 35 V43 M17 43 H31" {...L(GP.ink, 2.6)} />
    </G>
  ),

  // ── Animals (facing left) ───────────────────────────────────────────────
  cow: () => (
    <G>
      <Path d="M36 22 C40 22 42 25 42 29" {...L(GP.ink, 1.6)} />
      <Path d="M42 29 C43 31 41 33 40 31" fill={GP.soilDark} {...O} strokeWidth={1.2} />
      <Rect x={15} y={32} width={4} height={10} rx={1.6} fill={GP.cream} {...O} />
      <Rect x={33} y={32} width={4} height={10} rx={1.6} fill={GP.cream} {...O} />
      <Path d="M12 21 C12 18 15 17 18 17 H25 C26 14 30 13 32 16 C35 16 38 19 38 24 C38 30 35 34 30 34 H17 C13 34 12 30 12 26Z" fill={GP.cream} {...O} />
      <Path d="M20 17 C22 21 26 22 28 18 M30 26 C32 24 35 25 36 28 C35 31 32 31 30 29Z" fill={GP.soil} />
      <Rect x={19} y={33} width={4} height={9} rx={1.6} fill={GP.cream} {...O} />
      <Rect x={29} y={33} width={4} height={9} rx={1.6} fill={GP.cream} {...O} />
      <Path d="M8 9 C7 6 9 4 10 5 M15 9 C16 6 14 4 13 5" {...L(GP.soilDark, 2)} />
      <Path d="M6 15 C6 11 8 9 11.5 9 C15 9 17 11 17 15 L16 22 C16 25 14 27 11.5 27 C9 27 7 25 7 22Z" fill={GP.cream} {...O} />
      <Path d="M4 12 C2 12 2 15 5 15.5 M19 12 C21 12 21 15 18 15.5" fill={GP.cream} {...O} strokeWidth={1.2} />
      <Ellipse cx={11.5} cy={23.5} rx={4.5} ry={3.4} fill={GP.roseLight} {...O} strokeWidth={1.2} />
      <Circle cx={10} cy={23.5} r={0.7} fill={GP.ink} /><Circle cx={13} cy={23.5} r={0.7} fill={GP.ink} />
      <Circle cx={9.3} cy={15.5} r={1.1} fill={GP.ink} /><Circle cx={13.7} cy={15.5} r={1.1} fill={GP.ink} />
      <Path d="M15 34 V42 M25 34" stroke="none" />
    </G>
  ),
  goat: () => (
    <G>
      <Rect x={18} y={31} width={3.4} height={11} rx={1.4} fill={GP.white} {...O} />
      <Rect x={33} y={31} width={3.4} height={11} rx={1.4} fill={GP.white} {...O} />
      <Path d="M15 22 C16 19 19 18 22 18 H34 C38 18 41 21 41 25 C41 30 38 33 34 33 H21 C17 33 15 30 15 26Z" fill={GP.white} {...O} />
      <Path d="M40 21 L44 17" {...L(GP.ink, 2)} />
      <Rect x={22} y={31} width={3.4} height={11} rx={1.4} fill={GP.white} {...O} />
      <Rect x={29} y={31} width={3.4} height={11} rx={1.4} fill={GP.white} {...O} />
      <Path d="M12 8 C14 3 20 3 21 8" {...L(GP.soilDark, 2.4)} />
      <Path d="M9 12 C9 9 12 8 15 8 C18 8 20 10 20 13 L18 22 C17 25 15 26 13 26 C10 26 8 24 8 21Z" fill={GP.white} {...O} />
      <Path d="M19 13 C22 13 24 15 23 17 C21 17 19 16 19 13Z" fill={GP.white} {...O} strokeWidth={1.2} />
      <Path d="M11 26 C11 30 13 31 14 32 C15 30 15 28 15 26" fill={GP.limeLight} {...O} strokeWidth={1.2} />
      <Circle cx={13} cy={14} r={1.2} fill={GP.ink} />
      <Circle cx={9.5} cy={20.5} r={0.7} fill={GP.ink} />
    </G>
  ),
  hen: () => (
    <G>
      <Path d="M22 39 V44 H19 M28 39 V44 H25" {...L(GP.sun, 2)} />
      <Path d="M30 14 C34 8 41 8 44 13 C40 13 39 16 41 20 C38 19 36 20 36 23" fill={GP.forest} {...O} />
      <Path d="M30 13 C35 10 39 12 40 16 C37 15 35 17 36 21" fill={GP.terracotta} {...O} />
      <Path d="M8 22 C8 17 11 13 15 13 C19 13 21 16 22 19 C27 19 36 18 39 25 C41 33 35 40 25 40 C15 40 9 34 9 27Z" fill={GP.white} {...O} />
      <Path d="M22 26 C25 30 31 31 35 28 C34 33 28 35 24 32 C22 31 21 28 22 26Z" fill={GP.cream} {...O} strokeWidth={1.2} />
      <Path d="M11 13 C11 9 13 8 14 10 C15 7 18 8 17 11 C19 10 20 13 18 14" fill={GP.rose} {...O} strokeWidth={1.2} />
      <Path d="M8 18 L3 20 L8 22Z" fill={GP.sun} {...O} strokeWidth={1.2} />
      <Path d="M9 23 C8 26 10 27 11 25" fill={GP.rose} {...O} strokeWidth={1} />
      <Circle cx={13} cy={17.5} r={1.2} fill={GP.ink} />
    </G>
  ),
  peacock: () => (
    <G>
      <Path d="M27 28 C20 12 26 2 36 4 C46 6 47 20 40 30Z" fill={GP.forest} {...O} />
      {[[33, 10], [40, 11], [29, 17], [37, 18], [43, 20], [34, 25]].map(([x, y], i) => (
        <G key={i}>
          <Circle cx={x} cy={y} r={2.8} fill={GP.sun} />
          <Circle cx={x} cy={y} r={1.6} fill={GP.sky} />
          <Circle cx={x} cy={y} r={0.7} fill={GP.deep} />
        </G>
      ))}
      <Path d="M24 40 V44 M29 40 V44" {...L(GP.soil, 2)} />
      <Path d="M18 30 C18 24 22 22 28 24 C35 27 37 34 33 38 C30 41 22 41 19 38 C17 36 18 33 18 30Z" fill={GP.sky} {...O} />
      <Path d="M18 31 C16 26 15 19 15 15 C15 11 13 10 11 11" {...L(GP.ink, 5.6)} />
      <Path d="M18 31 C16 26 15 19 15 15 C15 11 13 10 11 11" {...L(GP.sky, 3.4)} />
      <Circle cx={11.5} cy={12} r={3.6} fill={GP.sky} {...O} />
      <Path d="M8 12 L5 13.5 L8 14Z" fill={GP.sun} {...O} strokeWidth={1} />
      <Path d="M11 8 L10 4 M12.5 8 L13 4 M14 8.5 L16 5" {...L(GP.deep, 1.2)} />
      <Circle cx={10} cy={4} r={1} fill={GP.sky} /><Circle cx={13} cy={4} r={1} fill={GP.sky} /><Circle cx={16} cy={5} r={1} fill={GP.sky} />
      <Circle cx={11} cy={11.5} r={0.9} fill={GP.ink} />
    </G>
  ),
  rabbit: () => (
    <G>
      <Path d="M17 4 C14 4 13 9 14 14 L17 17 C19 12 20 4 17 4Z" fill={GP.cream} {...O} />
      <Path d="M17 7 C16 9 16 12 16.5 14" {...L(GP.roseLight, 1.6)} />
      <Path d="M23 5 C20 5 19 10 19 15 L22 17 C24 12 26 5 23 5Z" fill={GP.cream} {...O} />
      <Path d="M18 26 C18 20 24 18 31 19 C38 20 42 25 42 31 C42 37 37 40 31 40 H22 C18 40 17 37 18 34Z" fill={GP.cream} {...O} />
      <Circle cx={42} cy={30} r={3.4} fill={GP.white} {...O} />
      <Path d="M24 40 C21 40 19 41 19 42 H27 M33 40 C33 42 35 42 38 42" fill={GP.cream} {...O} strokeWidth={1.2} />
      <Path d="M8 21 C8 16 12 14 16 14 C21 14 24 17 24 22 C24 27 20 29 16 29 C11 29 8 26 8 21Z" fill={GP.cream} {...O} />
      <Circle cx={13.5} cy={20} r={1.2} fill={GP.ink} />
      <Path d="M8.5 23 L9.5 24 L10.2 22.6Z" fill={GP.rose} />
      <Circle cx={15} cy={24} r={1.6} fill={GP.roseLight} />
    </G>
  ),
  butterfly: () => (
    <G>
      <Path d="M24 22 C19 10 9 6 5 10 C2 14 7 22 15 23 C8 25 7 33 11 36 C15 39 21 33 24 27" fill={GP.sun} {...O} />
      <Path d="M24 22 C29 10 39 6 43 10 C46 14 41 22 33 23 C40 25 41 33 37 36 C33 39 27 33 24 27" fill={GP.terracotta} {...O} />
      <Circle cx={12} cy={14} r={2.4} fill={GP.cream} /><Circle cx={36} cy={14} r={2.4} fill={GP.cream} />
      <Circle cx={14} cy={31} r={1.8} fill={GP.cream} /><Circle cx={34} cy={31} r={1.8} fill={GP.cream} />
      <Rect x={22.4} y={16} width={3.2} height={18} rx={1.6} fill={GP.ink} />
      <Path d="M23.5 17 C22 12 20 10 18 9 M24.5 17 C26 12 28 10 30 9" {...L(GP.ink, 1.3)} />
    </G>
  ),
  bird: () => (
    <G>
      <Path d="M30 30 L42 24 L40 30 L44 33Z" fill={GP.forest} {...O} />
      <Path d="M8 22 C8 15 13 11 19 11 C25 11 28 15 29 19 C33 20 36 24 35 29 C34 35 27 38 20 37 C12 36 8 30 8 22Z" fill={GP.sky} {...O} />
      <Path d="M17 27 C21 22 28 21 33 24 C30 30 23 32 17 27Z" fill={GP.forest} {...O} strokeWidth={1.2} />
      <Path d="M8 19 L2 21 L8 23Z" fill={GP.sun} {...O} strokeWidth={1.2} />
      <Path d="M11 27 C14 31 18 33 22 33" {...L(GP.skyLight, 2)} />
      <Circle cx={14} cy={18} r={1.4} fill={GP.ink} />
    </G>
  ),
  parrot: () => (
    <G>
      <Path d="M28 34 L33 46 L28 44 L26 36Z" fill={GP.forest} {...O} />
      <Path d="M14 16 C14 9 19 5 25 5 C31 5 34 10 34 16 C35 24 33 33 26 37 C20 38 16 34 15 28Z" fill={GP.lime} {...O} />
      <Path d="M22 20 C26 18 32 20 33 26 C32 32 28 35 24 34 C21 30 20 24 22 20Z" fill={GP.forest} {...O} strokeWidth={1.2} />
      <Path d="M14 13 C10 13 7 16 8 21 C10 19 12 18 14 19Z" fill={GP.terracotta} {...O} />
      <Circle cx={21} cy={12} r={3} fill={GP.white} {...O} strokeWidth={1.2} />
      <Circle cx={21} cy={12} r={1.3} fill={GP.ink} />
      <Path d="M20 42 H36" {...L(GP.soil, 3)} />
    </G>
  ),
} satisfies Record<string, () => React.ReactElement>;

export type GlyphName = keyof typeof ART;
export const GLYPH_NAMES = Object.keys(ART) as GlyphName[];

interface Props {
  name: GlyphName;
  size?: number;
  /** soft rounded tile behind the glyph */
  tile?: string;
  style?: StyleProp<ViewStyle>;
  /** mirror horizontally (animals face left by default) */
  flip?: boolean;
}

/** One BHUMAATHA glyph. With `tile`, it sits on a soft rounded square of that colour. */
export const Glyph: React.FC<Props> = ({ name, size = 24, tile, style, flip }) => {
  const art = (
    <Svg width={size} height={size} viewBox="0 0 48 48" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      {(ART[name] ?? ART.sprout)()}
    </Svg>
  );
  if (!tile) return style ? <View style={style}>{art}</View> : art;
  const box = Math.round(size * 1.6);
  return (
    <View style={[{ width: box, height: box, borderRadius: box * 0.34, backgroundColor: tile, alignItems: 'center', justifyContent: 'center' }, style]}>
      {art}
    </View>
  );
};

/** A line of text led by a glyph, e.g. a time, place or phone number. Font size sets the glyph size. */
export const GlyphText: React.FC<TextProps & { name: GlyphName; style?: StyleProp<TextStyle>; gap?: number; containerStyle?: StyleProp<ViewStyle> }> = ({ name, style, gap = 6, containerStyle, children, ...rest }) => {
  const fs = (StyleSheet.flatten(style)?.fontSize as number | undefined) ?? 14;
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, containerStyle]}>
      <Glyph name={name} size={Math.round(fs * 1.25)} />
      <Text style={[style, { flexShrink: 1 }]} {...rest}>{children}</Text>
    </View>
  );
};
