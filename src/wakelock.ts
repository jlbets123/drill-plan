import { useEffect } from 'react';

/** Keep the screen awake while `on` (Screen Wake Lock API). Re-acquired when the page becomes visible again; no-op where unsupported. */
export function useWakeLock(on: boolean): void {
  useEffect(() => {
    if (!on || typeof navigator === 'undefined' || !('wakeLock' in navigator) || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | null = null; let dead = false;
    const get = async () => {
      if (dead || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
      try { const l = await navigator.wakeLock.request('screen'); if (dead) void l.release().catch(() => { /* ignore */ }); else lock = l; } catch { /* denied, e.g. low battery */ }
    };
    const vis = () => { if (document.visibilityState === 'visible') void get(); };
    void get();
    document.addEventListener('visibilitychange', vis);
    return () => { dead = true; document.removeEventListener('visibilitychange', vis); if (lock && !lock.released) void lock.release().catch(() => { /* ignore */ }); };
  }, [on]);
}
