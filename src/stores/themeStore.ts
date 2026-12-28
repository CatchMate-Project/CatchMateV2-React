import { create } from 'zustand';

// 다크모드 기능은 제거됨. light 로 고정한다.
// 코드 곳곳의 `dark:` Tailwind prefix 는 <html> 에 `dark` 클래스가 없으면 매칭되지 않으므로
// 별도로 제거하지 않아도 무력화된다.
const STORAGE_KEY = 'catchmate.theme';

if (typeof document !== 'undefined') {
  document.documentElement.classList.remove('dark');
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

type ThemeState = {
  mode: 'light';
  toggle: () => void;
  set: (m: 'light') => void;
};

export const useTheme = create<ThemeState>(() => ({
  mode: 'light',
  toggle: () => {
    /* no-op: 다크모드 제거 */
  },
  set: () => {
    /* no-op: 다크모드 제거 */
  },
}));
