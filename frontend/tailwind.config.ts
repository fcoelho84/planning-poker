import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        casino: {
          bg: '#0f1f17',
          surface: '#1a2e24',
          green: '#2d6a4f',
          gold: '#c9a84c',
          goldMuted: '#8b7355',
          text: '#e8efe9',
          muted: '#9bb5a3',
        },
      },
      fontFamily: {
        display: ['Georgia', 'serif'],
      },
      boxShadow: {
        casino: '0 8px 24px rgba(0, 0, 0, 0.35)',
      },
      animation: {
        'particle-float': 'particleFloat 5s ease-in-out infinite',
        'slot-spin': 'spin 2.5s ease-in-out forwards',
      },
      keyframes: {
        spin: {
          '0%': {
            filter: 'blur(6px)',
            transform: 'translateY(0%)',
          },
          '60%': { filter: 'blur(6px)' },
          '80%': { filter: 'blur(4px)' },
          '100%': {
            transform: 'translateY(calc(-1000%))',
            filter: 'blur(0px)',
          },
        },
        particleFloat: {
          '0%': {
            transform: 'translateY(0px) translateX(0px) scale(1)',
            opacity: '0.2',
          },
          '25%': {
            transform: 'translateY(-30px) translateX(15px) scale(1.2)',
            opacity: '0.4',
          },
          '50%': {
            transform: 'translateY(-15px) translateX(-10px) scale(0.8)',
            opacity: '0.6',
          },
          '75%': {
            transform: 'translateY(-25px) translateX(12px) scale(1.1)',
            opacity: '0.3',
          },
          '100%': {
            transform: 'translateY(0px) translateX(0px) scale(1)',
            opacity: '0.2',
          },
        }
      },
    },
  },
  plugins: [],
} satisfies Config;
