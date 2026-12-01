/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        // Royal blue scale built around the sidebar's #0240C7, which is the app's
        // real visual identity. Previously the sidebar used that hex directly while
        // buttons used a sky-blue primary-600, so the two never matched.
        primary: {
          50: '#eff4ff',
          100: '#dbe6fe',
          200: '#bfd3fe',
          300: '#93b4fd',
          400: '#608cfa',
          500: '#3b66f6',
          600: '#0240C7',
          700: '#0335a6',
          800: '#072e86',
          900: '#0c2b6b',
        },
        surface: {
          white: '#ffffff',
          light: '#f8fafc',
          dim: '#f1f5f9',
        },
      },
      boxShadow: {
        soft: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
    },
  },
  plugins: [],
};
