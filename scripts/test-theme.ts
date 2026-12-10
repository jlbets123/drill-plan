import { migratePref, resolve, THEMES, PREFS, THEME_BG } from '../src/theme';
let fails = 0;
const eq = (n: string, a: unknown, b: unknown) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${ok ? '' : ` — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`}`); };
// Migration of every value an older version could have stored
eq('old light -> light', migratePref('light'), 'light');
eq('white -> light', migratePref('white'), 'light');
eq('sand (beige) -> light', migratePref('sand'), 'light');
eq('beige -> light', migratePref('beige'), 'light');
eq('slate -> light', migratePref('slate'), 'light');
eq('dark -> dark', migratePref('dark'), 'dark');
eq('system -> auto', migratePref('system'), 'auto');
eq('nothing stored -> auto', migratePref(null), 'auto');
eq('garbage -> auto', migratePref('<script>'), 'auto');
for (const t of PREFS) eq(`${t} round-trips`, migratePref(t), t);
// Auto follows the phone
eq('auto + dark phone -> dark', resolve('auto', true), 'dark');
eq('auto + light phone -> light', resolve('auto', false), 'light');
eq('explicit light ignores phone', resolve('light', true), 'light');
eq('explicit dark ignores phone', resolve('dark', false), 'dark');
eq('every theme has a bg colour', THEMES.filter(t => !/^#[0-9a-f]{6}$/.test(THEME_BG[t])), []);
if (fails) { console.log(`${fails} failed`); process.exit(1); }
