/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Space Grotesk', 'sans-serif'],
        display: ['Orbitron', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        cyan: {
          400: '#00D4FF',
          500: '#00B8D9',
        },
        neon: {
          cyan: '#00D4FF',
          green: '#00FF88',
          red: '#FF3366',
          yellow: '#FFB800',
        },
        dark: {
          950: '#020408',
          900: '#050B14',
          800: '#080F1C',
          700: '#0D1626',
          600: '#111E30',
        },
      },
      animation: {
        'pulse-slow': 'pulse 4s ease-in-out infinite',
        'glow-cyan': 'glowCyan 2s ease-in-out infinite alternate',
        'glow-green': 'glowGreen 2s ease-in-out infinite alternate',
        'float': 'float 6s ease-in-out infinite',
        'float-delayed': 'float 6s ease-in-out 2s infinite',
        'scan': 'scan 3s linear infinite',
        'fade-in-up': 'fadeInUp 0.7s ease-out forwards',
        'fade-in-left': 'fadeInLeft 0.7s ease-out forwards',
        'fade-in-right': 'fadeInRight 0.7s ease-out forwards',
        'text-glow': 'textGlow 2s ease-in-out infinite alternate',
        'heartbeat': 'heartbeat 1.5s ease-in-out infinite',
        'spin-slow': 'spin 8s linear infinite',
        'ping-slow': 'ping 3s ease-in-out infinite',
        'gradient-shift': 'gradientShift 5s ease infinite',
        'slide-down': 'slideDown 0.5s ease-out forwards',
        'counter': 'counterUp 0.8s ease-out forwards',
        'border-glow': 'borderGlow 3s ease-in-out infinite',
        'ecg': 'ecg 2s ease-in-out infinite',
      },
      keyframes: {
        glowCyan: {
          '0%': { boxShadow: '0 0 10px rgba(0,212,255,0.3), 0 0 20px rgba(0,212,255,0.1)' },
          '100%': { boxShadow: '0 0 30px rgba(0,212,255,0.7), 0 0 60px rgba(0,212,255,0.3), 0 0 100px rgba(0,212,255,0.1)' },
        },
        glowGreen: {
          '0%': { boxShadow: '0 0 10px rgba(0,255,136,0.3)' },
          '100%': { boxShadow: '0 0 30px rgba(0,255,136,0.7), 0 0 60px rgba(0,255,136,0.3)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '33%': { transform: 'translateY(-18px) rotate(1.5deg)' },
          '66%': { transform: 'translateY(-8px) rotate(-1deg)' },
        },
        scan: {
          '0%': { top: '-2px' },
          '100%': { top: '100%' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(50px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInLeft: {
          '0%': { opacity: '0', transform: 'translateX(-50px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        fadeInRight: {
          '0%': { opacity: '0', transform: 'translateX(50px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        textGlow: {
          '0%': { textShadow: '0 0 10px rgba(0,212,255,0.5), 0 0 20px rgba(0,212,255,0.2)' },
          '100%': { textShadow: '0 0 20px rgba(0,212,255,1), 0 0 40px rgba(0,212,255,0.6), 0 0 80px rgba(0,212,255,0.3)' },
        },
        heartbeat: {
          '0%, 100%': { transform: 'scale(1)' },
          '14%': { transform: 'scale(1.15)' },
          '28%': { transform: 'scale(1)' },
          '42%': { transform: 'scale(1.1)' },
          '70%': { transform: 'scale(1)' },
        },
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        counterUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        borderGlow: {
          '0%, 100%': { borderColor: 'rgba(0,212,255,0.2)' },
          '50%': { borderColor: 'rgba(0,212,255,0.6)' },
        },
        ecg: {
          '0%': { strokeDashoffset: '1000' },
          '100%': { strokeDashoffset: '0' },
        },
      },
      backgroundSize: {
        '300%': '300%',
      },
    },
  },
  plugins: [require("daisyui")],
  daisyui: {
    themes: [
      {
        medichain: {
          "primary": "#00D4FF",
          "secondary": "#00FF88",
          "accent": "#FF3366",
          "neutral": "#E2E8F0",
          "base-100": "#050B14",
          "base-200": "#080F1C",
          "base-300": "#0D1626",
          "info": "#00D4FF",
          "success": "#00FF88",
          "warning": "#FFB800",
          "error": "#FF3366",
        },
      },
    ],
  },
}
