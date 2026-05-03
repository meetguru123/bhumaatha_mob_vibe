import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AppState {
  isDarkMode: boolean;
  isHydrated: boolean;
  toggleDarkMode: () => void;
  setHydrated: (v: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      isDarkMode: false,
      isHydrated: false,
      toggleDarkMode: () => set((s) => ({ isDarkMode: !s.isDarkMode })),
      setHydrated: (v) => set({ isHydrated: v }),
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
