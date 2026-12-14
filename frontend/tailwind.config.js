/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#fdfbf7',
          100: '#faf6ee',
          200: '#f3ead8',
          300: '#ebdcc0',
          400: '#e0c89d',
        },
        ivory: '#fffdf8',
        beige: {
          100: '#f0e6d6',
          200: '#e3d3b8',
          300: '#d4bd96',
        },
        gold: {
          400: '#c9a24b',
          500: '#b6902f',
          600: '#9a7726',
        },
        brown: {
          600: '#6b4a32',
          700: '#543a28',
          800: '#3e2b1d',
          900: '#2a1d13',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'serif'],
        body: ['"Jost"', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -4px rgba(84, 58, 40, 0.15)',
        card: '0 2px 12px -2px rgba(84, 58, 40, 0.12)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
