/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ivory: '#F4F1E9',
        charcoal: '#252923',
        olive: '#78816B',
        terracotta: '#C47759',
        warmGrey: '#E8E5DD',
        secondaryText: '#70736B',
        brand: {
          dark: '#252923',
          surface: '#F4F1E9',
          card: '#FFFFFF',
          border: '#E8E5DD',
          olive: '#78816B',
          terracotta: '#C47759',
          blue: '#2563EB',
          emerald: '#10B981',
          amber: '#F59E0B'
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        serif: ['DM Serif Display', 'Georgia', 'serif'],
      }
    },
  },
  plugins: [],
}
