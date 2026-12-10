import { migratePref, THEMES, THEME_BG, SWATCH } from '../src/theme';
let fails = 0;
const eq = (n: string, a: unknown, b: unknown) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${ok ? '' : ` — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`}`); };
eq('old light -> white', migratePref('light'), 'white');
eq('dark kept', migratePref('dark'), 'dark');
eq('system kept', migratePref('system'), 'system');
eq('nothing stored -> white', migratePref(null), 'white');
eq('garbage -> white', migratePref('<script>'), 'white');
for (const t of THEMES) eq(`${t} round-trips`, migratePref(t), t);
eq('every theme has bg + swatch', THEMES.filter(t => !THEME_BG[t] || !SWATCH[t]), []);
if (fails) { console.log(`${fails} failed`); process.exit(1); }
