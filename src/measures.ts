import type { Answers } from './plan';

/** Body measurements from the quiz. Since the "empty quiz" change they may be missing (null) when the user left them blank. */
export type Units = Answers['units'];
export type MeasKey = 'height' | 'weight' | 'target';
export const MEAS_KEYS: MeasKey[] = ['height', 'weight', 'target'];

/** Accepted ranges per unit (height 100–250 cm, weight 30–300 kg, converted to inches / lb and rounded inwards). */
export const RANGES: Record<Units, Record<MeasKey, [number, number]>> = {
  metric: { height: [100, 250], weight: [30, 300], target: [30, 300] },
  imperial: { height: [40, 98], weight: [66, 661], target: [66, 661] },
};

/** Placeholder examples, in the field's unit. */
export const EXAMPLES: Record<Units, Record<MeasKey, number>> = {
  metric: { height: 175, weight: 75, target: 70 },
  imperial: { height: 69, weight: 165, target: 155 },
};

export const isFilled = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function inRange(k: MeasKey, v: number, units: Units): boolean {
  const [lo, hi] = RANGES[units][k];
  return v >= lo && v <= hi;
}

/** Empty is fine (optional); a filled value must be inside its range. */
export function measError(k: MeasKey, v: number | null | undefined, units: Units): boolean {
  if (typeof v === 'number' && Number.isNaN(v)) return true; // typed something that isn't a number
  return isFilled(v) ? !inRange(k, v, units) : false;
}

export function quizMeasuresOk(a: Pick<Answers, 'units' | MeasKey>): boolean {
  return MEAS_KEYS.every(k => !measError(k, a[k], a.units));
}

/** Converted values keep one decimal, so switching back and forth doesn't drift (180 lb -> 81.6 kg -> 179.9 lb, not 181). */
const conv = (v: number | null, f: (n: number) => number) => (isFilled(v) ? Math.round(f(v) * 10) / 10 : null);

/** Parse a typed number: accepts a decimal comma ("70,5") as well as a point. Empty -> null; junk -> NaN. */
export function parseNum(text: string): number | null {
  const t = text.trim().replace(/\s/g, '');
  if (t === '') return null;
  if (!/^\d+([.,]\d*)?$/.test(t)) return NaN;
  return Number(t.replace(',', '.'));
}

/** Switch units, converting only the values that were entered. */
export function convertUnits(a: Answers, units: Units): Answers {
  if (units === a.units) return a;
  const m = units === 'metric';
  return { ...a, units,
    height: conv(a.height, m ? n => n * 2.54 : n => n / 2.54),
    weight: conv(a.weight, m ? n => n * 0.4536 : n => n / 0.4536),
    target: conv(a.target, m ? n => n * 0.4536 : n => n / 0.4536) };
}

/** What the user typed before a unit switch, so switching back restores it exactly instead of drifting (165 lb -> 74.8 kg -> 164.9 lb). */
export interface UnitMemo { from: Units; vals: Record<MeasKey, number | null>; shown: Record<MeasKey, number | null> }
const pickM = (a: Answers): Record<MeasKey, number | null> => ({ height: a.height, weight: a.weight, target: a.target });
export function toggleUnits(a: Answers, units: Units, memo: UnitMemo | null): { a: Answers; memo: UnitMemo | null } {
  if (units === a.units) return { a, memo };
  const cur = pickM(a);
  if (memo && memo.from === units && MEAS_KEYS.every(k => Object.is(memo.shown[k], cur[k]))) return { a: { ...a, units, ...memo.vals }, memo: { from: a.units, vals: cur, shown: memo.vals } };
  const c = convertUnits(a, units);
  return { a: c, memo: { from: a.units, vals: cur, shown: pickM(c) } };
}

/** Saved answers edited after an upgrade may hold 0 or junk from cleared number inputs: treat those as empty. */
export function sanitizeMeasures(a: Answers): Answers {
  // Out-of-range numbers (e.g. 1e308 from a hand-edited backup) are dropped as if left blank.
  const fix = (k: MeasKey) => { const v = a[k]; return isFilled(v) && v > 0 && inRange(k, v, a.units === 'metric' ? 'metric' : 'imperial') ? v : null; };
  return { ...a, height: fix('height'), weight: fix('weight'), target: fix('target') };
}


/** Both weights present and valid, so the goal line and weight chart can be drawn. */
export function hasWeights(a: Pick<Answers, 'units' | 'weight' | 'target'>): boolean {
  return isFilled(a.weight) && isFilled(a.target) && inRange('weight', a.weight, a.units) && inRange('target', a.target, a.units);
}

/**
 * What the results screen shows for the weight goal. The chart direction must fit the goal:
 * no weight-loss line for "build muscle" and no gain line for "lose fat". Gains are projected slower than losses.
 */
export type Projection =
  | { kind: 'chart'; dir: 1 | -1; rate: number; weeks: number }
  | { kind: 'mismatch-build' | 'mismatch-lose' | 'same' }
  | null;
export function projection(a: Pick<Answers, 'goal' | 'units' | 'weight' | 'target'>): Projection {
  if (!hasWeights(a)) return null;
  const metric = a.units === 'metric';
  const diff = (a.target as number) - (a.weight as number);
  if (Math.abs(diff) < (metric ? 0.5 : 1)) return { kind: 'same' };
  if (a.goal === 'build' && diff < 0) return { kind: 'mismatch-build' };
  if (a.goal === 'lose' && diff > 0) return { kind: 'mismatch-lose' };
  const rate = diff < 0 ? (metric ? 0.5 : 1.1) : (metric ? 0.25 : 0.5);
  return { kind: 'chart', dir: diff < 0 ? -1 : 1, rate, weeks: Math.max(4, Math.round(Math.abs(diff) / rate)) };
}
