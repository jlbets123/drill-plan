// Lifetime log: validation, migration from old data, personal bests, weekly streak, skill goals, backup round trip.
import { LOG_KEY, eventsFor, recordsOf, emptyLog, loadLog, migrateLog, recordWorkout, sanitizeLog, stats, skillReached, stepsToSkill, beats } from '../src/log';
import { emptyProg, startAt } from '../src/progression';
import { generate, progDay, type Answers } from '../src/plan';
import { makeBackup, parseBackup, applyBackup } from '../src/backup';
import { KEY } from '../src/state';
let fails = 0;
const eq = (n: string, a: unknown, b: unknown) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${ok ? '' : ` — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`}`); };
const local = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).toISOString();

// validation
eq('junk -> empty', [loadLog('{{'), loadLog(null), sanitizeLog([1])], [emptyLog(), null, emptyLog()]);
const dirty = sanitizeLog({ version: 1, sessions: [{ date: 'x', key: 'w1d1' }, { date: local(2026, 1, 5), key: 'w1d1', title: '<b>' + 'x'.repeat(90), lad: ['push', 'evil', 'push'] }, { date: local(2026, 1, 6), key: '../../' }],
  pbs: { push_std: { v: 12, date: local(2026, 1, 5) }, __proto__: { v: 1 }, nope: { v: 3, date: local(2026, 1, 5) }, sq_std: { v: -4, date: local(2026, 1, 5) } },
  tests: [{ date: local(2026, 1, 7), mode: 'record', ev: { pushups2: 40, hack: 3, plank: 1e9 } }, { date: local(2026, 1, 7), mode: 'x', ev: { pushups2: 1 } }],
  goals: [{ skill: 'pullup', created: local(2026, 1, 1), due: '2026-06-01' }, { skill: 'pullup', created: local(2026, 1, 1) }, { skill: 'fly', created: local(2026, 1, 1) }, { skill: 'lsit', created: local(2026, 1, 1), due: 'soon' }] });
eq('bad sessions dropped, title capped, ladders filtered', [dirty.sessions.length, dirty.sessions[0].title.length, dirty.sessions[0].lad], [1, 60, ['push']]);
eq('pbs: only known steps, positive', Object.keys(dirty.pbs), ['push_std']);
eq('tests: unknown events and modes dropped', dirty.tests, [{ date: local(2026, 1, 7), mode: 'record', ev: { pushups2: 40 } }]);
eq('goals: unique known skills, bad due dropped', dirty.goals.map(g => [g.skill, g.due ?? null]), [['pullup', '2026-06-01'], ['lsit', null]]);

// migration from the current plan and ladder histories
const prog = { ...emptyProg(), enabled: true, ladders: { push: { ...startAt('push', 2, 'fit'), history: [{ date: local(2026, 1, 2), step: 2, reps: [9, 11, 8], rating: 'right' as const }, { date: local(2026, 1, 4), step: 2, reps: [10, 10, 10], rating: 'right' as const }] } } };
const mig = migrateLog({ w1d1: local(2026, 1, 2), w1d2: local(2026, 1, 4), junk: 'x' }, 2, prog);
eq('migrate sessions', mig.sessions.map(s => [s.key, s.cycle]), [['w1d1', 2], ['w1d2', 2]]);
eq('migrate pbs from history', mig.pbs.push_std?.v, 11);

// record + bests
const A: Answers = { goal: 'fit', age: '30-39', level: 'beginner', place: 'home', days: 3, minutes: 30, focus: ['core'], units: 'metric', height: null, weight: null, target: null };
const day = progDay(generate(A)[0], { ...prog, ladders: { ...prog.ladders, squat: startAt('squat', 1, 'fit') } }, A);
const r1 = recordWorkout(mig, day, 'w1d3', 2, 25, { push: { reps: [12, 10] }, squat: { reps: [15] } }, local(2026, 1, 6));
eq('new bests', r1.newPbs.sort(), ['push_std', 'sq_std']);
eq('session added', r1.log.sessions.length, 3);
eq('beats', [beats(r1.log, 'push_std', 12), beats(r1.log, 'push_std', 13)], [false, true]);
eq('no ladder results -> no bests', recordWorkout(mig, day, 'w1d3', 2, 25, undefined).newPbs, []);

// weekly streak (Monday-Sunday, local)
const L = (...ds: [number, number, number][]) => ({ ...emptyLog(), sessions: ds.map(([y, m, d]) => ({ date: local(y, m, d), key: 'w1d1', cycle: 1, min: 20, title: '' })) });
const now = new Date(2026, 11, 9, 20).getTime(); // Wed 9 Dec 2026
eq('3 weeks in a row incl. this one', stats(L([2026, 11, 23], [2026, 12, 1], [2026, 12, 8]), now).streak, 3);
eq('this week empty does not break it yet', stats(L([2026, 11, 23], [2026, 12, 1]), now).streak, 2);
eq('a missed week breaks it', stats(L([2026, 11, 16], [2026, 12, 1]), now).streak, 1);
eq('across the DST change', stats(L([2026, 10, 26], [2026, 11, 2], [2026, 11, 9]), new Date(2026, 10, 11).getTime()).streak, 3);
eq('this week count + best', [stats(L([2026, 12, 7], [2026, 12, 9]), now).thisWeek, stats(L([2026, 1, 5], [2026, 1, 12], [2026, 1, 19], [2026, 12, 8]), now).best], [2, 3]);

// skill goals
const p2 = { ...emptyProg(), ladders: { push: startAt('push', 1, 'fit'), core: startAt('core', 5, 'fit') } };
eq('steps to first push-up', stepsToSkill('pushup', p2), 1);
eq('not reached yet', skillReached('pushup', emptyLog(), p2), false);
eq('reached by a logged rep', skillReached('pushup', { ...emptyLog(), pbs: { push_std: { v: 1, date: local(2026, 1, 1) } } }, p2), true);
eq('L-sit needs 10 s', [skillReached('lsit', { ...emptyLog(), pbs: { core_lsit: { v: 6, date: local(2026, 1, 1) } } }, p2), skillReached('lsit', { ...emptyLog(), pbs: { core_lsit: { v: 12, date: local(2026, 1, 1) } } }, p2)], [false, true]);
eq('reached by moving past the step', skillReached('pushup', emptyLog(), { ...p2, ladders: { push: startAt('push', 3, 'fit') } }), true);

// fitness test records
const tl = { ...emptyLog(), tests: [{ date: local(2026, 1, 1), mode: 'record' as const, ev: { pushups2: 30 } }, { date: local(2026, 2, 1), mode: 'practice' as const, ev: { pushups2: 50 } }, { date: local(2026, 3, 1), mode: 'record' as const, ev: { pushups2: 28, plank: 90 } }] };
eq('records ignore practice', recordsOf(tl, 'pushups2'), { last: 28, best: 30, n: 2 });
eq('pull-ups only with a bar', [eventsFor(false).map(e => e.id), eventsFor(true).length], [['pushups2', 'situps2', 'plank'], 4]);

// backup round trip and strict import
const store = new Map<string, string>(); const S = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
store.set(KEY, JSON.stringify({ stage: 'app', step: 0, a: { goal: 'fit', level: 'beginner' }, done: {} })); store.set(LOG_KEY, JSON.stringify(r1.log));
const text = JSON.stringify(makeBackup(S, 7));
const parsed = parseBackup(text, 7);

// removed calendar reminders: no saved reminder key existed; if a backup carries one it is ignored, other unknown keys still rejected
const withRem = JSON.parse(text); withRem.data['drillplan.reminders.v1'] = { days: [1, 3], time: '07:00' };
const prm = parseBackup(JSON.stringify(withRem), 7);
eq('backup with reminder data imports', prm.ok, true);
eq('reminder data not written', prm.ok && Object.keys(prm.values).some(k => /remind/.test(k)), false);
const withOther = JSON.parse(text); withOther.data['drillplan.unknown'] = 1;
eq('other unknown keys still rejected', parseBackup(JSON.stringify(withOther), 7).ok, false);

eq('backup keeps the log', parsed.ok && JSON.parse(parsed.values[LOG_KEY]).sessions.length, 3);
const withBadLog = (g: unknown) => { const j = JSON.parse(text); j.data[LOG_KEY] = g; return parseBackup(JSON.stringify(j), 7).ok; };
eq('bad log rejected', [withBadLog([]), withBadLog({ version: 2 }), withBadLog({ version: 1, sessions: 'x' }), withBadLog({ version: 1, pbs: [] })], [false, false, false, false]);
const old = JSON.parse(text); delete old.data[LOG_KEY]; const po = parseBackup(JSON.stringify(old), 7);
if (po.ok) { applyBackup(S, po.values); eq('old backup clears the log (rebuilt on load)', store.has(LOG_KEY), false); } else eq('old backup parses', false, true);

if (fails) { console.log(`\n${fails} FAILED`); process.exit(1); } else console.log('\nall log tests passed');
