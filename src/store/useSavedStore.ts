import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SavedItem {
  id: string;
  kind: 'farm' | 'forest' | 'event' | 'seed' | 'product' | 'stay';
  title: string;
  subtitle?: string;
  image?: string;
}

interface SavedState {
  items: SavedItem[];
  toggle: (item: SavedItem) => void;
  isSaved: (id: string) => boolean;
}

/** Things the user hearted. Kept on this device. */
export const useSavedStore = create<SavedState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: item => set(s => ({
        items: s.items.some(i => i.id === item.id) ? s.items.filter(i => i.id !== item.id) : [item, ...s.items],
      })),
      isSaved: id => get().items.some(i => i.id === id),
    }),
    { name: 'bhumata-saved', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
