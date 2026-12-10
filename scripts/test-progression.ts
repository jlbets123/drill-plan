import { placementTests } from '../src/placement';
import { applyResult, placeFromTest, placeFromLevel, startAt, moveUp, range } from '../src/progression';
let fails = 0;
const eq = (name: string, a: unknown, b: unknown) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`}`); };

// Ranges
eq('build range', range('build', 'reps'), [6, 12]);
eq('lose range', range('lose', 'reps'), [10, 15]);

// Promote: 2 sessions all sets at top -> next step, target resets to bottom
let lp = startAt('push', 2, 'build');
eq('start target = bottom', lp.target, 6);
lp = applyResult(lp, 'push', [12, 12, 12], 'right', 'build');
eq('1 top session: no promote', lp.stepIndex, 2);
eq('streakTop 1', lp.streakTop, 1);
lp = applyResult(lp, 'push', [12, 12, 13], 'right', 'build');
eq('2 top sessions: promoted', lp.stepIndex, 3);
eq('target reset to bottom', lp.target, 6);
eq('promote event logged', lp.history[lp.history.length - 1].event, 'promote');

// "Too hard" at top does not count toward promotion
let h = startAt('push', 2, 'build');
h = applyResult(h, 'push', [12, 12, 12], 'hard', 'build');
h = applyResult(h, 'push', [12, 12, 12], 'hard', 'build');
eq('hard rating blocks promote', h.stepIndex, 2);

// Too hard alone never demotes
let t = startAt('push', 2, 'build');
t = applyResult(t, 'push', [7, 6, 6], 'hard', 'build');
t = applyResult(t, 'push', [7, 6, 6], 'hard', 'build');
eq('hard but in range: no demote', t.stepIndex, 2);
eq('hard: target held', t.target, 6);

// Demote after 2 sessions below bottom, target mid-range
let d = startAt('push', 3, 'build');
d = applyResult(d, 'push', [5, 4, 4], 'right', 'build');
eq('1 fail: stay', d.stepIndex, 3);
d = applyResult(d, 'push', [4, 4, 3], 'right', 'build');
eq('2 fails: demoted', d.stepIndex, 2);
eq('demote target mid', d.target, 9);
eq('no tempo when not just promoted', !!d.tempo, false);

// Normal fatigue (first set on target, later sets tail off) is not a fail (review 2, B4)
let f = startAt('push', 3, 'build');
f = applyResult(f, 'push', [6, 5, 3], 'right', 'build');
f = applyResult(f, 'push', [6, 5, 3], 'right', 'build');
eq('fatigue 6/5/3 twice: no demote', f.stepIndex, 3);
eq('fatigue: fail streak 0', f.streakFail, 0);

// Fail right after a promotion -> tempo bridge
let b = startAt('push', 2, 'build');
b = applyResult(b, 'push', [12, 12, 12], 'right', 'build');
b = applyResult(b, 'push', [12, 12, 12], 'right', 'build');
b = applyResult(b, 'push', [4, 3, 3], 'right', 'build');
b = applyResult(b, 'push', [4, 3, 3], 'right', 'build');
eq('bridge: back to previous step', b.stepIndex, 2);
eq('bridge: tempo on', b.tempo, true);

// Streak resets when broken
let s = startAt('squat', 1, 'fit');
s = applyResult(s, 'squat', [15, 15, 15], 'right', 'fit');
s = applyResult(s, 'squat', [15, 14, 15], 'right', 'fit');
s = applyResult(s, 'squat', [15, 15, 15], 'right', 'fit');
eq('broken streak: no promote', s.stepIndex, 1);

// Double progression and "too easy"
let r = startAt('push', 2, 'build');
r = applyResult(r, 'push', [6, 6, 6], 'right', 'build'); eq('hit target: +1', r.target, 7);
r = applyResult(r, 'push', [7, 7, 7], 'easy', 'build'); eq('too easy: +2', r.target, 9);
r = applyResult(r, 'push', [9, 8, 7], 'right', 'build'); eq('missed: held', r.target, 9);
eq('moveUp', moveUp(r, 'push', 'build').stepIndex, 3);
let top = startAt('push', 7, 'build');
top = applyResult(top, 'push', [12, 12], 'right', 'build'); top = applyResult(top, 'push', [12, 12], 'right', 'build');
eq('last step: stays', top.stepIndex, 7);

