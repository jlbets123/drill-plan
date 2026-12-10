/**
 * Workout cues: short beeps made with the Web Audio API (no sound files, no network) and vibration.
 * Everything is feature-detected; on browsers without support the calls do nothing.
 */
type AC = typeof AudioContext;
let ctx: AudioContext | null = null;

/** Create/resume the audio context. Call from a tap (browsers only allow audio after a user gesture). */
export function unlockAudio(): void {
  try {
    if (typeof window === 'undefined') return;
    const Ctor: AC | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AC }).webkitAudioContext;
    if (!Ctor) return;
    if (!ctx) ctx = new Ctor();
    if (ctx.state === 'suspended') void ctx.resume().catch(() => { /* ignore */ });
  } catch { /* audio unavailable */ }
}

export type Beep = 'tick' | 'end' | 'target' | 'rep';
const TONES: Record<Beep, [freq: number, secs: number, gap?: number]> = { tick: [660, 0.11], end: [880, 0.42], target: [990, 0.16, 0.2], rep: [820, 0.05] };

export function beep(kind: Beep): void {
  try {
    if (!ctx) unlockAudio();
    if (!ctx || ctx.state === 'closed') return;
    const [f, d, gap] = TONES[kind];
    const play = (at: number) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.25, at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);
      o.connect(g).connect(ctx!.destination); o.start(at); o.stop(at + d + 0.03);
    };
    const t = ctx.currentTime + 0.01; play(t); if (gap) play(t + gap);
  } catch { /* ignore */ }
}

export const canVibrate = (): boolean => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
export const canBeep = (): boolean => typeof window !== 'undefined' && !!(window.AudioContext ?? (window as unknown as { webkitAudioContext?: AC }).webkitAudioContext);
export function buzz(pattern: number | number[]): void { try { if (canVibrate()) navigator.vibrate(pattern); } catch { /* ignore */ } }

/** Cue preferences, stored under their own key. */
export const PREFS_KEY = 'drillplan.prefs.v1';
export interface Prefs { sound: boolean; vibrate: boolean; }
export const defaultPrefs = (): Prefs => ({ sound: true, vibrate: true });
export function sanitizePrefs(v: unknown): Prefs {
  const d = defaultPrefs();
  if (!v || typeof v !== 'object' || Array.isArray(v)) return d;
  const o = v as Record<string, unknown>;
  return { sound: typeof o.sound === 'boolean' ? o.sound : d.sound, vibrate: typeof o.vibrate === 'boolean' ? o.vibrate : d.vibrate };
}
export function loadPrefs(raw: string | null): Prefs { try { return sanitizePrefs(raw ? JSON.parse(raw) : null); } catch { return defaultPrefs(); } }

/** One cue: a beep and/or a vibration depending on the preferences. */
export function cue(p: Prefs, kind: Beep): void {
  if (p.sound) beep(kind);
  if (p.vibrate) buzz(kind === 'tick' ? 60 : kind === 'rep' ? 25 : kind === 'target' ? [80, 80, 80] : 300);
}
