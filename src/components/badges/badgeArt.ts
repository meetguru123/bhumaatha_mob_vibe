// Badge artwork: a medal drawn from a few choices (shape, metal, colour, symbol).
// Pure geometry, shared by the admin (web SVG) and the app (react-native-svg).
// Keep the web and mobile copies of this file identical.

import {
  mdiAccountGroup, mdiBarley, mdiBee, mdiBicycle, mdiBird, mdiBookOpenVariant, mdiButterfly, mdiCamera, mdiCampfire,
  mdiCarrot, mdiChefHat, mdiCompost, mdiCow, mdiCrown, mdiEarth, mdiFire, mdiFish, mdiFlower, mdiFlowerPollen,
  mdiFlowerTulip, mdiForest, mdiFruitCherries, mdiHandHeart, mdiHandshake, mdiHeart, mdiHomeHeart, mdiImageFilterHdr,
  mdiLadybug, mdiLeaf, mdiLightningBolt, mdiMedal, mdiMicrophone, mdiMushroom, mdiPaw, mdiPineTree, mdiRecycle,
  mdiSchool, mdiSeed, mdiShieldStar, mdiShovel, mdiSolarPower, mdiSprinkler, mdiSprout, mdiStar, mdiTractor, mdiTree,
  mdiTrophy, mdiWater, mdiWeatherPouring, mdiWhiteBalanceSunny,
} from '@mdi/js';

export type BadgeShape = 'medal' | 'rosette' | 'shield' | 'hexagon' | 'star' | 'laurel';
export type BadgeFinish = 'bronze' | 'silver' | 'gold';
export type BadgeFace = 'green' | 'emerald' | 'teal' | 'blue' | 'purple' | 'amber' | 'orange' | 'rose' | 'slate';

export interface BadgeDesign {
  shape?: string | null;
  finish?: string | null;
  color?: string | null;
  symbol?: string | null;
}

export const BADGE_SHAPES: { key: BadgeShape; label: string }[] = [
  { key: 'medal', label: 'Medal' },
  { key: 'rosette', label: 'Rosette' },
  { key: 'shield', label: 'Shield' },
  { key: 'hexagon', label: 'Hexagon' },
  { key: 'star', label: 'Star burst' },
  { key: 'laurel', label: 'Laurel wreath' },
];

export const BADGE_FINISHES: { key: BadgeFinish; label: string; stops: [string, string, string] }[] = [
  { key: 'bronze', label: 'Bronze', stops: ['#F6D2AE', '#C17F4A', '#6E3B1C'] },
  { key: 'silver', label: 'Silver', stops: ['#FFFFFF', '#C3CAD3', '#646C77'] },
  { key: 'gold', label: 'Gold', stops: ['#FFF4B8', '#E6B32E', '#8C5F05'] },
];

export const BADGE_FACES: Record<BadgeFace, [string, string]> = {
  green: ['#5EE08F', '#14733A'],
  emerald: ['#3ED6A0', '#05543F'],
  teal: ['#3ED9C6', '#0C6560'],
  blue: ['#6AAEFF', '#1A43B8'],
  purple: ['#C98DFF', '#5E1B99'],
  amber: ['#FFD95A', '#A8500A'],
  orange: ['#FFB36B', '#B23A0C'],
  rose: ['#FF9CAE', '#A8103A'],
  slate: ['#C9D3E0', '#2C3A4F'],
};

