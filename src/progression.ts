import { LadderId, stepsOf } from './ladders';
import type { Item } from './plan';

/** Progression data lives under its own key; the main plan state (drillplan.v2) is never touched here. */
export const PROG_KEY = 'drillplan.prog.v1';
export type Goal = 'build' | 'lose' | 'fit';
export type Rating = 'easy' | 'right' | 'hard';
export type HistEvent = 'promote' | 'demote' | 'skip-up' | 'manual-up' | 'manual-down' | 'break' | 'deload';
export interface HistEntry { date: string; step: number; reps: number[]; rating: Rating; event?: HistEvent; }
export interface LadderProgress { stepIndex: number; target: number; tempo?: boolean; streakTop: number; streakFail: number; history: HistEntry[]; }
export interface Placement { date: string; skipped: boolean; }
export interface ProgState {
  version: 1; enabled: boolean; pullupBar: boolean; advancedHinge: boolean;
  placement?: Placement; ladders: Partial<Record<LadderId, LadderProgress>>; lastSession?: string;
  /** Data revision inside version 1 (kept at version 1 so older app builds still read the data). 2 = core ladder without V-Up. */
  rev?: number;
  /** Goal the stored targets were set for; a different quiz goal rescales them (see fitToGoal). */
  goal?: Goal;
  /** When the "you've been away" suggestion was answered (drop back or keep), so it isn't shown again for the same break. */
  gapAck?: string;
}
export const PROG_REV = 2;
export const ALL_LADDERS: LadderId[] = ['push', 'pull', 'bar', 'squat', 'hinge', 'core'];
export const emptyProg = (): ProgState => ({ version: 1, rev: PROG_REV, enabled: false, pullupBar: false, advancedHinge: false, ladders: {} });
export const isGoal = (g: unknown): g is Goal => g === 'build' || g === 'lose' || g === 'fit';

// ---------- Loading: validate everything, never trust stored JSON ----------
const RATINGS: Rating[] = ['easy', 'right', 'hard'];
const EVENTS: HistEvent[] = ['promote', 'demote', 'skip-up', 'manual-up', 'manual-down', 'break', 'deload'];
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d);
export const isIsoDate = (v: unknown): v is string => typeof v === 'string' && v.length <= 40 && /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(v) && !Number.isNaN(Date.parse(v));

function sanitizeHist(v: unknown): HistEntry | null {
  if (!isObj(v) || !isIsoDate(v.date)) return null;
  const reps = Array.isArray(v.reps) ? v.reps.filter((r): r is number => typeof r === 'number' && Number.isFinite(r) && r >= 0).slice(0, 10).map(r => Math.min(9999, Math.round(r))) : [];
  const e: HistEntry = { date: v.date, step: int(v.step, 0, 20, 0), reps, rating: RATINGS.includes(v.rating as Rating) ? v.rating as Rating : 'right' };
  if (EVENTS.includes(v.event as HistEvent)) e.event = v.event as HistEvent;
  return e;
}

export function sanitizeLadder(v: unknown, maxIndex: number): LadderProgress | null {
  if (!isObj(v)) return null;
  if (typeof v.stepIndex !== 'number' || !Number.isFinite(v.stepIndex)) return null;
  const stepIndex = int(v.stepIndex, 0, maxIndex, 0);
  const lp: LadderProgress = {
    stepIndex, target: int(v.target, 1, 600, 8),
    streakTop: int(v.streakTop, 0, 99, 0), streakFail: int(v.streakFail, 0, 99, 0),
    history: Array.isArray(v.history) ? v.history.slice(-60).map(sanitizeHist).filter((h): h is HistEntry => !!h) : [],
  };
  if (v.tempo === true) lp.tempo = true;
  return lp;
}

/** Rev 1 → 2: V-Up (old core index 4) left the core ladder, so Tuck L-Sit and L-Sit moved down one place. */
function migrateCore(lp: LadderProgress): LadderProgress {
  const map = (i: number) => (i >= 5 ? i - 1 : i);
  return { ...lp, stepIndex: map(lp.stepIndex), streakTop: lp.stepIndex === 4 ? 0 : lp.streakTop, streakFail: lp.stepIndex === 4 ? 0 : lp.streakFail,
    history: lp.history.map(h => ({ ...h, step: map(h.step) })) };
}

