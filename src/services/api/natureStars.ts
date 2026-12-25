import { supabase } from '../../lib/supabase';

export type BadgeType = 'green_champion' | 'water_guardian' | 'seed_saver_hero' | 'forest_keeper' | 'solar_farmer' | 'community_star';

export interface NatureStar { id: string; badge: BadgeType; reason: string; awardedAt: string }

export const BADGE_EMOJI: Record<BadgeType, string> = {
  green_champion: '🌿',
  water_guardian: '💧',
  seed_saver_hero: '🌱',
  forest_keeper: '🌳',
  solar_farmer: '☀️',
  community_star: '⭐',
};

export const fetchMyNatureStars = async (userId: string): Promise<NatureStar[]> => {
  const { data, error } = await supabase
    .from('nature_stars')
    .select('id, badge_type, reason, awarded_at')
    .eq('recipient_user_id', userId)
    .eq('is_active', true)
    .order('awarded_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(r => ({ id: r.id, badge: r.badge_type, reason: r.reason ?? '', awardedAt: r.awarded_at }));
};