export const BADGE_SYMBOLS: { key: string; label: string; path: string }[] = [
  { key: 'leaf', label: 'Leaf', path: mdiLeaf },
  { key: 'sprout', label: 'Sprout', path: mdiSprout },
  { key: 'seed', label: 'Seed', path: mdiSeed },
  { key: 'tree', label: 'Tree', path: mdiTree },
  { key: 'pine', label: 'Pine', path: mdiPineTree },
  { key: 'forest', label: 'Forest', path: mdiForest },
  { key: 'water', label: 'Water drop', path: mdiWater },
  { key: 'rain', label: 'Rain', path: mdiWeatherPouring },
  { key: 'sprinkler', label: 'Irrigation', path: mdiSprinkler },
  { key: 'sun', label: 'Sun', path: mdiWhiteBalanceSunny },
  { key: 'solar', label: 'Solar', path: mdiSolarPower },
  { key: 'earth', label: 'Earth', path: mdiEarth },
  { key: 'mountain', label: 'Hills', path: mdiImageFilterHdr },
  { key: 'bee', label: 'Bee', path: mdiBee },
  { key: 'butterfly', label: 'Butterfly', path: mdiButterfly },
  { key: 'ladybug', label: 'Ladybird', path: mdiLadybug },
  { key: 'bird', label: 'Bird', path: mdiBird },
  { key: 'cow', label: 'Cow', path: mdiCow },
  { key: 'fish', label: 'Fish', path: mdiFish },
  { key: 'paw', label: 'Animals', path: mdiPaw },
  { key: 'flower', label: 'Flower', path: mdiFlower },
  { key: 'tulip', label: 'Tulip', path: mdiFlowerTulip },
  { key: 'pollen', label: 'Pollinator', path: mdiFlowerPollen },
  { key: 'barley', label: 'Grain', path: mdiBarley },
  { key: 'carrot', label: 'Vegetable', path: mdiCarrot },
  { key: 'fruit', label: 'Fruit', path: mdiFruitCherries },
  { key: 'mushroom', label: 'Mushroom', path: mdiMushroom },
  { key: 'compost', label: 'Compost', path: mdiCompost },
  { key: 'recycle', label: 'Recycle', path: mdiRecycle },
  { key: 'shovel', label: 'Shovel', path: mdiShovel },
  { key: 'tractor', label: 'Tractor', path: mdiTractor },
  { key: 'chef', label: 'Cook', path: mdiChefHat },
  { key: 'hand-heart', label: 'Care', path: mdiHandHeart },
  { key: 'handshake', label: 'Together', path: mdiHandshake },
  { key: 'community', label: 'Community', path: mdiAccountGroup },
  { key: 'home-heart', label: 'Host', path: mdiHomeHeart },
  { key: 'school', label: 'Teacher', path: mdiSchool },
  { key: 'book', label: 'Knowledge', path: mdiBookOpenVariant },
  { key: 'mic', label: 'Speaker', path: mdiMicrophone },
  { key: 'camera', label: 'Storyteller', path: mdiCamera },
  { key: 'bicycle', label: 'Low carbon', path: mdiBicycle },
  { key: 'campfire', label: 'Campfire', path: mdiCampfire },
  { key: 'fire', label: 'Streak', path: mdiFire },
  { key: 'bolt', label: 'Energy', path: mdiLightningBolt },
  { key: 'heart', label: 'Heart', path: mdiHeart },
  { key: 'star', label: 'Star', path: mdiStar },
  { key: 'trophy', label: 'Trophy', path: mdiTrophy },
  { key: 'medal', label: 'Medal', path: mdiMedal },
  { key: 'crown', label: 'Crown', path: mdiCrown },
  { key: 'shield-star', label: 'Guardian', path: mdiShieldStar },
];

export type Paint = 'shadow' | 'rim' | 'bevel' | 'face' | 'ribbon' | 'ribbonDark' | 'stripe' | 'shine' | 'leaf' | 'leafDark';
export interface Layer { d: string; paint: Paint; opacity?: number }
export interface BadgeArt {
  viewBox: string;
  width: number;
  height: number;
  rim: [string, string, string];
  face: [string, string];
  layers: Layer[];
  /** Path of the coloured face, used to clip an uploaded picture. */
  facePath: string;
  /** Square around the face, for placing an uploaded picture. */
  faceBox: { x: number; y: number; size: number };
  /** Where to draw the 24×24 symbol so it sits centred on the face. */
  symbol: { path: string; x: number; y: number; scale: number };
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const circle = (cx: number, cy: number, r: number) =>
  `M${r2(cx - r)} ${r2(cy)}a${r2(r)} ${r2(r)} 0 1 0 ${r2(2 * r)} 0a${r2(r)} ${r2(r)} 0 1 0 ${r2(-2 * r)} 0Z`;
const poly = (pts: [number, number][]) => 'M' + pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z';
const ring = (cx: number, cy: number, n: number, rOut: number, rIn: number, rot = -90) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = ((rot + (i * 180) / n) * Math.PI) / 180;
    const r = i % 2 === 0 ? rOut : rIn;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as [number, number];
  });
const hex = (cx: number, cy: number, r: number) =>
  poly(Array.from({ length: 6 }, (_, i) => {
    const a = ((-90 + i * 60) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as [number, number];
  }));
const shield = (cx: number, cy: number, s: number) => {
  const p = (x: number, y: number) => `${r2(cx + x * s)} ${r2(cy + y * s)}`;
  return `M${p(0, -52)}L${p(44, -38)}L${p(44, -4)}C${p(44, 26)} ${p(24, 46)} ${p(0, 56)}C${p(-24, 46)} ${p(-44, 26)} ${p(-44, -4)}L${p(-44, -38)}Z`;
};
// Scalloped edge: n bumps around a circle.
const scallop = (cx: number, cy: number, r: number, n: number, depth: number) => {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = ((-90 + (i * 360) / n) * Math.PI) / 180;
    const am = ((-90 + ((i - 0.5) * 360) / n) * Math.PI) / 180;
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    const qx = cx + (r + depth) * Math.cos(am), qy = cy + (r + depth) * Math.sin(am);
    d += i === 0 ? `M${r2(x)} ${r2(y)}` : `Q${r2(qx)} ${r2(qy)} ${r2(x)} ${r2(y)}`;
  }
  return d + 'Z';
};
// A leaf: pointed ellipse centred at (x,y), length l, width w, rotated by deg.
const leaf = (x: number, y: number, l: number, w: number, deg: number) => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const pt = (u: number, v: number) => `${r2(x + u * c - v * s)} ${r2(y + u * s + v * c)}`;
  return `M${pt(-l / 2, 0)}Q${pt(0, -w)} ${pt(l / 2, 0)}Q${pt(0, w)} ${pt(-l / 2, 0)}Z`;
};
const ribbons = (cx: number, top: number): Layer[] => [
  { d: poly([[cx - 6, top], [cx - 30, top + 44], [cx - 20, top + 39], [cx - 13, top + 50], [cx + 4, top + 6]]), paint: 'ribbon' },
  { d: poly([[cx + 6, top], [cx + 30, top + 44], [cx + 20, top + 39], [cx + 13, top + 50], [cx - 4, top + 6]]), paint: 'ribbonDark' },
  { d: poly([[cx - 12, top + 6], [cx - 22, top + 30], [cx - 18, top + 31], [cx - 8, top + 8]]), paint: 'stripe', opacity: 0.7 },
  { d: poly([[cx + 12, top + 6], [cx + 22, top + 30], [cx + 18, top + 31], [cx + 8, top + 8]]), paint: 'stripe', opacity: 0.7 },
];

