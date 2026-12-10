import { STEP_BY_ID, stepsOf, type LadderId } from './ladders';
import { ALL_LADDERS, isIsoDate, type ProgState } from './progression';
import type { Day } from './plan';
import type { Results } from './progression';

/**
 * Lifetime log under drillplan.log.v1: every finished session, personal bests per ladder step,
 * fitness-test scores and skill goals. Unlike drillplan.v2's `done` (one 4-week cycle), this is never wiped
 * by a new cycle or "Reset progress". Everything read back is validated here.
 */
export const LOG_KEY = 'drillplan.log.v1';
export const MAX_SESSIONS = 1000, MAX_TESTS = 200, MAX_GOALS = 10;

export interface SessionRec { date: string; key: string; cycle: number; min: number; title: string; lad?: LadderId[]; deload?: boolean }
export interface PB { v: number; date: string }
export type EventId = 'pushups2' | 'situps2' | 'plank' | 'pullups';
export type TestMode = 'practice' | 'record';
export interface TestRec { date: string; mode: TestMode; ev: Partial<Record<EventId, number>> }
export type SkillId = 'pushup' | 'pullup' | 'lsit' | 'pistol' | 'onearm';
export interface SkillGoal { skill: SkillId; created: string; due?: string; achieved?: string }
export interface Log { version: 1; sessions: SessionRec[]; pbs: Record<string, PB>; tests: TestRec[]; goals: SkillGoal[] }

export const EVENTS: { id: EventId; unit: 'reps' | 'secs'; secs?: number; bar?: boolean; demo: string }[] = [
  { id: 'pushups2', unit: 'reps', secs: 120, demo: 'pushup' },
  { id: 'situps2', unit: 'reps', secs: 120, demo: 'situp' },
  { id: 'plank', unit: 'secs', demo: 'plank' },
  { id: 'pullups', unit: 'reps', bar: true, demo: 'bar_pullup' },
];
/** Skill goals and the ladder step that counts as reaching them (a logged set on that step, or moving past it). */
export const SKILLS: Record<SkillId, { ladder: LadderId; step: string; min: number }> = {
  pushup: { ladder: 'push', step: 'push_std', min: 1 },
  pullup: { ladder: 'bar', step: 'bar_pullup', min: 1 },
  lsit: { ladder: 'core', step: 'core_lsit', min: 10 },
  pistol: { ladder: 'squat', step: 'sq_pistol', min: 1 },
  onearm: { ladder: 'push', step: 'push_onearm', min: 1 },
};
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
const EVENT_IDS = EVENTS.map(e => e.id);

export const emptyLog = (): Log => ({ version: 1, sessions: [], pbs: {}, tests: [], goals: [] });
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const KEY_RE = /^w[1-9]d[1-7]$/;
export const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + 'T00:00:00Z'));
const count = (v: unknown, hi: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= hi ? Math.round(v) : null);

export function sanitizeLog(v: unknown): Log {
  const out = emptyLog(); if (!isObj(v) || v.version !== 1) return out;
  if (Array.isArray(v.sessions)) for (const s of v.sessions.slice(-MAX_SESSIONS)) {
    if (!isObj(s) || !isIsoDate(s.date) || typeof s.key !== 'string' || !KEY_RE.test(s.key)) continue;
    const r: SessionRec = { date: s.date, key: s.key, cycle: count(s.cycle, 99) || 1, min: count(s.min, 300) ?? 0, title: typeof s.title === 'string' ? s.title.slice(0, 60) : '' };
    if (Array.isArray(s.lad)) { const l = [...new Set(s.lad.filter((x): x is LadderId => typeof x === 'string' && (ALL_LADDERS as string[]).includes(x)))]; if (l.length) r.lad = l; }
    if (s.deload === true) r.deload = true;
    out.sessions.push(r);
  }
  out.sessions.sort((a, b) => a.date.localeCompare(b.date));
  if (isObj(v.pbs)) for (const [id, pb] of Object.entries(v.pbs)) {
    if (!own(STEP_BY_ID, id) || !isObj(pb) || !isIsoDate(pb.date)) continue;
    const n = count(pb.v, 9999); if (n != null && n > 0) out.pbs[id] = { v: n, date: pb.date };
  }
  if (Array.isArray(v.tests)) for (const t of v.tests.slice(-MAX_TESTS)) {
    if (!isObj(t) || !isIsoDate(t.date) || (t.mode !== 'practice' && t.mode !== 'record') || !isObj(t.ev)) continue;
    const ev: TestRec['ev'] = {}; for (const id of EVENT_IDS) { const n = count(t.ev[id], 9999); if (n != null) ev[id] = n; }
    if (Object.keys(ev).length) out.tests.push({ date: t.date, mode: t.mode, ev });
  }
  out.tests.sort((a, b) => a.date.localeCompare(b.date));
  if (Array.isArray(v.goals)) for (const g of v.goals) {
    if (!isObj(g) || typeof g.skill !== 'string' || !own(SKILLS, g.skill) || !isIsoDate(g.created) || out.goals.some(x => x.skill === g.skill)) continue;
    const r: SkillGoal = { skill: g.skill as SkillId, created: g.created };
    if (isDay(g.due)) r.due = g.due; if (isIsoDate(g.achieved)) r.achieved = g.achieved;
    if (out.goals.length < MAX_GOALS) out.goals.push(r);
  }
  return out;
}
export function loadLog(raw: string | null): Log | null { if (raw == null) return null; try { return sanitizeLog(JSON.parse(raw)); } catch { return emptyLog(); } }

