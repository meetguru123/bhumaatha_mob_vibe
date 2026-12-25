import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/useAuthStore';
import { useSavedStore } from '../store/useSavedStore';
import { useActivityStore } from '../store/useActivityStore';
import { fetchBadgeStats } from '../services/api/badges';
import { fetchMyNatureStars } from '../services/api/natureStars';
import { computeBadges, computeLevel, POINTS_PER_NATURE_STAR, POINTS_PER_TIER } from './definitions';

/** Everything the UI needs about the signed-in user's badges, points and level. */
export const useBadges = () => {
  const userId = useAuthStore(s => s.user?.id);
  const saved = useSavedStore(s => s.items.length);
  const visitedFarms = useActivityStore(s => s.visitedFarms.length);
  const visitedForests = useActivityStore(s => s.visitedForests.length);

  const statsQ = useQuery({ queryKey: ['badgeStats', userId], queryFn: () => fetchBadgeStats(userId!), enabled: !!userId, staleTime: 30 * 1000 });
  const starsQ = useQuery({ queryKey: ['natureStars', userId], queryFn: () => fetchMyNatureStars(userId!), enabled: !!userId });

  return useMemo(() => {
    const stats = statsQ.data;
    const badges = stats
      ? computeBadges({ joined: 1, saved, visitedFarms, visitedForests, ...stats })
      : [];
    const stars = starsQ.data ?? [];
    const tiers = badges.reduce((a, b) => a + b.tier, 0);
    const points = tiers * POINTS_PER_TIER + stars.length * POINTS_PER_NATURE_STAR;
    return {
      ready: !!stats && !starsQ.isLoading,
      isLoading: statsQ.isLoading || starsQ.isLoading,
      refetch: () => { statsQ.refetch(); starsQ.refetch(); },
      isRefetching: statsQ.isRefetching || starsQ.isRefetching,
      badges,
      stars,
      earnedCount: badges.filter(b => b.tier > 0).length + stars.length,
      points,
      level: computeLevel(points),
    };
  }, [statsQ, starsQ, saved, visitedFarms, visitedForests]);
};
