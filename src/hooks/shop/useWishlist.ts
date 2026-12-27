import { useCallback, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchWishlistIds, saveWishlistIds } from '../../services/shop/api';
import { useAuthStore } from '../../store/useAuthStore';

const KEY = ['shop', 'wishlist'] as const;

/** Saved products ("♡"). Optimistic: the heart fills instantly and rolls back if saving fails. */
export function useWishlist() {
  const qc = useQueryClient();
  const signedIn = useAuthStore(s => !!s.user);
  const q = useQuery({ queryKey: KEY, queryFn: fetchWishlistIds, enabled: signedIn, staleTime: 60_000 });
  const ids = useMemo(() => q.data ?? [], [q.data]);

  const toggle = useMutation({
    mutationFn: async (productId: string) => {
      const current = qc.getQueryData<string[]>(KEY) ?? [];
      await saveWishlistIds(current);
      return current.includes(productId);
    },
    onMutate: async (productId: string) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<string[]>(KEY) ?? [];
      const next = prev.includes(productId) ? prev.filter(id => id !== productId) : [productId, ...prev].slice(0, 200);
      qc.setQueryData(KEY, next);
      return { prev };
    },
    onError: (_e, _id, ctx) => { if (ctx) qc.setQueryData(KEY, ctx.prev); },
  });

  const has = useCallback((productId: string) => ids.includes(productId), [ids]);
  return { ids, has, toggle, signedIn, isLoading: q.isLoading };
}
