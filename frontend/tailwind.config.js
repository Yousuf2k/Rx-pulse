/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './js/**/*.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif']
      },
      colors: {
        ink: 'var(--ink)',
        muted: 'var(--mute)',
        a1: 'var(--a1)',
        a2: 'var(--a2)',
        a3: 'var(--a3)',
        a4: 'var(--a4)',
        good: 'var(--good)',
        alert: 'var(--alert)'
      },
      borderRadius: {
        '3xl': '1.5rem',
        '4xl': '2rem'
      },
      boxShadow: {
        glass: 'var(--shadow)',
        lift: '0 18px 40px var(--glow), var(--shadow)'
      },
      keyframes: {
        rise: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'none' }
        },
        float: {
          '50%': { transform: 'translateY(-6px)' }
        },
        pop: {
          '50%': { transform: 'scale(1.12)' }
        }
      },
      animation: {
        rise: 'rise .5s cubic-bezier(.2,.8,.2,1) both',
        float: 'float 4.5s ease-in-out infinite',
        pop: 'pop 2s ease-in-out infinite'
      }
    }
  },
  plugins: []
};
