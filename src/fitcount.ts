export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** A tapped rep within this many ms of the previous one is ignored (a chest press can bounce). */
export const TAP_DEBOUNCE_MS = 300;
/** Pure debounce check, shared with the tests. */
export const acceptTap = (last: number, now: number, gap = TAP_DEBOUNCE_MS) => last < 0 || now - last >= gap;
/** Keep a typed total to digits, 0–9999; empty -> null. */
export function parseTotal(text: string): number | null { const d = text.replace(/\D/g, '').slice(0, 4); return d === '' ? null : Number(d); }
/** Seconds as "45 s" under a minute and "1:05" from one minute on (history and results use the same format). */
export const fmtSecs = (s: number) => (s < 60 ? `${s} s` : mmss(s));
