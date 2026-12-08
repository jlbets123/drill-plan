import { LadderId, stepsOf } from './ladders';
import type { Item } from './plan';

/** Progression data lives under its own key; the main plan state (drillplan.v2) is never touched here. */
export const PROG_KEY = 'drillplan.prog.v1';
export type Goal = 'build' | 'lose' | 'fit';
export type Rating = 'easy' | 'right' | 'hard';
export interface HistEntry { date: string; step: number; reps: number[]; rating: Rating; event?: 'promote' | 'demote' | 'skip-up'; }
export interface LadderProgress { stepIndex: number; target: number; tempo?: boolean; streakTop: number; streakFail: number; history: HistEntry[]; }
export interface Placement { date: string; skipped: boolean; }
export interface ProgState {
  version: 1; enabled: boolean; pullupBar: boolean; advancedHinge: boolean;
  placement?: Placement; ladders: Partial<Record<LadderId, LadderProgress>>; lastSession?: string;
}
export const ALL_LADDERS: LadderId[] = ['push', 'pull', 'bar', 'squat', 'hinge', 'core'];
export const emptyProg = (): ProgState => ({ version: 1, enabled: false, pullupBar: false, advancedHinge: false, ladders: {} });

export function loadProg(raw: string | null): ProgState {
  try {
    const p = raw ? JSON.parse(raw) : null;
    if (p && p.version === 1 && typeof p.ladders === 'object') return { ...emptyProg(), ...p };
  } catch { /* corrupt: start fresh */ }
  return emptyProg();
}

/** Rep (or second) ranges by goal. Per-side steps count per side. */
export function range(goal: string, unit: 'reps' | 'secs'): [number, number] {
  if (unit === 'secs') return goal === 'build' ? [20, 40] : goal === 'lose' ? [30, 60] : [25, 50];
  return goal === 'build' ? [6, 12] : goal === 'lose' ? [10, 15] : [8, 15];
}
export const restFor = (goal: string) => goal === 'build' ? 75 : goal === 'lose' ? 40 : 50;
const inc = (unit: 'reps' | 'secs', easy: boolean) => unit === 'secs' ? (easy ? 10 : 5) : (easy ? 2 : 1);

/** The pull ladder in use depends on the pull-up bar toggle. */
export const pullLadder = (p: ProgState): LadderId => p.pullupBar ? 'bar' : 'pull';
export const activeLadders = (p: ProgState): LadderId[] => ['push', pullLadder(p), 'squat', 'hinge', 'core'];

export function startAt(ladder: LadderId, stepIndex: number, goal: string, advanced = false): LadderProgress {
  const steps = stepsOf(ladder, advanced); const i = Math.max(0, Math.min(steps.length - 1, stepIndex));
  return { stepIndex: i, target: range(goal, steps[i].unit)[0], streakTop: 0, streakFail: 0, history: [] };
}

/**
 * Apply one session's result for one ladder (double progression):
 * - promote after 2 sessions in a row with every set at/above the top of the range (rating not "hard");
 * - demote after 2 sessions in a row with any set below the bottom;
 * - "too hard" alone never demotes, it only holds the target;
 * - failing a new step twice right after a promotion drops back with a tempo/pause bridge.
 */
export function applyResult(lp: LadderProgress, ladder: LadderId, reps: number[], rating: Rating, goal: string, advanced = false, date = new Date().toISOString()): LadderProgress {
  const steps = stepsOf(ladder, advanced); const step = steps[lp.stepIndex]; const [lo, hi] = range(goal, step.unit);
  const allTop = reps.length > 0 && reps.every(r => r >= hi) && rating !== 'hard';
  const belowBottom = reps.some(r => r < lo);
  const allHit = reps.length > 0 && reps.every(r => r >= lp.target);
  let n: LadderProgress = { ...lp, streakTop: allTop ? lp.streakTop + 1 : 0, streakFail: belowBottom ? lp.streakFail + 1 : 0 };
  let event: HistEntry['event'];
  if (allHit && rating !== 'hard') n.target = Math.min(hi, lp.target + inc(step.unit, rating === 'easy'));
  if (n.streakTop >= 2 && lp.stepIndex < steps.length - 1) {
    const ni = lp.stepIndex + 1; n = { ...n, stepIndex: ni, target: range(goal, steps[ni].unit)[0], streakTop: 0, streakFail: 0, tempo: false }; event = 'promote';
  } else if (n.streakFail >= 2 && lp.stepIndex > 0) {
    const pi = lp.stepIndex - 1; const [plo, phi] = range(goal, steps[pi].unit);
    const recentPromote = lp.history.slice(-2).some(h => h.event === 'promote');
    n = { ...n, stepIndex: pi, target: Math.round((plo + phi) / 2), streakTop: 0, streakFail: 0, tempo: recentPromote }; event = 'demote';
  }
  n.history = [...lp.history, { date, step: lp.stepIndex, reps, rating, ...(event ? { event } : {}) }].slice(-60);
  return n;
}

