import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ActivityState {
  /** farm / forest ids the user opened — powers Explorer and Forest Friend badges */
  visitedFarms: string[];
  visitedForests: string[];
  /** badge tiers already celebrated, per user id (e.g. "seedKeeper:2") */
  seenBadges: Record<string, string[]>;
  visitFarm: (id: string) => void;
  visitForest: (id: string) => void;
  markSeen: (userId: string, keys: string[]) => void;
}

const add = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

export const useActivityStore = create<ActivityState>()(
  persist(
    set => ({
      visitedFarms: [],
      visitedForests: [],
      seenBadges: {},
      visitFarm: id => set(s => ({ visitedFarms: add(s.visitedFarms, id) })),
      visitForest: id => set(s => ({ visitedForests: add(s.visitedForests, id) })),
      markSeen: (userId, keys) => set(s => ({
        seenBadges: { ...s.seenBadges, [userId]: Array.from(new Set([...(s.seenBadges[userId] ?? []), ...keys])) },
      })),
    }),
    { name: 'bhumata-activity', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
