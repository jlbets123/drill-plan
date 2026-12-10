import { useEffect, useState } from 'react';

export type ThemeName = 'white' | 'slate' | 'dark' | 'sand';
export type ThemePref = ThemeName | 'system';
export const THEMES: ThemeName[] = ['white', 'slate', 'dark', 'sand'];
export const THEME_KEY = 'drillplan.theme'; // separate from the progress key `drillplan.v2`, which is never touched here
// Browser bar / html background per theme (keep in sync with --bg in index.css)
export const THEME_BG: Record<ThemeName, string> = { white: '#ffffff', slate: '#e8edf3', dark: '#151a12', sand: '#f5f3e9' };
// Swatches for the picker: [background, surface, accent]
export const SWATCH: Record<ThemeName, [string, string, string]> = {
  white: ['#ffffff', '#f2f3f1', '#4b6a24'], slate: ['#e8edf3', '#ffffff', '#2c5282'],
  dark: ['#151a12', '#222a1b', '#c7d36f'], sand: ['#f5f3e9', '#ffffff', '#53692b'],
};

/** Map any stored value (incl. the old 'light') to a current preference. */
export function migratePref(v: string | null): ThemePref {
  if (v === 'light') return 'white';
  if (v === 'system' || (THEMES as string[]).includes(v ?? '')) return v as ThemePref;
  return 'white'; // clean white by default
}
export function readPref(): ThemePref {
  try {
    const raw = localStorage.getItem(THEME_KEY), p = migratePref(raw);
    if (raw !== null && raw !== p) localStorage.setItem(THEME_KEY, p);
    return p;
  } catch { return 'white'; }
}
const systemDark = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
export const resolve = (p: ThemePref): ThemeName => (p === 'system' ? (systemDark() ? 'dark' : 'white') : p);

export function applyTheme(p: ThemePref) {
  const t = resolve(p), root = document.documentElement;
  root.dataset.theme = t;
  root.style.colorScheme = t === 'dark' ? 'dark' : 'light';
  root.style.background = THEME_BG[t];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_BG[t]);
}

export function useTheme(): [ThemePref, (p: ThemePref) => void] {
  const [pref, setPref] = useState<ThemePref>(readPref);
  useEffect(() => {
    applyTheme(pref);
    if (pref !== 'system' || typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-color-scheme: dark)'), on = () => applyTheme('system');
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [pref]);
  const set = (p: ThemePref) => { try { localStorage.setItem(THEME_KEY, p); } catch { /* ignore */ } setPref(p); };
  return [pref, set];
}
