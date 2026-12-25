/**
 * BHUMATA badges — earned from real activity, never self-declared.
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
  emoji: string;
  color: string;
  bg: string;
  stat: keyof BadgeStats;
  tiers: number[];
  action?: BadgeAction;
}

export const BADGES: BadgeDef[] = [
  { id: 'welcome', emoji: '🌿', color: '#1F7A4D', bg: '#DDF5E6', stat: 'joined', tiers: [1] },
  { id: 'seedKeeper', emoji: '🌱', color: '#6B8E23', bg: '#EEF6DC', stat: 'seeds', tiers: [1, 5, 15], action: 'shareSeed' },
  { id: 'farmSteward', emoji: '🌾', color: '#A0712B', bg: '#F6EAD4', stat: 'farmsRegistered', tiers: [1], action: 'registerFarm' },
  { id: 'verifiedFarm', emoji: '✅', color: '#1F7A4D', bg: '#DDF5E6', stat: 'farmsVerified', tiers: [1], action: 'myListings' },
  { id: 'desiGuardian', emoji: '🐄', color: '#8B5E1A', bg: '#FFF1DB', stat: 'desiFarms', tiers: [1], action: 'registerFarm' },
  { id: 'openGate', emoji: '🏡', color: '#2563EB', bg: '#E0EAFF', stat: 'stayFarms', tiers: [1], action: 'registerFarm' },
  { id: 'helpingHands', emoji: '🤝', color: '#C62828', bg: '#FDE4E4', stat: 'volunteerEvents', tiers: [1, 3, 10], action: 'volunteer' },
  { id: 'earthHours', emoji: '⏳', color: '#7C3AED', bg: '#EDE9FE', stat: 'volunteerHours', tiers: [10, 50, 100], action: 'volunteer' },
  { id: 'gatherer', emoji: '🗓️', color: '#AD1457', bg: '#FCE4EE', stat: 'reservations', tiers: [1, 3, 10], action: 'events' },
  { id: 'explorer', emoji: '🧭', color: '#0277BD', bg: '#E1F2FB', stat: 'visitedFarms', tiers: [3, 10, 25], action: 'farms' },
  { id: 'forestFriend', emoji: '🌳', color: '#2E7D32', bg: '#E3F3E1', stat: 'visitedForests', tiers: [1, 3, 5], action: 'forests' },
  { id: 'natureLover', emoji: '💚', color: '#15803D', bg: '#DCFCE7', stat: 'saved', tiers: [1, 5, 15], action: 'farms' },
  { id: 'voice', emoji: '🗣️', color: '#B45309', bg: '#FEF3C7', stat: 'posts', tiers: [1, 5, 20], action: 'community' },
];

export const POINTS_PER_TIER = 10;
export const POINTS_PER_NATURE_STAR = 50;

export const LEVELS = [
  { key: 'seed', emoji: '🌰', min: 0 },
  { key: 'sprout', emoji: '🌱', min: 30 },
  { key: 'sapling', emoji: '🪴', min: 80 },
  { key: 'tree', emoji: '🌳', min: 160 },
  { key: 'forest', emoji: '🏞️', min: 300 },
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
