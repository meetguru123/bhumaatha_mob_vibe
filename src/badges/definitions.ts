import type { GlyphName } from '../components/art/Glyph';
/**
 * BHUMAATHA badges — earned from real activity, never self-declared.
 * Each badge has 1–3 tiers; every tier reached is worth POINTS_PER_TIER eco points.
 * Admin-awarded Nature Stars are worth more and shown separately.
 */

export interface BadgeStats {
  joined: number;
  seeds: number;
  volunteerEvents: number;
  volunteerHours: number;
  reservations: number;
  farmsRegistered: number;
  farmsVerified: number;
  desiFarms: number;
  stayFarms: number;
  saved: number;
  visitedFarms: number;
  visitedForests: number;
  /** null until the Community tables exist */
  posts: number | null;
}

export type BadgeAction = 'shareSeed' | 'volunteer' | 'events' | 'registerFarm' | 'myListings' | 'farms' | 'forests' | 'community';

export interface BadgeDef {
  id: string;
  glyph: GlyphName;
  color: string;
  bg: string;
  stat: keyof BadgeStats;
  tiers: number[];
  action?: BadgeAction;
  /** Medal artwork (see components/badges/badgeArt). The metal follows the tier reached. */
  medal: { shape: string; color: string; symbol: string };
}

export const BADGES: BadgeDef[] = [
  { id: 'welcome', glyph: 'leaf', color: '#1F7A4D', bg: '#DDF5E6', stat: 'joined', tiers: [1], medal: { shape: 'laurel', color: 'green', symbol: 'leaf' } },
  { id: 'seedKeeper', glyph: 'sprout', color: '#6B8E23', bg: '#EEF6DC', stat: 'seeds', tiers: [1, 5, 15], action: 'shareSeed', medal: { shape: 'rosette', color: 'green', symbol: 'seed' } },
  { id: 'farmSteward', glyph: 'wheat', color: '#A0712B', bg: '#F6EAD4', stat: 'farmsRegistered', tiers: [1], action: 'registerFarm', medal: { shape: 'shield', color: 'amber', symbol: 'tractor' } },
  { id: 'verifiedFarm', glyph: 'check', color: '#1F7A4D', bg: '#DDF5E6', stat: 'farmsVerified', tiers: [1], action: 'myListings', medal: { shape: 'shield', color: 'emerald', symbol: 'star' } },
  { id: 'desiGuardian', glyph: 'cow', color: '#8B5E1A', bg: '#FFF1DB', stat: 'desiFarms', tiers: [1], action: 'registerFarm', medal: { shape: 'hexagon', color: 'orange', symbol: 'cow' } },
  { id: 'openGate', glyph: 'home', color: '#2563EB', bg: '#E0EAFF', stat: 'stayFarms', tiers: [1], action: 'registerFarm', medal: { shape: 'hexagon', color: 'blue', symbol: 'campfire' } },
  { id: 'helpingHands', glyph: 'care', color: '#C62828', bg: '#FDE4E4', stat: 'volunteerEvents', tiers: [1, 3, 10], action: 'volunteer', medal: { shape: 'medal', color: 'rose', symbol: 'handshake' } },
  { id: 'earthHours', glyph: 'hourglass', color: '#7C3AED', bg: '#EDE9FE', stat: 'volunteerHours', tiers: [10, 50, 100], action: 'volunteer', medal: { shape: 'star', color: 'purple', symbol: 'earth' } },
  { id: 'gatherer', glyph: 'calendar', color: '#AD1457', bg: '#FCE4EE', stat: 'reservations', tiers: [1, 3, 10], action: 'events', medal: { shape: 'rosette', color: 'rose', symbol: 'community' } },
  { id: 'explorer', glyph: 'compass', color: '#0277BD', bg: '#E1F2FB', stat: 'visitedFarms', tiers: [3, 10, 25], action: 'farms', medal: { shape: 'hexagon', color: 'teal', symbol: 'bicycle' } },
  { id: 'forestFriend', glyph: 'tree', color: '#2E7D32', bg: '#E3F3E1', stat: 'visitedForests', tiers: [1, 3, 5], action: 'forests', medal: { shape: 'laurel', color: 'emerald', symbol: 'forest' } },
  { id: 'natureLover', glyph: 'heart', color: '#15803D', bg: '#DCFCE7', stat: 'saved', tiers: [1, 5, 15], action: 'farms', medal: { shape: 'medal', color: 'emerald', symbol: 'heart' } },
  { id: 'voice', glyph: 'mic', color: '#B45309', bg: '#FEF3C7', stat: 'posts', tiers: [1, 5, 20], action: 'community', medal: { shape: 'shield', color: 'amber', symbol: 'mic' } },
];