/** "Too easy" shortcut: move up one step now. */
export function moveUp(lp: LadderProgress, ladder: LadderId, goal: string, advanced = false): LadderProgress {
  const steps = stepsOf(ladder, advanced); if (lp.stepIndex >= steps.length - 1) return lp;
  const ni = lp.stepIndex + 1; const last = lp.history[lp.history.length - 1];
  return { ...lp, stepIndex: ni, target: range(goal, steps[ni].unit)[0], streakTop: 0, streakFail: 0, tempo: false,
    history: last ? [...lp.history.slice(0, -1), { ...last, event: 'skip-up' }] : lp.history };
}

/** Days since the last logged progression session (null if none). >14 suggests a re-test or dropping a step. */
export const gapDays = (p: ProgState, now = Date.now()) => p.lastSession ? Math.floor((now - Date.parse(p.lastSession)) / 864e5) : null;

// ---------- Placement ----------
export interface TestResult { pushups?: number; inclineMax?: number; plankSecs?: number; squats60?: number; bridgeSecs?: number; slBridge?: number; proneRows?: number; hangSecs?: number; pullups?: number; }

export function placeFromTest(t: TestResult): Partial<Record<LadderId, number>> {
  const o: Partial<Record<LadderId, number>> = {};
  if (t.pushups != null) { const p = t.pushups; o.push = p === 0 ? ((t.inclineMax ?? 0) < 8 ? 0 : 1) : p < 10 ? 1 : p < 25 ? 2 : p < 40 ? 3 : 4; }
  if (t.plankSecs != null) { const s = t.plankSecs; o.core = s < 30 ? 0 : s < 60 ? 1 : s < 90 ? 2 : s <= 120 ? 3 : 4; }
  if (t.squats60 != null) { const q = t.squats60; o.squat = q < 15 ? 0 : q <= 30 ? 1 : q <= 45 ? 2 : 3; }
  if (t.bridgeSecs != null) { const b = t.bridgeSecs, sl = t.slBridge ?? 0; o.hinge = b < 45 ? 0 : sl >= 15 ? 3 : sl >= 10 ? 2 : 1; }
  if (t.proneRows != null) { const r = t.proneRows; o.pull = r < 10 ? 0 : r <= 20 ? 1 : 2; }
  if (t.hangSecs != null) { const h = t.hangSecs, p = t.pullups ?? 0; o.bar = h < 20 ? 0 : p === 0 ? 1 : p < 5 ? 3 : p < 10 ? 4 : 5; }
  return o;
}

/** Skipped test: fall back on the quiz level (Recruit / Soldier / Ranger). */
export function placeFromLevel(level: string): Record<LadderId, number> {
  const L = level === 'advanced' ? 2 : level === 'intermediate' ? 1 : 0;
  return { push: [1, 2, 3][L], pull: [0, 1, 2][L], bar: [0, 1, 3][L], squat: [0, 1, 2][L], hinge: [0, 1, 2][L], core: [0, 1, 2][L] };
}

export function applyPlacement(p: ProgState, idx: Partial<Record<LadderId, number>>, goal: string, skipped: boolean): ProgState {
  const ladders = { ...p.ladders };
  for (const l of ALL_LADDERS) if (idx[l] != null) ladders[l] = startAt(l, idx[l]!, goal, p.advancedHinge);
  return { ...p, enabled: true, ladders, placement: { date: new Date().toISOString(), skipped } };
}

/** Ladders trained on a given session: 2–3 days/week = all five; 4–5 = alternate A (push, squat, core) / B (pull, hinge, core). */
export function laddersForDay(p: ProgState, daysPerWeek: number, dayNo: number): LadderId[] {
  const all = activeLadders(p);
  if (daysPerWeek <= 3) return all;
  return dayNo % 2 === 1 ? ['push', 'squat', 'core'] : [pullLadder(p), 'hinge', 'core'];
}

/** Ensure every active ladder has progress (e.g. after turning on the bar toggle later). */
export function ensureLadders(p: ProgState, level: string, goal: string): ProgState {
  const need = activeLadders(p).filter(l => !p.ladders[l]); if (!need.length) return p;
  const lvl = placeFromLevel(level); const ladders = { ...p.ladders };
  for (const l of need) ladders[l] = startAt(l, lvl[l], goal, p.advancedHinge);
  return { ...p, ladders };
}

export type Results = Partial<Record<LadderId, { reps: number[]; rating?: Rating }>>;

/** Apply a finished workout's ladder results. `up` lists ladders the user chose to move up now ("too easy"). */
export function applyWorkout(prog: ProgState, items: Item[], res: Results, up: LadderId[], goal: string): ProgState {
  const ladders = { ...prog.ladders }; const date = new Date().toISOString();
  for (const it of items) {
    const l = it.ladder; const r = l && res[l]; const lp = l && ladders[l]; if (!l || !r || !lp || !r.reps.length) continue;
    let n = applyResult(lp, l, r.reps, r.rating ?? 'right', goal, prog.advancedHinge, date);
    if (up.includes(l) && n.stepIndex === lp.stepIndex) n = moveUp(n, l, goal, prog.advancedHinge);
    ladders[l] = n;
  }
  return { ...prog, ladders, lastSession: date };
}
