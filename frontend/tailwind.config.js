/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './js/**/*.js',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#ECFDF7',
          100: '#D3F8E8',
          200: '#A9EFD3',
          300: '#71E0B8',
          400: '#37C999',
          500: '#16A87C',
          600: '#0B8563',
          700: '#0B6A51',
          800: '#0C5543',
          900: '#0B4638',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
