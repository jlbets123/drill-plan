import { generate, estimateMin, FIT_SLACK, type Answers } from '../src/plan';
import { defAnswers } from '../src/state';
import { parseBackup, makeBackup } from '../src/backup';
import { migratePref } from '../src/theme';
import { sanitizeMeasures } from '../src/measures';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) fails++; console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${c ? '' : ' — ' + d}`); };

// Non-progression plans fit the chosen minutes (QA M3: 20 min beginner used to be ~12).
for (const level of ['beginner', 'intermediate', 'advanced']) for (const minutes of [15, 20]) for (const days of [2, 3, 5]) {
  const a: Answers = { ...defAnswers, goal: 'fit', level, age: '30-39', place: 'home', days, minutes, focus: ['core'] };
  const est = generate(a, 1).filter(d => !d.deload).map(d => estimateMin(d));
  ok(`${level} ${minutes} min x${days}: sessions within ±3 of the target`, Math.min(...est) >= minutes - 3 && Math.max(...est) <= minutes + FIT_SLACK, est.join(','));
}
for (const minutes of [30, 45]) {
  const a: Answers = { ...defAnswers, goal: 'fit', level: 'beginner', age: '30-39', place: 'home', days: 3, minutes, focus: ['core'] };
  const est = generate(a, 1).filter(d => !d.deload).map(d => estimateMin(d));
  ok(`beginner ${minutes} min never over the slack`, Math.max(...est) <= minutes + FIT_SLACK, est.join(','));
}
{
  const a: Answers = { ...defAnswers, goal: 'fit', level: 'beginner', age: '30-39', place: 'home', days: 3, minutes: 20, focus: ['core'] };
  const p = generate(a, 1); const w4 = p.filter(d => d.deload).map(d => estimateMin(d)), w3 = p.filter(d => d.week === 3).map(d => estimateMin(d));
  ok('deload week stays lighter than week 3', Math.max(...w4) < Math.min(...w3), `${w4} vs ${w3}`);
}

// Backup import accepts every legacy theme name and migrates it (QA M4).
const base = { app: 'drill-plan', format: 1, exportedAt: '2026-11-01T00:00:00Z' };
const st = { stage: 'app', step: 0, a: { goal: 'fit', level: 'beginner', age: '30-39', place: 'home', days: 3, minutes: 20, focus: ['core'], units: 'metric' }, done: {} };
for (const [t, want] of [['white', 'light'], ['sand', 'light'], ['slate', 'light'], ['beige', 'light'], ['light', 'light'], ['dark', 'dark'], ['auto', 'auto'], ['system', 'auto']] as const) {
  const r = parseBackup(JSON.stringify({ ...base, data: { 'drillplan.v2': st, 'drillplan.theme': t } }), 7);
  ok(`import theme ${t} -> ${want}`, r.ok && r.values['drillplan.theme'] === want, JSON.stringify(r));
}
ok('import junk theme rejected', !parseBackup(JSON.stringify({ ...base, data: { 'drillplan.v2': st, 'drillplan.theme': 'junk' } }), 7).ok);
ok('import <script> theme rejected', !parseBackup(JSON.stringify({ ...base, data: { 'drillplan.v2': st, 'drillplan.theme': '<script>' } }), 7).ok);
ok('migratePref unchanged for junk', migratePref('junk') === 'auto');
{ const store = { getItem: (k: string) => (k === 'drillplan.theme' ? 'auto' : k === 'drillplan.v2' ? JSON.stringify(st) : null) };
  const b = makeBackup(store, 7); ok('export keeps theme=auto', b.data['drillplan.theme'] === 'auto'); ok('own export re-imports', parseBackup(JSON.stringify(b), 7).ok); }

// Out-of-range measurements from a backup are dropped (QA L12).
{ const r = parseBackup(JSON.stringify({ ...base, data: { 'drillplan.v2': { ...st, a: { ...st.a, height: 1e308, weight: 80, target: -5 } } } }), 7);
  const a = r.ok ? JSON.parse(r.values['drillplan.v2']).a : null;
  ok('height 1e308 and target -5 become empty, 80 kg kept', !!a && a.height === null && a.target === null && a.weight === 80, JSON.stringify(a)); }
ok('sanitizeMeasures drops 999 in', sanitizeMeasures({ ...defAnswers, units: 'imperial', height: 999 }).height === null);
ok('sanitizeMeasures keeps 178 cm', sanitizeMeasures({ ...defAnswers, units: 'metric', height: 178 }).height === 178);

if (fails) { console.log(`${fails} failed`); process.exit(1); }
