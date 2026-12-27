import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

interface ShopState {
  cartId: string | null;
  pincode: string | null;
  pincodeLabel: string | null;
  recentSearches: string[];
  /** Product ids, most recent first — powers "Recently viewed". */
  recentlyViewed: string[];
  setCartId: (id: string | null) => void;
  setPincode: (pincode: string | null, label?: string | null) => void;
  addSearch: (q: string) => void;
  clearSearches: () => void;
  addViewed: (productId: string) => void;
}

/** Shopping state kept on the device: which cart is open, the delivery PIN, recent searches. */
export const useShopStore = create<ShopState>()(
  persist(
    set => ({
      cartId: null,
      pincode: null,
      pincodeLabel: null,
      recentSearches: [],
      recentlyViewed: [],
      setCartId: cartId => set({ cartId }),
      setPincode: (pincode, pincodeLabel = null) => set({ pincode, pincodeLabel }),
      addSearch: q => set(s => ({ recentSearches: [q, ...s.recentSearches.filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 8) })),
      clearSearches: () => set({ recentSearches: [] }),
      addViewed: id => set(s => (s.recentlyViewed[0] === id ? s : { recentlyViewed: [id, ...s.recentlyViewed.filter(x => x !== id)].slice(0, 20) })),
    }),
    { name: 'bhumata-shop', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

// The cart belongs to the signed-in customer; drop it on sign-out.
supabase.auth.onAuthStateChange(event => {
  if (event === 'SIGNED_OUT') useShopStore.getState().setCartId(null);
});
