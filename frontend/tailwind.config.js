/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#0a1628',
          900: '#0f1f3a',
          800: '#162b4d',
          700: '#1e3a66',
        },
      },
    },
  },
  plugins: [],
};
