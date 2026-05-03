import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CategoryKey, Language } from '../types';
import i18n from '../i18n';

interface PreferencesState {
  selectedCategories: CategoryKey[];
  language: Language;
  isCompleted: boolean;
  toggleCategory: (key: CategoryKey) => void;
  setCategories: (keys: CategoryKey[]) => void;
  setLanguage: (lang: Language) => void;
  completeSetup: () => void;
  reset: () => void;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      selectedCategories: [],
      language: 'en',
      isCompleted: false,
      toggleCategory: (key) =>
        set((state) => ({
          selectedCategories: state.selectedCategories.includes(key)
            ? state.selectedCategories.filter((k) => k !== key)
            : [...state.selectedCategories, key],
        })),
      setCategories: (keys) => set({ selectedCategories: keys }),
      setLanguage: (lang) => {
        i18n.changeLanguage(lang);
        set({ language: lang });
      },
      completeSetup: () => set({ isCompleted: true }),
      reset: () => set({ selectedCategories: [], isCompleted: false }),
    }),
    {
      name: 'bhumata-preferences',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.language) {
          i18n.changeLanguage(state.language);
        }
      },
    },
  ),
);
