import type { Answers } from './plan';
import { LEGACY_IDS } from './data';
import { sanitizeMeasures } from './measures';
import { ALL_LADDERS, isIsoDate, type Rating } from './progression';
import type { LadderId } from './ladders';

/** Main app state under drillplan.v2 (quiz answers, stage, finished sessions). Everything read back is validated here. */
export const KEY = 'drillplan.v2';
export type Stage = 'quiz' | 'results' | 'app';
export interface State {
  stage: Stage; step: number; a: Answers; done: Record<string, string>;
  /** Program cycle (1 = first 4 weeks). Each new cycle starts a little harder; week 4 of every cycle is a deload. */
  cycle?: number;
}
export const defAnswers: Answers = { goal: '', age: '', level: '', place: '', days: null, minutes: null, focus: [], units: 'imperial', height: null, weight: null, target: null };
export const freshState = (): State => ({ stage: 'quiz', step: 0, a: { ...defAnswers, focus: [] }, done: {} });

export const GOALS = ['build', 'lose', 'fit'];
export const AGES = ['18-29', '30-39', '40-49', '50+'];
export const LEVELS = ['beginner', 'intermediate', 'advanced'];
export const PLACES = ['home', 'barracks', 'outdoors'];
export const FOCUS = ['chest', 'arms', 'back', 'core', 'legs', 'cardio'];
export const DAYS = [2, 3, 4, 5];
export const MINUTES = [15, 20, 30, 45];

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const pick = (v: unknown, list: string[]) => (typeof v === 'string' && list.includes(v) ? v : '');
const pickN = (v: unknown, list: number[]) => (typeof v === 'number' && list.includes(v) ? v : null);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export function sanitizeAnswers(v: unknown): Answers {
  const o = isObj(v) ? v : {};
  const focus = Array.isArray(o.focus) ? [...new Set(o.focus.filter((f): f is string => typeof f === 'string' && FOCUS.includes(f)))] : [];
  return sanitizeMeasures({
    goal: pick(o.goal, GOALS), age: pick(o.age, AGES),
    level: pick(o.level, LEVELS), place: pick(o.place, PLACES), days: pickN(o.days, DAYS), minutes: pickN(o.minutes, MINUTES), focus,
    units: o.units === 'metric' ? 'metric' : 'imperial', height: num(o.height), weight: num(o.weight), target: num(o.target),
  });
}

/** Session keys look like w1d2 (week 1–9, day 1–7). */
export const DONE_KEY = /^w[1-9]d[1-7]$/;

/** Validate drillplan.v2 data (from localStorage or a backup). `maxStep` is the last quiz question index. */
export function sanitizeState(v: unknown, maxStep: number): State {
  if (!isObj(v)) return freshState();
  const a = sanitizeAnswers(v.a);
  let stage: Stage = v.stage === 'results' || v.stage === 'app' ? v.stage : 'quiz';
  // A finished quiz must have a goal and a level; otherwise send the user back to the quiz rather than guessing.
  if (stage !== 'quiz' && (!a.goal || !a.level)) stage = 'quiz';
  const step = typeof v.step === 'number' && Number.isFinite(v.step) ? Math.max(0, Math.min(maxStep, Math.round(v.step))) : 0;
  let done: Record<string, string> = {};
  if (isObj(v.done)) for (const [k, t] of Object.entries(v.done)) if (DONE_KEY.test(k) && isIsoDate(t)) done[k] = t;
  // Sessions saved for more days per week than the plan has now (an older build didn't rebase them): rebase once.
  const dpw = a.days ?? 3; const maxDay = Math.max(0, ...Object.keys(done).map(k => Number(k.slice(3))));
  if (maxDay > dpw) done = rebaseDone(done, Math.min(5, maxDay), dpw);
  const s: State = { stage, step, a, done };
  if (typeof v.cycle === 'number' && Number.isInteger(v.cycle) && v.cycle > 1 && v.cycle < 100) s.cycle = v.cycle;
  return s;
}

/**
 * Keep the user's place in the 4-week cycle when the days per week change (e.g. 5 -> 2):
 * finished weeks stay finished and the current week keeps the same share of its sessions done.
 * The newest completion times are kept on the newest sessions. Never more sessions than the new plan has.
 */
export function rebaseDone(done: Record<string, string>, oldDays: number, newDays: number): Record<string, string> {
  const entries = Object.entries(done).filter(([k]) => DONE_KEY.test(k));
  if (oldDays === newDays || !entries.length) return Object.fromEntries(entries);
  const n = Math.min(entries.length, 4 * oldDays);
  const weeks = Math.floor(n / oldDays), rem = n - weeks * oldDays;
  const count = Math.min(4 * newDays, weeks * newDays + Math.round((rem / oldDays) * newDays));
  const times = entries.map(([, t]) => t).sort();
  const out: Record<string, string> = {};
  for (let i = 0; i < count; i++) {
    const w = Math.floor(i / newDays) + 1, d = (i % newDays) + 1;
    out[`w${w}d${d}`] = times[Math.max(0, times.length - count + i)];
  }
  return out;
}

/** Old drill ids in saved data are mapped to their current ids while parsing. */
export const legacyReviver = (_k: string, v: unknown) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(LEGACY_IDS, v) ? LEGACY_IDS[v] : v);

export function loadState(raw: string | null, maxStep: number): State {
  try { if (raw) return sanitizeState(JSON.parse(raw, legacyReviver), maxStep); } catch { /* corrupt: start fresh */ }
  return freshState();
}

// ---------- In-progress workout (survives a reload) ----------
export const SESSION_KEY = 'drillplan.session.v1';
export interface LadderLog { reps: (number | null)[]; rating?: Rating; }
export interface Session {
  v: 1; key: string; sig: string; i: number;
  res: Partial<Record<LadderId, LadderLog>>; mv: LadderId[]; ask: LadderId | null; savedAt: string;
}
const RATINGS = ['easy', 'right', 'hard'];
const isLadder = (v: unknown): v is LadderId => typeof v === 'string' && (ALL_LADDERS as string[]).includes(v);

export function sanitizeSession(v: unknown): Session | null {
  if (!isObj(v) || v.v !== 1 || typeof v.key !== 'string' || !DONE_KEY.test(v.key) || typeof v.sig !== 'string' || v.sig.length > 4000 || !isIsoDate(v.savedAt)) return null;
  if (typeof v.i !== 'number' || !Number.isInteger(v.i) || v.i < 0 || v.i > 500) return null;
  const res: Session['res'] = {};
  if (isObj(v.res)) for (const l of ALL_LADDERS) {
    const r = v.res[l]; if (!isObj(r) || !Array.isArray(r.reps)) continue;
    const log: LadderLog = { reps: r.reps.slice(0, 10).map(x => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.min(9999, Math.round(x)) : null)) };
    if (typeof r.rating === 'string' && RATINGS.includes(r.rating)) log.rating = r.rating as Rating;
    res[l] = log;
  }
  const mv = Array.isArray(v.mv) ? [...new Set(v.mv.filter(isLadder))] : [];
  return { v: 1, key: v.key, sig: v.sig, i: v.i, res, mv, ask: isLadder(v.ask) ? v.ask : null, savedAt: v.savedAt };
}
export function loadSession(raw: string | null): Session | null { try { return raw ? sanitizeSession(JSON.parse(raw)) : null; } catch { return null; } }
