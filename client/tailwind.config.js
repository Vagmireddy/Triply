/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#172B4D',
          50: '#EAF0FB',
          100: '#D5E0F7',
          200: '#AAC2EF',
          300: '#80A3E7',
          400: '#5585DF',
          600: '#1E3A6E',
          700: '#14295A',
          800: '#0F1D3D',
          900: '#091226',
        },
        blue: {
          primary: '#356AE6',
          50: '#EEF4FF',
          100: '#DCEBFF',
          200: '#BAD5FF',
          300: '#89B4FF',
          400: '#5490FF',
          500: '#356AE6',
          600: '#2755C4',
          700: '#1E429F',
          800: '#16307A',
          900: '#0F2057',
        },
        sky: '#DCEBFF',
        offwhite: '#F8FAFC',
        'text-primary': '#182230',
        'text-secondary': '#64748B',
        accent: '#F59E0B',
      },
      fontFamily: {
        heading: ['Manrope', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(20px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pulseSoft: { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.7' } },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-overlay': 'linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(23,43,77,0.6) 100%)',
      },
      boxShadow: {
        'card': '0 4px 24px rgba(23, 43, 77, 0.08)',
        'card-hover': '0 8px 40px rgba(23, 43, 77, 0.14)',
        'nav': '0 2px 20px rgba(23, 43, 77, 0.06)',
      },
    },
  },
  plugins: [],
};
