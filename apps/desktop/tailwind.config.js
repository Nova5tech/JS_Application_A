/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/renderer/index.html',
    './src/renderer/src/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        // QuarryBooks Approved Brand Palette
        primary: {
          DEFAULT: '#087A40',
          hover: '#066536',
          dark: '#064E2B',
          active: '#DCF5E5',
          light: '#E8F7EE',
          muted: '#DCF5E5'
        },
        erp: {
          bg: '#F5F7F8',
          surface: '#FFFFFF',
          header: '#FFFFFF',
          border: '#DDE3E8',
          divider: '#E5E7EB',
          text: '#101828',
          secondary: '#526071',
          muted: '#667085'
        },
        sidebar: {
          DEFAULT: '#FFFFFF',
          hover: '#F5F7F8',
          active: '#DCF5E5',
          border: '#DDE3E8'
        },
        // Compatibility tokens mapped to QuarryBooks palette
        charcoal: {
          950: '#0F172A',
          900: '#101828',
          850: '#1E293B',
          800: '#1F2937',
          700: '#334155',
          600: '#526071',
          500: '#667085'
        },
        gold: {
          DEFAULT: '#D9A62E',
          hover: '#B7791F',
          light: '#FEF9E7',
          muted: '#FEF3C7',
          dark: '#975A16'
        },
        earth: {
          brown: '#8D6E63',
          taupe: '#A1887F',
          light: '#D7CCC8'
        },
        navy: {
          900: '#101828',
          800: '#1E293B',
          700: '#334155',
          600: '#526071'
        },
        qbblue: {
          DEFAULT: '#087A40',
          hover: '#066536',
          light: '#E8F7EE',
          dark: '#064E2B'
        },
        qbgray: {
          bg: '#F5F7F8',
          border: '#DDE3E8',
          surface: '#FFFFFF',
          text: '#101828',
          muted: '#667085'
        },
        qbsuccess: '#16A34A',
        qbwarning: '#D97706',
        qbdanger: '#DC2626',
        qbinfo: '#2563EB'
      },
      fontFamily: {
        display: ["'DM Sans Variable'", "'DM Sans'", 'system-ui', '-apple-system', 'sans-serif'],
        sans: ["'Source Sans 3 Variable'", "'Source Sans 3'", 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace']
      }
    }
  },
  plugins: []
};
