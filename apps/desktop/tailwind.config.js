/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/renderer/index.html',
    './src/renderer/src/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        // Primary Enterprise Blue Design System (Manager-Approved Reference)
        primary: {
          DEFAULT: '#1765BD',
          hover: '#1455A0',
          light: '#EAF3FF',
          muted: '#DBEAFE'
        },
        erp: {
          bg: '#F5F6F8',
          surface: '#FFFFFF',
          header: '#F8FAFC',
          border: '#E2E6EB',
          text: '#161E2D',
          secondary: '#687385',
          muted: '#8A94A4'
        },
        sidebar: {
          DEFAULT: '#FFFFFF',
          hover: '#F5F6F8',
          active: '#EAF3FF',
          border: '#E2E6EB'
        },
        // Preserved compatibility tokens for incremental module migration
        charcoal: {
          950: '#0F0F0F',
          900: '#161E2D',
          850: '#1A1A1A',
          800: '#222222',
          700: '#303030',
          600: '#404040',
          500: '#525252'
        },
        gold: {
          DEFAULT: '#F5B400',
          hover: '#D99E00',
          light: '#FFFBEB',
          muted: '#FEF3C7',
          dark: '#B45309'
        },
        earth: {
          brown: '#8D6E63',
          taupe: '#A1887F',
          light: '#D7CCC8'
        },
        navy: {
          900: '#161E2D',
          800: '#1E293B',
          700: '#334155',
          600: '#475569'
        },
        qbblue: {
          DEFAULT: '#1765BD',
          hover: '#1455A0',
          light: '#EAF3FF',
          dark: '#1455A0'
        },
        qbgray: {
          bg: '#F5F6F8',
          border: '#E2E6EB',
          surface: '#FFFFFF',
          text: '#161E2D',
          muted: '#687385'
        },
        qbsuccess: '#16B981',
        qbwarning: '#F59E0B',
        qbdanger: '#DC2626',
        qbinfo: '#3B82F6'
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace']
      }
    }
  },
  plugins: []
};
