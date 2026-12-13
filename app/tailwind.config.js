/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bl: {
          'primary': 'rgb(var(--bl-primary) / <alpha-value>)',
          'primary-ink': 'rgb(var(--bl-primary-ink) / <alpha-value>)',
          'secondary': 'rgb(var(--bl-secondary) / <alpha-value>)',
          'accent': 'rgb(var(--bl-accent) / <alpha-value>)',
          'canvas': 'rgb(var(--bl-canvas) / <alpha-value>)',
          'surface': 'rgb(var(--bl-surface) / <alpha-value>)',
          'raised': 'rgb(var(--bl-raised) / <alpha-value>)',
          'ink': 'rgb(var(--bl-ink) / <alpha-value>)',
          'muted': 'rgb(var(--bl-muted) / <alpha-value>)',
          'line': 'rgb(var(--bl-line) / <alpha-value>)',
          'field': 'rgb(var(--bl-field) / <alpha-value>)',
          'wash': 'rgb(var(--bl-wash) / <alpha-value>)',
          'action': 'rgb(var(--bl-action) / <alpha-value>)',
          'action-hover': 'rgb(var(--bl-action-hover) / <alpha-value>)',
          'on-action': 'rgb(var(--bl-on-action) / <alpha-value>)',
          'scrim': 'rgb(var(--bl-scrim) / <alpha-value>)',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Playfair Display', 'serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
        'scale-in': 'scaleIn 0.3s ease-out',
        'pulse-soft': 'pulseSoft 2s infinite',
        'float': 'float 3s ease-in-out infinite',
        'shimmer': 'shimmer 1.5s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      boxShadow: {
        'soft': '0 2px 12px rgb(var(--bl-scrim) / 0.08)',
        'card': '0 4px 20px rgb(var(--bl-scrim) / 0.09)',
        'elevated': '0 8px 28px rgb(var(--bl-scrim) / 0.12)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'shimmer': 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
      },
    },
  },
  plugins: [],
}
