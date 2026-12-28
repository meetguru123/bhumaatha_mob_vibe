// BHUMAATHA design tokens — "lush meadow" palette.
// Key names are kept stable so every screen picks up the new look automatically.

export const Colors = {
  primary: '#1F7A4D', // emerald
  primaryBright: '#34C77B', // fresh leaf
  primaryLight: '#DDF5E6', // mint wash
  primaryDark: '#0B3D2E', // deep forest
  secondary: '#A0712B', // earth
  accent: '#F4B740', // sun
  lime: '#B7E07A',
  background: '#F3F8F0', // soft meadow cream
  surface: '#FFFFFF',
  surfaceSecondary: '#F8FBF6',
  textMain: '#10261B',
  textSecondary: '#3D5246',
  textMuted: '#7C8F83',
  border: '#E3ECE5',
  separator: '#D3DED6',
  error: '#E5484D',
  success: '#2FB36B',
  warning: '#F29D38',
  glass: 'rgba(255,255,255,0.82)',
  glassDark: 'rgba(11,61,46,0.55)',

  dark: {
    background: '#0E1A13',
    surface: '#16261C',
    text: '#E6F2E9',
    textMuted: '#93AE9C',
    border: '#24382B',
  },
};

export const Gradients = {
  skyDay: ['#9FD8EE', '#D9F1E4'],
  skyForest: ['#0B3D2E', '#1F7A4D'],
  hills: ['#A8DB8F', '#7CC67E', '#4CAF6A', '#2E8B57'],
  story: ['#34C77B', '#B7E07A', '#F4B740'],
  imageFade: ['rgba(6,24,16,0)', 'rgba(6,24,16,0.82)'],
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  xs: 8,
  sm: 12,
  md: 20,
  lg: 28,
  xl: 36,
  full: 999,
};

export const FontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 22,
  xxl: 28,
  xxxl: 34,
  hero: 42,
};

export const Shadow = {
  sm: {
    shadowColor: '#0B3D2E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#0B3D2E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 5,
  },
  lg: {
    shadowColor: '#0B3D2E',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 28,
    elevation: 10,
  },
};

// Space the floating tab bar occupies; root tab screens pad their content by this.
export const TAB_BAR_SPACE = 112;
