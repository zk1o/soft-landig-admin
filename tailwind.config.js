
/** @type {import('tailwindcss').Config} */
export default {
  content: [
  './index.html',
  './src/**/*.{js,ts,jsx,tsx}'
],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0F2A44',
          light: '#1A3F63',
          dark: '#0B1F33',
          card: '#132D47',
        },
        gold: {
          DEFAULT: '#C5A55A',
          light: '#D4B872',
          dark: '#A68A45',
        },
        cream: {
          DEFAULT: '#F8F5EF',
          dark: '#E8E2D6',
        }
      },
      fontFamily: {
        cairo: ['Cairo', 'sans-serif'],
        montserrat: ['Montserrat', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
