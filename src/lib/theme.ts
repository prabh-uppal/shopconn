export type AppTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'shopconn-theme';
export const THEME_EVENT_NAME = 'shopconn-theme-change';

export function getSavedTheme(): AppTheme {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  return saved === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme: AppTheme): void {
  if (typeof window === 'undefined') return;
  const root = window.document.documentElement;
  const isDark = theme === 'dark';
  root.classList.toggle('dark', isDark);
  root.classList.toggle('light', !isDark);

  const metaTheme = window.document.getElementById('app-theme-color');
  if (metaTheme) {
    metaTheme.setAttribute('content', isDark ? '#0f0f11' : '#ffffff');
  }

  window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  window.dispatchEvent(new CustomEvent<AppTheme>(THEME_EVENT_NAME, { detail: theme }));
}
