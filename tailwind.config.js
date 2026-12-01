/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#F7F6F2',
          text: '#20211F',
          muted: '#85857F',
          orange: '#FF6B35',
          'orange-hover': '#E85A24',
          lavender: '#DCD7F5',
          dark: '#171916',
          'dark-card': '#1E201D',
          'dark-border': '#2C2E2A',
          'dark-muted': '#9E9E98',
          border: '#E8E6DF',
          surface: '#FFFFFF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Manrope', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [],
};