// Placement
eq('0 push-ups, incline 5 -> wall', placeFromTest({ pushups: 0, inclineMax: 5 }).push, 0);
eq('0 push-ups, incline 10 -> incline', placeFromTest({ pushups: 0, inclineMax: 10 }).push, 1);
eq('9 push-ups -> incline', placeFromTest({ pushups: 9 }).push, 1);
eq('10 push-ups -> push-up', placeFromTest({ pushups: 10 }).push, 2);
eq('30 push-ups -> close', placeFromTest({ pushups: 30 }).push, 3);
eq('40 push-ups -> decline', placeFromTest({ pushups: 40 }).push, 4);
eq('plank 25 -> plank', placeFromTest({ plankSecs: 25 }).core, 0);
eq('plank 75 -> hollow tuck', placeFromTest({ plankSecs: 75 }).core, 2);
eq('plank 130 -> tuck l-sit (V-Up left the ladder)', placeFromTest({ plankSecs: 130 }).core, 4);
eq('squats 12 -> box', placeFromTest({ squats60: 12 }).squat, 0);
eq('squats 40 -> tempo', placeFromTest({ squats60: 40 }).squat, 2);
eq('squats 50 -> split', placeFromTest({ squats60: 50 }).squat, 3);
eq('bridge 30s -> bridge', placeFromTest({ bridgeSecs: 30, slBridge: 20 }).hinge, 0);
eq('bridge 60s sl 12 -> sl bridge', placeFromTest({ bridgeSecs: 60, slBridge: 12 }).hinge, 2);
eq('bridge 60s sl 16 -> single-leg hip thrust', placeFromTest({ bridgeSecs: 60, slBridge: 16 }).hinge, 4);
eq('rows 15 -> t-raise', placeFromTest({ proneRows: 15 }).pull, 1);
eq('hang 10 -> dead hang', placeFromTest({ hangSecs: 10, pullups: 3 }).bar, 0);
eq('hang 30, 0 pull-ups -> scap', placeFromTest({ hangSecs: 30, pullups: 0 }).bar, 1);
eq('3 pull-ups -> negatives', placeFromTest({ hangSecs: 30, pullups: 3 }).bar, 3);
eq('7 pull-ups -> pull-up', placeFromTest({ hangSecs: 30, pullups: 7 }).bar, 4);
eq('12 pull-ups -> chest-to-bar', placeFromTest({ hangSecs: 30, pullups: 12 }).bar, 5);
eq('skip, Recruit', placeFromLevel('beginner').push, 1);
eq('skip, Ranger', placeFromLevel('advanced').bar, 3);

// Guided placement: test order, incline only after 0 push-ups, bar vs no bar
const keys = (bar: boolean, pu?: number) => placementTests(bar, pu).map(t => t.key).join(',');
eq('no bar order', keys(false), 'pushups,plankSecs,squats60,bridgeSecs,slBridge,proneRows');
eq('no bar, 0 push-ups adds incline', keys(false, 0), 'pushups,inclineMax,plankSecs,squats60,bridgeSecs,slBridge,proneRows');
eq('no bar, 5 push-ups no incline', keys(false, 5), 'pushups,plankSecs,squats60,bridgeSecs,slBridge,proneRows');
eq('bar order', keys(true), 'pushups,plankSecs,squats60,bridgeSecs,slBridge,hangSecs,pullups');
eq('timed tests: plank/bridge/hang stopwatch, squats countdown', placementTests(true, undefined).filter(t => t.timer).map(t => `${t.key}:${t.timer}`).join(','), 'plankSecs:up,squats60:down60,bridgeSecs:up,hangSecs:up');

console.log(fails ? `\n${fails} FAILED` : '\nall passed'); if (fails) process.exit(1);
