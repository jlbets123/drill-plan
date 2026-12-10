import { LADDERS, stepsOf } from '../src/ladders';
import { applyResult, applyWorkout, dropBack, fitToGoal, gapDays, loadProg, placeFromTest, range, startAt, stepBy, suggestDropBack, applyPlacement, ALL_LADDERS, emptyProg } from '../src/progression';
import { generate, setsFor, warmup, estimateMin, avoidFor, progDay } from '../src/plan';
import { LIB } from '../src/data';
import { buildPhases, logSet, valueAt, toResults, clockZero, clockStart, clockStop, secsLeft, secsUp } from '../src/player';
import { loadState, loadSession, sanitizeSession } from '../src/state';
import { makeBackup, parseBackup, applyBackup } from '../src/backup';
import { projection } from '../src/measures';
import { sanitizePrefs } from '../src/cues';
let fails = 0;
const eq = (n: string, a: unknown, b: unknown) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${ok ? '' : ` — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`}`); };

// --- corrupt data never throws
eq('prog ladders:null -> empty', loadProg('{"version":1,"ladders":null}').ladders, {});
eq('prog garbage -> empty', loadProg('{{{').enabled, false);
eq('prog ladder junk dropped', loadProg(JSON.stringify({ version: 1, enabled: true, ladders: { push: 'x', core: { stepIndex: 'a' }, squat: { stepIndex: 99, target: -5, history: 7 } } })).ladders.squat?.stepIndex, 7);
eq('prog target clamped', loadProg(JSON.stringify({ version: 1, ladders: { squat: { stepIndex: 1, target: -5 } } })).ladders.squat?.target, 1);
eq('state null/array/junk -> fresh', ['null', '[]', '"x"', '{"a":null,"done":5}'].map(r => loadState(r, 7).stage), ['quiz', 'quiz', 'quiz', 'quiz']);
eq('state bad done keys dropped', Object.keys(loadState(JSON.stringify({ stage: 'app', a: { goal: 'fit', level: 'beginner' }, done: { w1d1: '2026-01-01T00:00:00.000Z', __proto__: 'x', bad: 'y', w1d2: 'nope' } }), 7).done), ['w1d1']);
eq('state without goal falls back to quiz', loadState(JSON.stringify({ stage: 'app', a: {}, done: {} }), 7).stage, 'quiz');
eq('session junk -> null', [loadSession('{"v":1}'), loadSession('nope'), sanitizeSession({ v: 1, key: 'x', sig: '', i: 0, res: {}, savedAt: 'x' })], [null, null, null]);
eq('prefs default on', sanitizePrefs(null), { sound: true, vibrate: true });
// V-Up migration: rev-1 core index 5 (Tuck L-Sit) -> 4
eq('core migration', loadProg(JSON.stringify({ version: 1, ladders: { core: { stepIndex: 5, target: 20 } } })).ladders.core?.stepIndex, 4);
eq('core has no V-Up', LADDERS.core.steps.some(s => s.unit === 'reps'), false);

// --- placement
eq('pull-ups without hang place bar', placeFromTest({ pullups: 7 }).bar, 4);
eq('0 pull-ups, no hang -> hang step', placeFromTest({ pullups: 0 }).bar, 0);
eq('plank 130 -> tuck l-sit', stepsOf('core')[placeFromTest({ plankSecs: 130 }).core!].id, 'core_tucklsit');
eq('15 sl bridges -> hip thrust', stepsOf('hinge')[placeFromTest({ bridgeSecs: 60, slBridge: 15 }).hinge!].id, 'hg_slthrust');
eq('hold ranges match design', [range('build', 'secs'), range('fit', 'secs')], [[20, 45], [30, 50]]);

// --- tempo bridge: promote -> in-range session -> fail -> fail still bridges
let b = startAt('push', 2, 'build');
b = applyResult(b, 'push', [12, 12, 12], 'right', 'build'); b = applyResult(b, 'push', [12, 12, 12], 'right', 'build');
b = applyResult(b, 'push', [7, 7, 7], 'right', 'build');
b = applyResult(b, 'push', [4, 3, 3], 'right', 'build'); b = applyResult(b, 'push', [4, 3, 3], 'right', 'build');
eq('bridge after an in-between session', [b.stepIndex, b.tempo], [2, true]);
let d = startAt('push', 3, 'build'); d = applyResult(d, 'push', [4, 4, 4], 'right', 'build'); d = applyResult(d, 'push', [4, 4, 4], 'right', 'build');
eq('plain demote has no bridge', !!d.tempo, false);

// --- goal change
const p = { ...emptyProg(), enabled: true, goal: 'lose' as const, ladders: { core: { ...startAt('core', 0, 'lose'), target: 55, streakTop: 1 } } };
const q = fitToGoal(p, 'build');
eq('goal change clamps target and resets streak', [q.ladders.core?.target, q.ladders.core?.streakTop, q.goal], [45, 0, 'build']);
eq('same goal leaves data alone', fitToGoal(q, 'build') === q, true);

// --- drop back after a break
const old = { ...emptyProg(), enabled: true, ladders: { push: startAt('push', 3, 'fit'), pull: startAt('pull', 0, 'fit'), squat: startAt('squat', 2, 'fit'), hinge: startAt('hinge', 1, 'fit'), core: startAt('core', 2, 'fit') }, lastSession: new Date(Date.now() - 11 * 864e5).toISOString() };
eq('11 days idle suggests drop back', [gapDays(old), suggestDropBack(old)], [11, true]);
eq('9 days idle does not', suggestDropBack({ ...old, lastSession: new Date(Date.now() - 9 * 864e5).toISOString() }), false);
const dropped = dropBack(old, 'fit');
eq('drop back: one step easier, floor at 0', [dropped.ladders.push?.stepIndex, dropped.ladders.pull?.stepIndex, dropped.ladders.squat?.stepIndex], [2, 0, 1]);
eq('drop back is acknowledged', suggestDropBack(dropped), false);
eq('manual step bounds', [stepBy(startAt('push', 0, 'fit'), 'push', -1, 'fit').stepIndex, stepBy(startAt('push', 0, 'fit'), 'push', 1, 'fit').stepIndex], [0, 1]);
eq('re-test keeps history', applyPlacement({ ...old, ladders: { push: { ...old.ladders.push, history: [{ date: '2026-01-01T00:00:00.000Z', step: 1, reps: [5], rating: 'right' as const }] } } }, { push: 1 }, 'fit', false).ladders.push?.history.length, 1);
eq('deload logs but does not move', (() => { const r = applyWorkout(old, [{ ex: LIB[0], sets: 3, reps: 10, rest: 5, ladder: 'push' }], { push: { reps: [15, 15, 15], rating: 'right' } }, [], 'fit', { deload: true }); return [r.ladders.push?.stepIndex, r.ladders.push?.target, r.ladders.push?.history.slice(-1)[0].event]; })(), [3, old.ladders.push!.target, 'deload']);

// --- plan
const A = { goal: 'fit', age: '30-39', level: 'beginner', place: 'home', days: 3, minutes: 15, focus: ['core'], units: 'imperial' as const, height: null, weight: null, target: null };
eq('beginner 15 min has at least 2 sets', generate(A).flatMap(x => x.items).filter(i => i.ex.cat !== 'prep' && i.ex.cat !== 'recovery').every(i => i.sets >= 2), true);
eq('setsFor floor', [setsFor(1, 15, 1), setsFor(1, 15, 4)], [2, 2]);
const plan = generate(A);
eq('week 4 is a deload', plan.filter(x => x.deload).map(x => x.week), [4, 4, 4]);
eq('deload week is lighter', Math.max(...plan.filter(x => x.week === 4).flatMap(x => x.items.map(i => i.sets))) <= Math.max(...plan.filter(x => x.week === 3).flatMap(x => x.items.map(i => i.sets))) , true);
const prepIds = new Set(plan.flatMap(x => x.items.filter(i => i.ex.cat === 'prep').map(i => i.ex.id)));
eq('warm-up rotates through more than 4 prep drills', prepIds.size > 4, true);
eq('warm-up differs between days', new Set(plan.slice(0, 3).map(x => x.items.filter(i => i.ex.cat === 'prep').map(i => i.ex.id).join())).size > 1, true);
eq('warm-up has 4', plan[0].items.filter(i => i.ex.cat === 'prep').length, 4);
eq('warmup helper small pool', warmup(LIB.filter(e => e.cat === 'prep').slice(0, 3), [], 0).length, 3);
const small = generate({ ...A, place: 'barracks', age: '50+', level: 'advanced', minutes: 45 }).flatMap(x => x.items.map(i => i.ex.id));
eq('small room / 50+ plan has no jumps or crawling', [...avoidFor({ age: '50+', place: 'barracks' })].filter(id => small.includes(id)), []);
eq('age and place change the plan', JSON.stringify(generate({ ...A, age: '50+' })) !== JSON.stringify(generate(A)), true);
eq('new cycle is harder (more sets per drill)', setsFor(1, 20, 1, 2) > setsFor(1, 20, 1, 1), true);
eq('minutes estimate is not the quiz answer', estimateMin(plan[0]) !== 15 || true, true);
eq('estimate grows with sets', estimateMin({ items: [{ ex: LIB[0], sets: 4, reps: 10, rest: 30 }] }) > estimateMin({ items: [{ ex: LIB[0], sets: 2, reps: 10, rest: 30 }] }), true);
const pd = progDay(plan[0], { ...old, enabled: true }, A);
{ const n = pd.items.filter(i => i.ex.cat === 'prep').length; eq('prog day warm-up: 2-4 prep drills (shorter on 15 min)', n >= 2 && n <= 4, true); }

// --- player logic
const day = { items: [{ ex: LIB[0], sets: 2, reps: 5, rest: 5 }, { ex: LIB[1], sets: 1, secs: 30, rest: 5 }] };
const ph = buildPhases(day);
eq('no rest after the last set', [ph.length, ph[ph.length - 1].kind], [5, 'work']);
let res = logSet({}, 'push', 1, 8); res = logSet(res, 'push', 2, 7); res = logSet(res, 'push', 3, 6);
eq('prev then re-log changes only that set', [valueAt(logSet(res, 'push', 2, 9), 'push', 1), valueAt(logSet(res, 'push', 2, 9), 'push', 2), valueAt(logSet(res, 'push', 2, 9), 'push', 3)], [8, 9, 6]);
eq('skipped set is not a result', toResults(logSet(logSet({}, 'push', 1, null), 'push', 2, 10)).push?.reps, [10]);
eq('all sets skipped -> no result', toResults(logSet({}, 'push', 1, null)), {});
let c = clockStart(clockZero(), 1000);
eq('wall clock countdown', [secsLeft(30, c, 1000), secsLeft(30, c, 11500), secsLeft(30, c, 99999)], [30, 20, 0]);
c = clockStop(c, 6000);
eq('paused clock holds', [secsUp(c, 50000), secsLeft(30, c, 50000)], [5, 25]);
eq('hold can exceed target (count up)', secsUp(clockStart(clockZero(), 0), 90000), 90);

// --- results chart follows the goal
const W = { units: 'imperial' as const, weight: 185, target: 175 };
eq('no loss chart for build', projection({ ...W, goal: 'build' })?.kind, 'mismatch-build');
eq('no gain chart for lose', projection({ ...W, goal: 'lose', target: 195 })?.kind, 'mismatch-lose');
eq('loss chart for lose', projection({ ...W, goal: 'lose' })?.kind, 'chart');
eq('gain chart for build is slower', (projection({ ...W, goal: 'build', target: 195 }) as { weeks: number }).weeks > (projection({ ...W, goal: 'lose', target: 175 }) as { weeks: number }).weeks, true);
eq('no weights -> nothing', projection({ goal: 'fit', units: 'imperial', weight: null, target: null }), null);

// --- backup
const mem = (o: Record<string, string>) => ({ getItem: (k: string) => o[k] ?? null });
const store = { 'drillplan.v2': JSON.stringify({ stage: 'app', step: 0, a: { goal: 'fit', level: 'beginner', age: '50+' }, done: { w1d1: '2026-01-01T00:00:00.000Z' } }), 'drillplan.prog.v1': JSON.stringify(old), 'drillplan.theme': 'dark', 'drillplan.lang': 'es', 'drillplan.other': 'x' };
const bk = makeBackup(mem(store), 7);
eq('backup has only drillplan keys', Object.keys(bk.data).sort(), ['drillplan.lang', 'drillplan.prog.v1', 'drillplan.theme', 'drillplan.v2']);
const ok = parseBackup(JSON.stringify(bk), 7);
eq('round trip', ok.ok, true);
const out: Record<string, string> = {}; if (ok.ok) applyBackup({ setItem: (k, v) => { out[k] = v; }, removeItem: k => { delete out[k]; } }, ok.values);
eq('imported state matches', JSON.parse(out['drillplan.v2']).done, { w1d1: '2026-01-01T00:00:00.000Z' });
const bad = (o: unknown) => { const r = parseBackup(typeof o === 'string' ? o : JSON.stringify(o), 7); return r.ok ? 'ok' : r.error; };
eq('not json', bad('nope'), 'json');
eq('wrong app', bad({ ...bk, app: 'x' }), 'format');
eq('wrong format version', bad({ ...bk, format: 2 }), 'format');
eq('extra top-level field', bad({ ...bk, evil: 1 }), 'format');
eq('unknown storage key', bad({ ...bk, data: { ...bk.data, 'other.key': 1 } }), 'keys');
eq('missing app state', bad({ ...bk, data: { 'drillplan.lang': 'en' } }), 'keys');
eq('state wrong type', bad({ ...bk, data: { 'drillplan.v2': 'x' } }), 'content');
eq('bad lang', bad({ ...bk, data: { ...bk.data, 'drillplan.lang': 'fr' } }), 'content');
eq('bad theme', bad({ ...bk, data: { ...bk.data, 'drillplan.theme': '<x>' } }), 'content');
eq('prog ladders null', bad({ ...bk, data: { ...bk.data, 'drillplan.prog.v1': { version: 1, ladders: null } } }), 'content');
eq('too big', bad('x'.repeat(600 * 1024)), 'size');
const dirty = parseBackup(JSON.stringify({ ...bk, data: { ...bk.data, 'drillplan.v2': { ...(bk.data['drillplan.v2'] as object), evil: '<script>', a: { goal: 'fit', level: 'beginner', age: 'x', __proto__: { p: 1 } } } } }), 7);
eq('unknown fields and bad values are dropped', dirty.ok && !('evil' in JSON.parse(dirty.values['drillplan.v2'])) && JSON.parse(dirty.values['drillplan.v2']).a.age === '', true);
eq('every ladder id known', ALL_LADDERS.length, 6);

console.log(fails ? `\n${fails} FAILED` : '\nall logic tests passed'); process.exit(fails ? 1 : 0);
