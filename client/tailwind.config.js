/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#fdf8f0',
          100: '#faefd9',
          200: '#f4dab0',
          300: '#ecc07f',
          400: '#e39f4c',
          500: '#d4822a',
          600: '#c06820',
          700: '#9e4f1c',
          800: '#7f3f1e',
          900: '#68351b',
        },
      },
    },
  },
  plugins: [],
};
