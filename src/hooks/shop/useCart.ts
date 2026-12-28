import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addLineItem, createCart, fetchCart, removeLineItem, updateLineItem } from '../../services/shop/api';
import { Cart, ShopProduct, ShopVariant } from '../../services/shop/types';
import { StoreError } from '../../lib/medusa';
import { useShopStore } from '../../store/useShopStore';
import { useAuthStore } from '../../store/useAuthStore';
import { haptic } from '../../utils/haptics';

export const cartKey = (id: string | null) => ['cart', id] as const;

/** The open cart (server truth) plus add / change quantity / remove. */
export function useCart() {
  const qc = useQueryClient();
  const cartId = useShopStore(s => s.cartId);
  const setCartId = useShopStore(s => s.setCartId);
  const signedIn = useAuthStore(s => !!s.user);

  const query = useQuery({
    queryKey: cartKey(cartId),
    enabled: !!cartId && signedIn,
    queryFn: async () => {
      try {
        const cart = await fetchCart(cartId!);
        // A cart that was already turned into an order can't be reused.
        if ((cart as Cart & { completed_at?: string | null }).completed_at) {
          setCartId(null);
          return null;
        }
        return cart;
      } catch (e) {
        if (e instanceof StoreError && (e.status === 404 || e.status === 400)) {
          setCartId(null);
          return null;
        }
        throw e;
      }
    },
  });

  const put = useCallback((cart: Cart) => qc.setQueryData(cartKey(cart.id), cart), [qc]);

  const ensureCart = useCallback(async () => {
    if (cartId) return cartId;
    const cart = await createCart();
    setCartId(cart.id);
    put(cart);
    return cart.id;
  }, [cartId, setCartId, put]);

  const add = useMutation({
    mutationFn: async ({ product, variant, quantity }: { product: ShopProduct; variant: ShopVariant; quantity: number }) => {
      haptic.tap();
      const meta = {
        farm_id: product.farm?.id ?? null,
        farm_name: product.farm?.name ?? null,
        mrp: variant.mrp,
        product_handle: product.handle,
      };
      const id = await ensureCart();
      try {
        return await addLineItem(id, variant.id, quantity, meta);
      } catch (e) {
        // Stale cart (already completed, or expired) → start a fresh one once.
        if (e instanceof StoreError && (e.status === 404 || /complete/i.test(e.message))) {
          const fresh = await createCart();
          setCartId(fresh.id);
          return addLineItem(fresh.id, variant.id, quantity, meta);
        }
        throw e;
      }
    },
    onSuccess: put,
  });

  const setQty = useMutation({
    mutationFn: ({ lineId, quantity }: { lineId: string; quantity: number }) =>
      quantity <= 0 ? removeLineItem(cartId!, lineId) : updateLineItem(cartId!, lineId, quantity),
    onSuccess: put,
  });

  const cart = query.data ?? null;
  const count = (cart?.items ?? []).reduce((n, i) => n + i.quantity, 0);
  const qtyOf = (variantId: string) => cart?.items.find(i => i.variant_id === variantId)?.quantity ?? 0;
  const lineOf = (variantId: string) => cart?.items.find(i => i.variant_id === variantId);

  return { cart, count, qtyOf, lineOf, isLoading: query.isLoading && !!cartId, refetch: query.refetch, add, setQty, put };
}
