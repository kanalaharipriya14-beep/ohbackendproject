/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Futuristic dark surfaces
        void: '#070812',
        navy: {
          DEFAULT: '#0B1020',
          950: '#070812',
          900: '#0B1020',
          800: '#11182D',
          700: '#1A2340',
        },
        // Electric Purple primary accent (#8B5CF6)
        brand: {
          50: 'rgba(139, 92, 246, 0.12)',
          100: 'rgba(139, 92, 246, 0.2)',
          200: 'rgba(139, 92, 246, 0.35)',
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
          700: '#6D28D9',
          800: '#5B21B6',
          900: '#4C1D95',
        },
        // Neon Blue (#3B82F6) & Cyan (#22D3EE)
        neonblue: '#3B82F6',
        cyanaccent: '#22D3EE',
        violetaccent: '#8B5CF6',
        surface: '#070812',
        success: '#10B981',
        warning: '#F59E0B',
        danger: '#EF4444',
      },
      boxShadow: {
        soft: '0 8px 32px -8px rgba(0, 0, 0, 0.55)',
        card: '0 16px 40px -12px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(139, 92, 246, 0.14)',
        glow: '0 0 24px -4px rgba(139, 92, 246, 0.55), 0 0 42px -12px rgba(34, 211, 238, 0.35)',
        'glow-cyan': '0 0 22px -4px rgba(34, 211, 238, 0.45)',
        'glow-blue': '0 0 22px -4px rgba(59, 130, 246, 0.45)',
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'float-delayed': 'float 7s ease-in-out 2s infinite',
        'pulse-slow': 'pulse 6s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
};
