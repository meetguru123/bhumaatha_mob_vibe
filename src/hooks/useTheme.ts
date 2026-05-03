import { useAppStore } from '../store/useAppStore';
import { Colors } from '../constants/theme';

export const useTheme = () => {
  const isDarkMode = useAppStore(s => s.isDarkMode);

  return {
    isDarkMode,
    colors: {
      background: isDarkMode ? Colors.dark.background : Colors.background,
      surface: isDarkMode ? Colors.dark.surface : Colors.surface,
      text: isDarkMode ? Colors.dark.text : Colors.textMain,
      textMuted: isDarkMode ? Colors.dark.textMuted : Colors.textMuted,
      border: isDarkMode ? Colors.dark.border : Colors.border,
      primary: Colors.primary,
      secondary: Colors.secondary,
      accent: Colors.accent,
      error: Colors.error,
    },
  };
};
