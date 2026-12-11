// tailwind.config.js
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
const pair = (DEFAULT, dark) => ({ DEFAULT, dark });

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1D1A39',
        primary: pair('#4B3FD1', '#32289A'),
        highlight: pair('#FFD84D', '#D9AE12'),
        success: pair('#0E7C66', '#095646'),
        danger: pair('#C4363B', '#8F2227'),
        flame: pair('#FF8A4C', '#D9632A'),
        boss: pair('#1D1A39', '#4B3FD1'),
        bg: v('bg'),
        surface: v('surface'),
        border: v('border'),
        text: v('text'),
        muted: v('muted'),
      },
      fontFamily: {
        sans: ['Nunito', '"IBM Plex Sans Arabic"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