/** Build a clean ProgState from untrusted data (localStorage or a backup file). Unknown fields are dropped. */
export function sanitizeProg(p: unknown): ProgState {
  const out = emptyProg();
  if (!isObj(p) || p.version !== 1) return out;
  out.enabled = p.enabled === true; out.pullupBar = p.pullupBar === true; out.advancedHinge = p.advancedHinge === true;
  if (isObj(p.placement) && isIsoDate(p.placement.date)) out.placement = { date: p.placement.date, skipped: p.placement.skipped === true };
  if (isIsoDate(p.lastSession)) out.lastSession = p.lastSession;
  if (isIsoDate(p.gapAck)) out.gapAck = p.gapAck;
  if (isGoal(p.goal)) out.goal = p.goal;
  const rev = typeof p.rev === 'number' ? p.rev : 1;
  if (isObj(p.ladders)) for (const l of ALL_LADDERS) {
    const old = l === 'core' && rev < PROG_REV; // rev-1 core ladder had 7 steps (V-Up at index 4)
    let lp = sanitizeLadder(p.ladders[l], old ? 6 : stepsOf(l, true).length - 1);
    if (lp && old) lp = migrateCore(lp);
    // Advanced hinge steps stored while the toggle is off: clamp to the last reachable step.
    if (lp) { const n = stepsOf(l, out.advancedHinge).length; if (lp.stepIndex >= n) lp = { ...lp, stepIndex: n - 1 }; out.ladders[l] = lp; }
  }
  return out;
}

export function loadProg(raw: string | null): ProgState {
  try { return sanitizeProg(raw ? JSON.parse(raw) : null); } catch { /* corrupt: start fresh */ }
  return emptyProg();
}

// ---------- Rules ----------
/** Rep (or second) ranges by goal. Per-side steps count per side. */
export function range(goal: string, unit: 'reps' | 'secs'): [number, number] {
  // Hold ranges follow the design: build 20–45 s, lose 30–60 s, fit 30–50 s.
  if (unit === 'secs') return goal === 'build' ? [20, 45] : goal === 'lose' ? [30, 60] : [30, 50];
  return goal === 'build' ? [6, 12] : goal === 'lose' ? [10, 15] : [8, 15];
}
export const restFor = (goal: string) => goal === 'build' ? 75 : goal === 'lose' ? 40 : 50;
const inc = (unit: 'reps' | 'secs', easy: boolean) => unit === 'secs' ? (easy ? 10 : 5) : (easy ? 2 : 1);
const mid = (goal: string, unit: 'reps' | 'secs') => { const [lo, hi] = range(goal, unit); return Math.round((lo + hi) / 2); };

/** The pull ladder in use depends on the pull-up bar toggle. */
export const pullLadder = (p: ProgState): LadderId => p.pullupBar ? 'bar' : 'pull';
export const activeLadders = (p: ProgState): LadderId[] => ['push', pullLadder(p), 'squat', 'hinge', 'core'];

export function startAt(ladder: LadderId, stepIndex: number, goal: string, advanced = false): LadderProgress {
  const steps = stepsOf(ladder, advanced); const i = Math.max(0, Math.min(steps.length - 1, stepIndex));
  return { stepIndex: i, target: range(goal, steps[i].unit)[0], streakTop: 0, streakFail: 0, history: [] };
}

/** True when the current step was reached by moving up (promotion or "too easy") and nothing has moved since. */
export function reachedByPromotion(lp: LadderProgress): boolean {
  for (let k = lp.history.length - 1; k >= 0; k--) {
    const e = lp.history[k].event; if (!e || e === 'deload') continue;
    return (e === 'promote' || e === 'skip-up') && lp.history[k].step === lp.stepIndex - 1;
  }
  return false;
}

/**
 * Apply one session's result for one ladder (double progression):
 * - promote after 2 sessions in a row with every planned set logged and at/above the top of the range (rating not "hard");
 *   logging only some of the sets never counts toward a promotion;
 * - a session "fails" only when the first set is below the bottom of the range, or the total is well short
 *   (under 75% of bottom × sets logged). Normal fatigue on later sets (e.g. 6 / 5 / 3 against 6) is not a fail;
 * - demote after 2 failed sessions in a row;
 * - "too hard" alone never demotes, it only holds the target;
 * - failing a step twice that was reached by a promotion drops back with a tempo/pause bridge.
 */
