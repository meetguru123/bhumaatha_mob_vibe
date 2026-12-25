import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AppState {
  isDarkMode: boolean;
  isHydrated: boolean;
  introSeen: boolean;
  /** fewer animations, no autoplay — for budget phones and low data */
  liteMode: boolean;
  toggleLiteMode: () => void;
  toggleDarkMode: () => void;
  setHydrated: (v: boolean) => void;
  setIntroSeen: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      isDarkMode: false,
      isHydrated: false,
      introSeen: false,
      liteMode: false,
      toggleLiteMode: () => set((s) => ({ liteMode: !s.liteMode })),
      toggleDarkMode: () => set((s) => ({ isDarkMode: !s.isDarkMode })),
      setHydrated: (v) => set({ isHydrated: v }),
      setIntroSeen: () => set({ introSeen: true }),
    }),
    {
      name: 'bhumata-app',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