export const POINTS_PER_TIER = 10;
export const POINTS_PER_NATURE_STAR = 50;

export const LEVELS = [
  { key: 'seed', glyph: 'seed', min: 0 },
  { key: 'sprout', glyph: 'sprout', min: 30 },
  { key: 'sapling', glyph: 'seedling', min: 80 },
  { key: 'tree', glyph: 'tree', min: 160 },
  { key: 'forest', glyph: 'landscape', min: 300 },
] as const;

export interface BadgeProgress {
  def: BadgeDef;
  value: number;
  /** tiers reached (0 = locked) */
  tier: number;
  maxTier: number;
  /** next goal, or null when every tier is earned */
  nextGoal: number | null;
  /** 0..1 — value / next goal */
  progress: number;
  /** feature not live yet (e.g. Community before its migration) */
  unavailable: boolean;
}

export function computeBadges(stats: BadgeStats): BadgeProgress[] {
  return BADGES.map(def => {
    const raw = stats[def.stat];
    const unavailable = raw === null;
    const value = raw ?? 0;
    const tier = def.tiers.filter(goal => value >= goal).length;
    const nextGoal = tier < def.tiers.length ? def.tiers[tier] : null;
    // Matches the "value / goal" label shown under the bar.
    const progress = nextGoal === null ? 1 : Math.max(0, Math.min(1, value / nextGoal));
    return { def, value, tier, maxTier: def.tiers.length, nextGoal, progress, unavailable };
  });
}

export function computeLevel(points: number) {
  let index = 0;
  LEVELS.forEach((l, i) => { if (points >= l.min) index = i; });
  const current = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  const progress = next ? (points - current.min) / (next.min - current.min) : 1;
  return { current, next, progress, toNext: next ? next.min - points : 0 };
}

/** Stable keys for each earned tier — used to detect newly earned badges. */
export const earnedKeys = (list: BadgeProgress[]) =>
  list.flatMap(b => Array.from({ length: b.tier }, (_, i) => `${b.def.id}:${i + 1}`));

/** Bronze → silver → gold as tiers are reached; one-step badges are gold. */
export const tierFinish = (tier: number, maxTier: number): 'bronze' | 'silver' | 'gold' =>
  maxTier <= 1 || tier >= maxTier ? 'gold' : tier >= 2 ? 'silver' : 'bronze';

/** Medal for each eco level, Seed (bronze) to Forest (gold). */
export const LEVEL_MEDAL: Record<string, { shape: string; finish: string; color: string; symbol: string }> = {
  seed: { shape: 'medal', finish: 'bronze', color: 'amber', symbol: 'seed' },
  sprout: { shape: 'medal', finish: 'bronze', color: 'green', symbol: 'sprout' },
  sapling: { shape: 'rosette', finish: 'silver', color: 'green', symbol: 'leaf' },
  tree: { shape: 'laurel', finish: 'silver', color: 'emerald', symbol: 'tree' },
  forest: { shape: 'laurel', finish: 'gold', color: 'emerald', symbol: 'forest' },
};
