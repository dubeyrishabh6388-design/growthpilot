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
        brand: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316', // Vibrant signature orange
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
        },
        sage: {
          50: '#f8faf8',  // Clean canvas off-white
          100: '#f1f5f1', // Elevated soft tint
          200: '#edf2ee', // Card surface from screenshot
          300: '#dce5dc', // Delicate pill & card border
          400: '#c2d1c2',
          500: '#8ba38b',
          600: '#5c735c',
          700: '#3f4f3f',
          800: '#253025',
          900: '#111814', // Deep solid charcoal heading
        },
      }
    },
  },
  plugins: [],
}