export function applyResult(lp: LadderProgress, ladder: LadderId, reps: number[], rating: Rating, goal: string, advanced = false, date = new Date().toISOString(), planned = reps.length): LadderProgress {
  const steps = stepsOf(ladder, advanced); const step = steps[Math.min(lp.stepIndex, steps.length - 1)]; const [lo, hi] = range(goal, step.unit);
  const complete = reps.length > 0 && reps.length >= Math.max(1, planned);
  const allTop = complete && reps.every(r => r >= hi) && rating !== 'hard';
  const total = reps.reduce((a, b) => a + b, 0);
  const belowBottom = reps.length > 0 && (reps[0] < lo || total < lo * reps.length * 0.75);
  const allHit = complete && reps.every(r => r >= lp.target);
  let n: LadderProgress = { ...lp, streakTop: allTop ? lp.streakTop + 1 : 0, streakFail: belowBottom ? lp.streakFail + 1 : 0 };
  let event: HistEntry['event'];
  if (allHit && rating !== 'hard') n.target = Math.min(hi, lp.target + inc(step.unit, rating === 'easy'));
  if (n.streakTop >= 2 && lp.stepIndex < steps.length - 1) {
    const ni = lp.stepIndex + 1; n = { ...n, stepIndex: ni, target: range(goal, steps[ni].unit)[0], streakTop: 0, streakFail: 0, tempo: false }; event = 'promote';
  } else if (n.streakFail >= 2 && lp.stepIndex > 0) {
    const pi = lp.stepIndex - 1;
    n = { ...n, stepIndex: pi, target: mid(goal, steps[pi].unit), streakTop: 0, streakFail: 0, tempo: reachedByPromotion(lp) }; event = 'demote';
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

/** Manual step change from the Progress tab (−1 / +1). Going down starts mid-range, going up starts at the bottom. */
export function stepBy(lp: LadderProgress, ladder: LadderId, dir: 1 | -1, goal: string, advanced = false, date = new Date().toISOString()): LadderProgress {
  const steps = stepsOf(ladder, advanced); const ni = lp.stepIndex + dir;
  if (ni < 0 || ni >= steps.length) return lp;
  const target = dir > 0 ? range(goal, steps[ni].unit)[0] : mid(goal, steps[ni].unit);
  return { ...lp, stepIndex: ni, target, streakTop: 0, streakFail: 0, tempo: false,
    history: [...lp.history, { date, step: lp.stepIndex, reps: [], rating: 'right' as Rating, event: dir > 0 ? 'manual-up' as const : 'manual-down' as const }].slice(-60) };
}

/** After a long break: every active ladder goes back one step (or to the bottom of the range on step 1). */
export function dropBack(p: ProgState, goal: string, date = new Date().toISOString()): ProgState {
  const ladders = { ...p.ladders };
  for (const l of activeLadders(p)) {
    const lp = ladders[l]; if (!lp) continue;
    const steps = stepsOf(l, p.advancedHinge);
    const n = lp.stepIndex > 0 ? stepBy(lp, l, -1, goal, p.advancedHinge, date) : { ...lp, target: range(goal, steps[0].unit)[0], streakTop: 0, streakFail: 0 };
    const h = n.history.length && n.history[n.history.length - 1].date === date ? n.history.slice(0, -1) : n.history;
    ladders[l] = { ...n, history: [...h, { date, step: lp.stepIndex, reps: [], rating: 'right' as Rating, event: 'break' as const }].slice(-60) };
  }
  return { ...p, ladders, gapAck: date };
}

/** Days since the last logged progression session (null if none). */
export const gapDays = (p: ProgState, now = Date.now()) => p.lastSession ? Math.floor((now - Date.parse(p.lastSession)) / 864e5) : null;
/** Suggest dropping back a step after this many idle days. */
export const GAP_SUGGEST = 10;
/** True when the app should offer "drop back a step" (10+ idle days, not yet answered for this break). */
export function suggestDropBack(p: ProgState, now = Date.now()): boolean {
  const g = gapDays(p, now); if (g == null || g < GAP_SUGGEST) return false;
  return !(p.gapAck && p.lastSession && Date.parse(p.gapAck) >= Date.parse(p.lastSession));
}

/**
 * Keep stored targets inside the current goal's range (after a goal change or a data migration).
 * A goal change also resets the promotion/demotion streaks, which were earned against the old range.
 * Returns the same object when nothing changes.
 */
export function fitToGoal(p: ProgState, goal: string): ProgState {
  if (!isGoal(goal)) return p;
  const changed = !!p.goal && p.goal !== goal; let touched = p.goal !== goal;
  const ladders = { ...p.ladders };
  for (const l of ALL_LADDERS) {
    const lp = ladders[l]; if (!lp) continue;
    const steps = stepsOf(l, p.advancedHinge); const st = steps[Math.min(lp.stepIndex, steps.length - 1)];
    const [lo, hi] = range(goal, st.unit); const target = Math.max(lo, Math.min(hi, lp.target));
    if (target !== lp.target || (changed && (lp.streakTop || lp.streakFail))) {
      ladders[l] = { ...lp, target, ...(changed ? { streakTop: 0, streakFail: 0 } : {}) }; touched = true;
    }
  }
  return touched ? { ...p, ladders, goal } : p;
}

// ---------- Placement ----------
export interface TestResult { pushups?: number; inclineMax?: number; plankSecs?: number; squats60?: number; bridgeSecs?: number; slBridge?: number; proneRows?: number; hangSecs?: number; pullups?: number; }

export function placeFromTest(t: TestResult): Partial<Record<LadderId, number>> {
  const o: Partial<Record<LadderId, number>> = {};
  if (t.pushups != null) { const p = t.pushups; o.push = p === 0 ? ((t.inclineMax ?? 0) < 8 ? 0 : 1) : p < 10 ? 1 : p < 25 ? 2 : p < 40 ? 3 : 4; }
  // Core: plank > 120 s goes to Tuck L-Sit (index 4 since V-Up left the ladder).
  if (t.plankSecs != null) { const s = t.plankSecs; o.core = s < 30 ? 0 : s < 60 ? 1 : s < 90 ? 2 : s <= 120 ? 3 : 4; }
  if (t.squats60 != null) { const q = t.squats60; o.squat = q < 15 ? 0 : q <= 30 ? 1 : q <= 45 ? 2 : 3; }
  // Hinge: 15+ single-leg bridges go to Single-Leg Hip Thrust (index 4), not the balance-limited Single-Leg Deadlift.
  const slPlace = (sl: number) => sl >= 15 ? 4 : sl >= 10 ? 2 : 1;
  if (t.bridgeSecs != null) o.hinge = t.bridgeSecs < 45 ? 0 : slPlace(t.slBridge ?? 0);
  else if (t.slBridge != null) o.hinge = t.slBridge === 0 ? 0 : slPlace(t.slBridge);
  if (t.proneRows != null) { const r = t.proneRows; o.pull = r < 10 ? 0 : r <= 20 ? 1 : 2; }
  // Bar: from the hang and pull-ups; if the hang was skipped, pull-ups alone still place you.
  const byPullups = (p: number) => p < 5 ? 3 : p < 10 ? 4 : 5;
  if (t.hangSecs != null) { const h = t.hangSecs, p = t.pullups ?? 0; o.bar = h < 20 ? 0 : p === 0 ? 1 : byPullups(p); }
  else if (t.pullups != null) o.bar = t.pullups === 0 ? 0 : byPullups(t.pullups);
  return o;
}

/** Skipped test: fall back on the quiz level (Recruit / Soldier / Ranger). */
export function placeFromLevel(level: string): Record<LadderId, number> {
  const L = level === 'advanced' ? 2 : level === 'intermediate' ? 1 : 0;
  return { push: [1, 2, 3][L], pull: [0, 1, 2][L], bar: [0, 1, 3][L], squat: [0, 1, 2][L], hinge: [0, 1, 2][L], core: [0, 1, 2][L] };
}

/**
 * Apply placement results. Ladder history is kept (a re-test only moves the step and resets target and streaks).
 * A (re)test also answers the "you've been away" drop-back suggestion, so it isn't shown again for the same break.
 */
export function applyPlacement(p: ProgState, idx: Partial<Record<LadderId, number>>, goal: string, skipped: boolean, date = new Date().toISOString()): ProgState {
  const ladders = { ...p.ladders };
  for (const l of ALL_LADDERS) if (idx[l] != null) ladders[l] = { ...startAt(l, idx[l]!, goal, p.advancedHinge), history: p.ladders[l]?.history ?? [] };
  return { ...p, enabled: true, ladders, placement: { date, skipped }, gapAck: date, ...(isGoal(goal) ? { goal } : {}) };
}

/** "Skip test" when ladders already exist: keep every current step, only add missing ladders (from the quiz level). */
export function skipKeepingSteps(p: ProgState, level: string, goal: string, date = new Date().toISOString()): ProgState {
  return ensureLadders({ ...p, enabled: true, placement: p.placement ?? { date, skipped: true }, gapAck: date }, level, goal);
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

/**
 * Apply a finished workout's ladder results. `up` lists ladders the user chose to move up now ("too easy").
 * On a deload session the results are kept in the history but step, target and streaks stay where they are.
 */
export function applyWorkout(prog: ProgState, items: Item[], res: Results, up: LadderId[], goal: string, opts: { deload?: boolean; date?: string } = {}): ProgState {
  const ladders = { ...prog.ladders }; const date = opts.date ?? new Date().toISOString();
  for (const it of items) {
    const l = it.ladder; const r = l && res[l]; const lp = l && ladders[l]; if (!l || !r || !lp || !r.reps.length) continue;
    if (opts.deload) { ladders[l] = { ...lp, history: [...lp.history, { date, step: lp.stepIndex, reps: r.reps, rating: r.rating ?? 'right', event: 'deload' as const }].slice(-60) }; continue; }
    let n = applyResult(lp, l, r.reps, r.rating ?? 'right', goal, prog.advancedHinge, date, it.sets);
    if (up.includes(l) && n.stepIndex === lp.stepIndex) n = moveUp(n, l, goal, prog.advancedHinge);
    ladders[l] = n;
  }
  return { ...prog, ladders, lastSession: date };
}
