// Review 2 fixes: rebased sessions, fair demotion, promotion needs every set, retest answers the gap note,
// skip keeps steps, sessions fit the chosen minutes, decimal comma, unit drift, local backup date.
import { applyResult, applyPlacement, skipKeepingSteps, startAt, suggestDropBack, emptyProg, ensureLadders, sanitizeProg } from '../src/progression';
import { generate, progDay, estimateMin, FIT_SLACK } from '../src/plan';
import { rebaseDone, loadState } from '../src/state';
import { parseNum, convertUnits, measError } from '../src/measures';
import { backupFileName } from '../src/backup';
import type { Answers } from '../src/plan';
let fails = 0;
const eq = (n: string, a: unknown, b: unknown) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${ok ? '' : ` — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`}`); };
const T = (d: number) => new Date(Date.UTC(2026, 10, d, 12)).toISOString();

// B2: 5 days -> 2 days keeps the place in the cycle
const done5: Record<string, string> = {}; let k = 1;
for (let w = 1; w <= 3; w++) for (let d = 1; d <= 5; d++) done5[`w${w}d${d}`] = T(k++);
const r2 = rebaseDone(done5, 5, 2);
eq('5->2: 3 full weeks -> 6 sessions', Object.keys(r2).sort(), ['w1d1', 'w1d2', 'w2d1', 'w2d2', 'w3d1', 'w3d2']);
eq('5->2: newest time kept last', r2.w3d2, T(15));
eq('2->5: grows by week', Object.keys(rebaseDone({ w1d1: T(1), w1d2: T(2), w2d1: T(3) }, 2, 5)).length, 5 + 3);
eq('never more than the plan', Object.keys(rebaseDone(Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`w${Math.floor(i / 5) + 1}d${i % 5 + 1}`, T(i + 1)])), 5, 2)).length, 8);
const ls = loadState(JSON.stringify({ stage: 'app', a: { goal: 'fit', level: 'beginner', days: 2 }, done: done5 }), 7);
eq('old orphaned data rebased on load', Object.keys(ls.done).length, 6);

// B4 / B9
let lp = startAt('push', 3, 'build');
lp = applyResult(lp, 'push', [12], 'right', 'build', false, T(1), 3);
lp = applyResult(lp, 'push', [12], 'right', 'build', false, T(2), 3);
eq('1 of 3 sets at the top twice: no promotion', lp.stepIndex, 3);
let lp2 = startAt('push', 3, 'build');
lp2 = applyResult(lp2, 'push', [12, 12, 12], 'right', 'build', false, T(1), 3);
lp2 = applyResult(lp2, 'push', [12, 12, 12], 'right', 'build', false, T(2), 3);
eq('all 3 sets at the top twice: promoted', lp2.stepIndex, 4);
let lp3 = startAt('push', 3, 'build');
lp3 = applyResult(lp3, 'push', [5, 5, 4], 'right', 'build'); lp3 = applyResult(lp3, 'push', [5, 4, 4], 'right', 'build');
eq('first set below range twice: demoted', lp3.stepIndex, 2);

// B5: retest answers the drop-back note
const old = { ...emptyProg(), enabled: true, lastSession: '2026-01-01T00:00:00.000Z', ladders: { push: startAt('push', 2, 'fit') } };
eq('gap note before retest', suggestDropBack(old, Date.parse('2026-02-01')), true);
eq('no gap note after retest', suggestDropBack(applyPlacement(old, { push: 1 }, 'fit', false, '2026-02-01T00:00:00.000Z'), Date.parse('2026-02-02')), false);
// B1: skip keeps steps
const kept = skipKeepingSteps({ ...old, ladders: { push: { ...startAt('push', 4, 'fit'), target: 11 } } }, 'beginner', 'fit');
eq('skip keeps push step and target', [kept.ladders.push?.stepIndex, kept.ladders.push?.target], [4, 11]);
eq('skip adds missing ladders', Object.keys(kept.ladders).sort(), ['core', 'hinge', 'pull', 'push', 'squat']);
// B8: a dropped ladder comes back
const bad = sanitizeProg({ version: 1, enabled: true, placement: { date: T(1), skipped: false }, ladders: { push: { stepIndex: 1, target: 8 }, core: { stepIndex: 'x' } } });
eq('invalid ladder rebuilt', !!ensureLadders(bad, 'beginner', 'fit').ladders.core, true);

// B3: sessions fit the minutes
const A = (o: Partial<Answers>): Answers => ({ goal: 'fit', age: '30-39', level: 'beginner', place: 'home', days: 3, minutes: 15, focus: ['core'], units: 'metric', height: null, weight: null, target: null, ...o });
const P = (lvl: number) => ({ ...emptyProg(), enabled: true, ladders: { push: startAt('push', lvl, 'build'), pull: startAt('pull', lvl, 'build'), squat: startAt('squat', lvl, 'build'), hinge: startAt('hinge', lvl, 'build'), core: startAt('core', lvl, 'build') } });
for (const level of ['beginner', 'intermediate', 'advanced']) for (const goal of ['build', 'lose', 'fit']) for (const days of [2, 3, 4, 5]) for (const minutes of [15, 20, 30, 45]) {
  const a = A({ level, goal, days, minutes }); const plan = generate(a);
  const worstPlain = Math.max(...plan.map(d => estimateMin(d)));
  const worstProg = Math.max(...plan.map(d => estimateMin(progDay(d, P(level === 'advanced' ? 3 : 1), a))));
  if (worstPlain > minutes + FIT_SLACK || worstProg > minutes + FIT_SLACK + (minutes <= 15 ? 3 : 0)) eq(`fits ${level}/${goal}/${days}d/${minutes}m`, [worstPlain, worstProg], `<= ${minutes + FIT_SLACK}`);
}
eq('advanced 45 min / 5 days fits', Math.max(...generate(A({ level: 'advanced', days: 5, minutes: 45 })).map(d => estimateMin(d))) <= 45 + FIT_SLACK, true);
const pd = progDay(generate(A({ minutes: 15 }))[0], P(1), A({ minutes: 15 }));
eq('15 min progression: 2 sets per ladder', pd.items.filter(i => i.ladder).every(i => i.sets === 2), true);

// Decimal comma, unit drift, invalid text
eq('70,5 -> 70.5', parseNum('70,5'), 70.5);
eq('70.5 -> 70.5', parseNum(' 70.5 '), 70.5);
eq('empty -> null', parseNum(''), null);
eq('junk -> NaN', Number.isNaN(parseNum('7a') as number), true);
eq('junk is an error', measError('weight', NaN, 'metric'), true);
const back = convertUnits(convertUnits(A({ units: 'imperial', weight: 180 }), 'metric'), 'imperial');
eq('180 lb round trip stays ~180', Math.abs((back.weight ?? 0) - 180) <= 0.2, true);

// B11: local date in the backup name
eq('local date in file name', backupFileName(new Date(2026, 11, 9, 23, 30)), 'drill-plan-backup-2026-12-09.json');

if (fails) { console.log(`\n${fails} FAILED`); process.exit(1); } else console.log('\nall review-2 tests passed');
