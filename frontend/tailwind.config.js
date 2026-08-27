/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        asr: {
          bg: '#0B0E14',
          panel: '#121722',
          line: '#1E2635',
          text: '#E6EAF2',
          sub: '#8A93A6',
          accent: '#3DDC97',   // "go" green — approved/ready
          warn: '#F2B84B',     // in progress / due soon
          danger: '#E5556B',   // overdue / blocked
          brand: '#5B8CFF',    // primary actions
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
