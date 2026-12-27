import type { TFunction } from 'i18next';
import i18n from '../../i18n';
import { supabase } from '../../lib/supabase';

/** Badge key from the badge_types table. The six built-in ones have translations; admins can add more. */
export type BadgeType = string;

export interface NatureStar {
  id: string;
  badge: BadgeType;
  reason: string;
  awardedAt: string;
  /** From badge_types — used for badges the team created in the admin panel. */
  name: string | null;
  emoji: string | null;
  imageUrl: string | null;
  /** Medal design from badge_types (shape, metal, face colour, symbol). */
  shape: string | null;
  finish: string | null;
  color: string | null;
  symbol: string | null;
}

export const BADGE_EMOJI: Record<string, string> = {
  green_champion: '🌿',
  water_guardian: '💧',
  seed_saver_hero: '🌱',
  forest_keeper: '🌳',
  solar_farmer: '☀️',
  community_star: '⭐',
};

export const STAR_SELECT = 'id, badge_type, reason, awarded_at, badge:badge_types(name, emoji, image_url, shape, finish, color, symbol)';

type BadgeRow = { name: string; emoji: string | null; image_url: string | null; shape?: string | null; finish?: string | null; color?: string | null; symbol?: string | null };

type Row = {
  id: string;
  badge_type: string;
  reason: string | null;
  awarded_at: string;
  badge: BadgeRow | BadgeRow[] | null;
};

export const toNatureStar = (r: Row): NatureStar => {
  const b = Array.isArray(r.badge) ? r.badge[0] : r.badge;
  return {
    id: r.id,
    badge: r.badge_type,
    reason: r.reason ?? '',
    awardedAt: r.awarded_at,
    name: b?.name ?? null,
    emoji: b?.emoji ?? null,
    imageUrl: b?.image_url ?? null,
    shape: b?.shape ?? null,
    finish: b?.finish ?? null,
    color: b?.color ?? null,
    symbol: b?.symbol ?? null,
  };
};

/** Translated name for built-in badges, the admin-given name otherwise. */
export const starName = (s: Pick<NatureStar, 'badge' | 'name'>, t: TFunction): string =>
  i18n.exists(`badges.stars.${s.badge}`)
    ? t(`badges.stars.${s.badge}`)
    : s.name ?? s.badge.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

export const starEmoji = (s: Pick<NatureStar, 'badge' | 'emoji'>): string => s.emoji ?? BADGE_EMOJI[s.badge] ?? '⭐';

export const fetchMyNatureStars = async (userId: string): Promise<NatureStar[]> => {
  const { data, error } = await supabase
    .from('nature_stars')
    .select(STAR_SELECT)
    .eq('recipient_user_id', userId)
    .eq('is_active', true)
    .order('awarded_at', { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as Row[]).map(toNatureStar);
};
