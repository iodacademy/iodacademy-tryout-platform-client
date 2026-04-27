import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1d4ed8', 
          hover: '#1e40af',   
          dark: '#1e3a8a',    
          deeper: '#172554',  
        },
        background: '#F8FAFC',
        surface: {
          DEFAULT: '#F8FAFC',
          variant: '#F1F5F9',
          container: '#FFFFFF',
          "container-high": '#F1F5F9',
        },
        "on-surface": '#0F172A',
        "on-surface-variant": '#64748B',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'sans-serif'],
      },
      boxShadow: {
        'premium': '0 10px 30px -10px rgba(0, 0, 0, 0.05), 0 4px 10px -5px rgba(0, 0, 0, 0.02)',
        'premium-hover': '0 20px 40px -15px rgba(29, 78, 216, 0.1), 0 8px 20px -10px rgba(29, 78, 216, 0.05)',
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
      },
      spacing: {
        unit: '8px',
        gutter: '24px',
        "section-gap": '48px',
        "container-margin": '32px',
        "card-padding": '24px',
      },
      borderRadius: {
        DEFAULT: '0.5rem',
        md: '0.75rem',
        lg: '1rem',
        xl: '1.25rem',
        '2xl': '1.5rem',
        full: '9999px',
      }
    },
  },
  plugins: [],
};

export default config;