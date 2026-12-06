import type { ThemeChoice } from '../core/types';

const CACHE_KEY = 'deskbuddy.theme';

/** Apply a theme choice to <html>. "system" follows the OS via prefers-color-scheme. */
export function applyTheme(choice: ThemeChoice): void {
  const root = document.documentElement;
  if (choice === 'system') delete root.dataset.theme;
  else root.dataset.theme = choice;
  try {
    localStorage.setItem(CACHE_KEY, choice);
  } catch {
    // storage blocked; the theme still applies for this page
  }
}

/** Called before the first render so pages never flash the wrong theme. */
export function bootTheme(): void {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached === 'light' || cached === 'dark') document.documentElement.dataset.theme = cached;
  } catch {
    // ignore
  }
}

/** Whether the page is currently drawn dark (resolves "system"). */
export function isDark(choice: ThemeChoice): boolean {
  if (choice === 'dark') return true;
  if (choice === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}
