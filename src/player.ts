import type { Day, Item } from './plan';
import type { LadderId } from './ladders';
import type { Results } from './progression';
import type { LadderLog } from './state';

/** Pure helpers behind the workout player (kept out of the component so they can be unit-tested). */
export type Phase = { item: Item; set: number; kind: 'work' | 'rest' };

/** Work and rest phases for a day. There is no rest after the very last set (straight to "Mission complete"). */
export function buildPhases(day: Pick<Day, 'items'>): Phase[] {
  const p: Phase[] = [];
  day.items.forEach(item => { for (let k = 1; k <= item.sets; k++) { p.push({ item, set: k, kind: 'work' }); p.push({ item, set: k, kind: 'rest' }); } });
  if (p.length && p[p.length - 1].kind === 'rest') p.pop();
  return p;
}

/** Fingerprint of a day's content, so a saved session is only resumed into the same workout. */
export const daySig = (day: Pick<Day, 'items'>) => day.items.map(it => `${it.ex.id}:${it.sets}:${it.reps ?? ''}:${it.secs ?? ''}`).join('|');

export type Logs = Partial<Record<LadderId, LadderLog>>;

/** Record set `set` (1-based) without touching the other sets, so going back with Prev and re-logging only changes that set. */
export function logSet(res: Logs, lad: LadderId, set: number, v: number | null): Logs {
  const reps = [...(res[lad]?.reps ?? [])];
  while (reps.length < set) reps.push(null);
  reps[set - 1] = v;
  return { ...res, [lad]: { ...res[lad], reps } };
}
export const valueAt = (res: Logs, lad: LadderId, set: number): number | null => res[lad]?.reps[set - 1] ?? null;
export const logged = (l?: LadderLog): number[] => (l?.reps ?? []).filter((r): r is number => typeof r === 'number');

/** Results for progression: only sets that were actually logged. */
export function toResults(res: Logs): Results {
  const out: Results = {};
  for (const [l, r] of Object.entries(res) as [LadderId, LadderLog][]) { const reps = logged(r); if (reps.length) out[l] = { reps, ...(r.rating ? { rating: r.rating } : {}) }; }
  return out;
}

/** Wall-clock stopwatch: accumulated ms plus the running segment. Backgrounded tabs and locked phones don't make it drift. */
export interface Clock { base: number; from: number | null; }
export const clockZero = (): Clock => ({ base: 0, from: null });
export const elapsed = (c: Clock, now = Date.now()) => c.base + (c.from != null ? now - c.from : 0);
export const clockStart = (c: Clock, now = Date.now()): Clock => (c.from != null ? c : { base: c.base, from: now });
export const clockStop = (c: Clock, now = Date.now()): Clock => (c.from == null ? c : { base: c.base + now - c.from, from: null });
/** Whole seconds left on a countdown of `dur` seconds (rounded up, never below 0). */
export const secsLeft = (dur: number, c: Clock, now = Date.now()) => Math.max(0, Math.ceil(dur - elapsed(c, now) / 1000));
export const secsUp = (c: Clock, now = Date.now()) => Math.floor(elapsed(c, now) / 1000);
