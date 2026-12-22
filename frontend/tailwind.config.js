/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        canvas: '#090B16',
        surface: '#111629',
        elevated: '#19213A',
        primary: '#8B5CF6',
        secondary: '#6366F1',
        accent: '#22D3EE',
        success: '#22C55E',
        danger: '#EF4444',
        ink: '#F8FAFC',
        muted: '#94A3B8',
      },
    },
  },
  plugins: [],
}