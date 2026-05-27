import forms from '@tailwindcss/forms';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#070912',
        panel: '#101522',
        accent: '#6d5dfc'
      },
      boxShadow: {
        glow: '0 0 50px rgba(109, 93, 252, 0.25)'
      }
    }
  },
  plugins: [forms]
};
