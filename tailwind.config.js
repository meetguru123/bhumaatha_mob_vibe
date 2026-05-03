/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#5A7A2B',
        'primary-light': '#7AA63B',
        secondary: '#8B6914',
        accent: '#C8E6A0',
        background: '#F9F6F0',
        surface: '#FFFFFF',
        'text-main': '#2C2C2C',
        'text-muted': '#7A7A7A',
        error: '#D64045',
        'dark-bg': '#1A1F14',
        'dark-surface': '#242B1C',
        'dark-text': '#E8F0D8',
      },
      fontFamily: {
        sans: ['System'],
      },
    },
  },
  plugins: [],
};
