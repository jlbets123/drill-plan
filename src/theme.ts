import { useEffect, useState } from 'react';

/** Two looks: Light (M1) and Dark (M2). "Auto" follows the phone (prefers-color-scheme) and is the default. */
export type ThemeName = 'light' | 'dark';
export type ThemePref = ThemeName | 'auto';
export const THEMES: ThemeName[] = ['light', 'dark'];
export const PREFS: ThemePref[] = ['auto', 'light', 'dark'];
export const THEME_KEY = 'drillplan.theme'; // separate from the progress key `drillplan.v2`, which is never touched here
// Browser bar / html background per theme (keep in sync with --bg in index.css)
export const THEME_BG: Record<ThemeName, string> = { light: '#fafaf8', dark: '#0c0d0b' };

/**
 * Map any stored value to a current preference.
 * Old themes: 'white', 'sand' (beige), 'slate' (light blue-grey) and the original 'light' -> 'light'; 'dark' -> 'dark';
 * 'system' -> 'auto'; nothing stored or anything unknown -> 'auto'.
 */
export function migratePref(v: string | null): ThemePref {
  switch (v) {
    case 'light': case 'white': case 'sand': case 'beige': case 'slate': return 'light';
    case 'dark': return 'dark';
    case 'auto': case 'system': return 'auto';
    default: return 'auto';
  }
}
/** Every stored value migratePref understands (current and old names); a backup holding one of these is valid. */
export const KNOWN_THEME_VALUES = ['light', 'dark', 'auto', 'system', 'white', 'sand', 'slate', 'beige'];
export function readPref(): ThemePref {
  try {
    const raw = localStorage.getItem(THEME_KEY), p = migratePref(raw);
    if (raw !== null && raw !== p) localStorage.setItem(THEME_KEY, p);
    return p;
  } catch { return 'auto'; }
}
const systemDark = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
export const resolve = (p: ThemePref, dark = systemDark()): ThemeName => (p === 'auto' ? (dark ? 'dark' : 'light') : p);

export function applyTheme(p: ThemePref) {
  const t = resolve(p), root = document.documentElement;
  root.dataset.theme = t;
  root.style.colorScheme = t;
  root.style.background = THEME_BG[t];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_BG[t]);
}

export function useTheme(): [ThemePref, (p: ThemePref) => void] {
  const [pref, setPref] = useState<ThemePref>(readPref);
  useEffect(() => {
    applyTheme(pref);
    if (pref !== 'auto' || typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-color-scheme: dark)'), on = () => applyTheme('auto');
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [pref]);
  const set = (p: ThemePref) => { try { localStorage.setItem(THEME_KEY, p); } catch { /* ignore */ } setPref(p); };
  return [pref, set];
}
