/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 메인 브랜드 = 인디고 (매칭/소셜 톤)
        brand: {
          DEFAULT: '#4F46E5', // indigo-600
          light: '#6366F1', // indigo-500
          dark: '#4338CA', // indigo-700
        },
        // surface (슬레이트 워밍업, 어둡지만 검정 아님)
        stadium: {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          900: '#1E293B', // slate-800
          950: '#0F172A', // slate-900
        },
        diamond: {
          50: '#FFFBEB',
          400: '#FBBF24', // 흙 베이스라인
          500: '#F59E0B',
          700: '#B45309',
        },
        // KBO 팀 컬러 (CSS 변수로 동적 주입할 수 있게 별도 alias도 둠)
        team: {
          DEFAULT: 'var(--team-primary, #16A34A)',
          primary: 'var(--team-primary, #16A34A)',
          accent: 'var(--team-accent, #22C55E)',
          secondary: 'var(--team-secondary, #0B1B14)',
        },
      },
      backgroundImage: {
        'team-hero':
          'linear-gradient(120deg, var(--team-primary, #4F46E5) 0%, var(--team-accent, #6366F1) 100%)',
        'scoreboard':
          'linear-gradient(135deg, #0F172A 0%, #1E293B 60%, #243349 100%)',
      },
      boxShadow: {
        'glow-team': '0 8px 30px -10px var(--team-primary, rgba(79,70,229,0.55))',
        card: '0 4px 16px -6px rgba(15, 23, 42, 0.08)',
        'card-dark': '0 4px 20px -6px rgba(0,0,0,0.6)',
      },
      fontFamily: {
        // 본문과 동일한 스택을 사용해 한/영 일관성 유지. 디스플레이 느낌은 weight/uppercase로 표현.
        display: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          '"Noto Sans KR"',
          'sans-serif',
        ],
      },
      animation: {
        'pulse-live': 'pulse-live 1.6s ease-in-out infinite',
        'marquee': 'marquee 30s linear infinite',
      },
      keyframes: {
        'pulse-live': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.55', transform: 'scale(1.15)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
    },
  },
  plugins: [],
};