/** First run after the update: rebuild what we can from the current cycle's sessions and the ladder histories. */
export function migrateLog(done: Record<string, string>, cycle: number, prog: ProgState): Log {
  const log = emptyLog();
  for (const [key, date] of Object.entries(done)) if (KEY_RE.test(key) && isIsoDate(date)) log.sessions.push({ date, key, cycle, min: 0, title: '' });
  log.sessions.sort((a, b) => a.date.localeCompare(b.date));
  for (const l of ALL_LADDERS) {
    const lp = prog.ladders[l]; if (!lp) continue; const steps = stepsOf(l, true);
    for (const h of lp.history) { const st = steps[h.step]; const best = Math.max(0, ...h.reps); if (!st || !best) continue;
      if (!log.pbs[st.id] || best > log.pbs[st.id].v) log.pbs[st.id] = { v: best, date: h.date }; }
  }
  return log;
}

/** Log a finished workout: adds the session and updates personal bests. Returns the step ids that set a new best. */
export function recordWorkout(log: Log, day: Day, key: string, cycle: number, min: number, res: Results | undefined, date = new Date().toISOString()): { log: Log; newPbs: string[] } {
  const rec: SessionRec = { date, key, cycle, min, title: day.title, ...(day.ladders?.length ? { lad: day.ladders } : {}), ...(day.deload ? { deload: true } : {}) };
  const pbs = { ...log.pbs }; const newPbs: string[] = [];
  for (const it of day.items) {
    const r = it.ladder && res?.[it.ladder]; if (!r || !r.reps.length) continue;
    const best = Math.max(...r.reps); const id = it.ex.id;
    if (best > 0 && own(STEP_BY_ID, id) && best > (pbs[id]?.v ?? 0)) { pbs[id] = { v: best, date }; newPbs.push(id); }
  }
  return { log: { ...log, sessions: [...log.sessions, rec].slice(-MAX_SESSIONS), pbs }, newPbs };
}
/** Best values that a finished workout would beat (for the "new best" badge before logging). */
export const beats = (log: Log, stepId: string, v: number) => v > 0 && v > (log.pbs[stepId]?.v ?? 0);

// ---------- Streak ----------
/** Monday of the local week containing `ms`, as a day number (days since epoch, local). */
const weekStart = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return Math.round(d.getTime() / 864e5); };
/**
 * Weekly streak: consecutive weeks (Monday to Sunday, local time) with at least one session, counting back from this week.
 * A week with nothing logged yet doesn't break the streak until it is over.
 */
export function stats(log: Log, now = Date.now()): { total: number; streak: number; thisWeek: number; best: number } {
  const weeks = new Set(log.sessions.map(s => weekStart(Date.parse(s.date))));
  const cur = weekStart(now); const step = 7;
  let w = weeks.has(cur) ? cur : cur - step, streak = 0;
  // Weeks are 7 days apart except across a DST change (rounding above keeps them whole days).
  const has = (x: number) => weeks.has(x) || weeks.has(x - 1) || weeks.has(x + 1);
  while (has(w)) { streak++; w -= step; }
  const sorted = [...weeks].sort((a, b) => a - b); let best = 0, run = 0, prev = -99;
  for (const x of sorted) { run = Math.abs(x - prev - step) <= 1 ? run + 1 : 1; prev = x; best = Math.max(best, run); }
  return { total: log.sessions.length, streak, thisWeek: log.sessions.filter(s => weekStart(Date.parse(s.date)) === cur).length, best: Math.max(best, streak) };
}

/** Skill goal reached: a logged set at or above the minimum on that step, or the ladder already past it. */
export function skillReached(g: SkillId, log: Log, prog: ProgState): boolean {
  const s = SKILLS[g]; if ((log.pbs[s.step]?.v ?? 0) >= s.min) return true;
  const lp = prog.ladders[s.ladder]; if (!lp) return false;
  const i = stepsOf(s.ladder, true).findIndex(x => x.id === s.step); return i >= 0 && lp.stepIndex > i;
}
/** Steps left on the ladder before the skill's step (0 = you are on it). Null when the ladder isn't set up. */
export function stepsToSkill(g: SkillId, prog: ProgState): number | null {
  const s = SKILLS[g]; const lp = prog.ladders[s.ladder]; if (!lp) return null;
  const i = stepsOf(s.ladder, true).findIndex(x => x.id === s.step); return Math.max(0, i - lp.stepIndex);
}

/** Events offered: pull-ups only with a bar. */
export const eventsFor = (bar: boolean) => EVENTS.filter(e => !e.bar || bar);
/** Last and best "record" score for an event (practice tests are kept but not counted as records). */
export function recordsOf(log: Log, id: EventId): { last?: number; best?: number; n: number } {
  const xs = log.tests.filter(t => t.mode === 'record' && t.ev[id] != null).map(t => t.ev[id]!);
  return { last: xs[xs.length - 1], best: xs.length ? Math.max(...xs) : undefined, n: xs.length };
}