export function badgeArt(design: BadgeDesign): BadgeArt {
  const shape = (BADGE_SHAPES.some((s) => s.key === design.shape) ? design.shape : 'medal') as BadgeShape;
  const rim = (BADGE_FINISHES.find((f) => f.key === design.finish) ?? BADGE_FINISHES[2]).stops;
  const face = BADGE_FACES[(design.color as BadgeFace) ?? 'green'] ?? BADGE_FACES.green;
  const sym = BADGE_SYMBOLS.find((s) => s.key === design.symbol) ?? BADGE_SYMBOLS[0];

  const cx = 60, cy = 58;
  const layers: Layer[] = [];
  let outer: (dy: number, k: number) => string;
  let facePath: string;
  let faceR: number;

  switch (shape) {
    case 'shield':
      outer = (dy, k) => shield(cx, cy + dy, k);
      facePath = shield(cx, cy + 1, 0.76);
      faceR = 32;
      break;
    case 'hexagon':
      outer = (dy, k) => hex(cx, cy + dy, 54 * k);
      facePath = hex(cx, cy, 42);
      faceR = 33;
      break;
    case 'star':
      outer = (dy, k) => poly(ring(cx, cy + dy, 10, 56 * k, 45 * k));
      facePath = circle(cx, cy, 36);
      faceR = 36;
      break;
    case 'rosette':
      layers.push(...ribbons(cx, cy + 30));
      outer = (dy, k) => scallop(cx, cy + dy, 49 * k, 18, 6 * k);
      facePath = circle(cx, cy, 38);
      faceR = 38;
      break;
    case 'laurel': {
      // Wreath leaves on both sides, open at the top.
      for (let i = 0; i < 7; i++) {
        const deg = 118 + i * 21; // left side, from lower to upper
        const a = (deg * Math.PI) / 180;
        const x = cx + 50 * Math.cos(a), y = cy + 50 * Math.sin(a);
        layers.push({ d: leaf(x, y, 20, 6.5, deg + 90 + 25), paint: i % 2 ? 'leafDark' : 'leaf' });
        const xr = 2 * cx - x;
        layers.push({ d: leaf(xr, y, 20, 6.5, 180 - (deg + 90 + 25)), paint: i % 2 ? 'leaf' : 'leafDark' });
      }
      outer = (dy, k) => circle(cx, cy + dy, 42 * k);
      facePath = circle(cx, cy, 34);
      faceR = 34;
      break;
    }
    default:
      layers.push(...ribbons(cx, cy + 34));
      outer = (dy, k) => circle(cx, cy + dy, 48 * k);
      facePath = circle(cx, cy, 38);
      faceR = 38;
  }

  const base: Layer[] = [
    { d: outer(3, 1), paint: 'shadow', opacity: 0.22 },
    { d: outer(0, 1), paint: 'rim' },
    { d: outer(0, shape === 'star' ? 0.9 : 0.92), paint: 'bevel' },
    { d: facePath, paint: 'face' },
  ];
  // Insert the medal body after anything drawn behind it (ribbons, leaves).
  const behind = layers.splice(0);
  layers.push(...base.slice(0, 1), ...behind, ...base.slice(1));
  layers.push({
    d: `M${cx - faceR * 0.78} ${cy - faceR * 0.12}C${cx - faceR * 0.7} ${cy - faceR * 0.95} ${cx + faceR * 0.7} ${cy - faceR * 0.95} ${cx + faceR * 0.78} ${cy - faceR * 0.12}C${cx + faceR * 0.4} ${cy - faceR * 0.42} ${cx - faceR * 0.4} ${cy - faceR * 0.42} ${cx - faceR * 0.78} ${cy - faceR * 0.12}Z`,
    paint: 'shine',
    opacity: 0.28,
  });

  const size = faceR * 1.15;
  const height = shape === 'medal' || shape === 'rosette' ? 140 : 120;
  return {
    viewBox: `0 0 120 ${height}`,
    width: 120,
    height,
    rim,
    face,
    layers,
    facePath,
    faceBox: { x: cx - faceR * 1.25, y: cy - faceR * 1.25, size: faceR * 2.5 },
    symbol: { path: sym.path, x: cx - size / 2, y: cy - size / 2 + 1, scale: size / 24 },
  };
}
