/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary:  { DEFAULT: '#6366f1', dark: '#4f46e5', light: '#a5b4fc' },
        success:  { DEFAULT: '#22c55e', light: '#bbf7d0' },
        warning:  { DEFAULT: '#f59e0b', light: '#fef3c7' },
        danger:   { DEFAULT: '#ef4444', light: '#fee2e2' },
        surface:  { DEFAULT: '#0f172a', card: '#1e293b', border: '#334155' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      animation: {
        'fade-in':    'fadeIn .35s ease-out',
        'slide-up':   'slideUp .4s ease-out',
        'pulse-slow': 'pulse 3s infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
}
