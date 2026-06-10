/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class', // allows switching themes with 'dark' class
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          blue: '#3B82F6',
          green: '#10B981',
          indigo: '#6366F1',
          pink: '#EC4899',
          violet: '#8B5CF6',
          orange: '#F97316',
        },
      },
    },
  },
  plugins: [],
};
