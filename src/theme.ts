import { useEffect, useState } from 'react';

export type ThemePref = 'light' | 'dark' | 'system';
const KEY = 'drillplan.theme'; // separate from the progress key `drillplan.v2`, which is never touched here

export function readPref(): ThemePref {
  try { const v = localStorage.getItem(KEY); if (v === 'light' || v === 'dark' || v === 'system') return v; } catch { /* storage unavailable */ }
  return 'light'; // bright theme by default
}
const systemDark = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
export const resolve = (p: ThemePref): 'light' | 'dark' => (p === 'system' ? (systemDark() ? 'dark' : 'light') : p);

export function applyTheme(p: ThemePref) {
  const t = resolve(p), root = document.documentElement;
  root.dataset.theme = t;
  root.style.colorScheme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#151a12' : '#f5f3e9');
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
  const set = (p: ThemePref) => { try { localStorage.setItem(KEY, p); } catch { /* ignore */ } setPref(p); };
  return [pref, set];
}
