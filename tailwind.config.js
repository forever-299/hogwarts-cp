/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        night: {
          950: '#05060f',
          900: '#080a18',
          850: '#0c0f22',
          800: '#12152e',
          700: '#1b1f42',
          600: '#2a2f58',
        },
        gold: {
          200: '#f7ebc3',
          300: '#f0d98c',
          400: '#e6c76a',
          500: '#d3a625',
          600: '#b8860b',
        },
        parchment: '#e8dcc0',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Menlo', 'monospace'],
      },
      animation: {
        'float-slow': 'float 14s ease-in-out infinite',
        'float-slower': 'float 22s ease-in-out infinite',
        'twinkle': 'twinkle 4s ease-in-out infinite',
        'fade-up': 'fadeUp 0.7s ease-out both',
        'drift': 'drift 26s linear infinite alternate',
        'flicker': 'flicker 3.2s ease-in-out infinite',
        'shimmer': 'shimmer 6s linear infinite',
        'parallax': 'parallax 60s linear infinite',
        'reveal': 'reveal 1s ease-out both',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0) translateX(0)' },
          '50%': { transform: 'translateY(-24px) translateX(12px)' },
        },
        twinkle: {
          '0%, 100%': { opacity: '0.15' },
          '50%': { opacity: '0.9' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        drift: {
          '0%': { transform: 'translateX(-8%)' },
          '100%': { transform: 'translateX(8%)' },
        },
        flicker: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '25%': { opacity: '0.85', transform: 'scale(0.97)' },
          '50%': { opacity: '0.95', transform: 'scale(1.02)' },
          '75%': { opacity: '0.88', transform: 'scale(0.99)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        parallax: {
          '0%': { transform: 'scale(1.1) translateY(0)' },
          '100%': { transform: 'scale(1.1) translateY(-3%)' },
        },
        reveal: {
          '0%': { opacity: '0', transform: 'scale(1.04)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
};
