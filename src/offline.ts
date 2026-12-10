import { VIDEO_DEMOS } from './demos';

/** "Download all demos": fetch every clip once so the service worker keeps it for offline use. Same-origin only. */
declare const __CLIP_BYTES__: { webm: number; mp4: number };
export const CLIP_IDS = Object.keys(VIDEO_DEMOS).sort();
export type Fmt = 'webm' | 'mp4';
/** The format this browser's <video> will pick (the player lists WebM first, then MP4). */
export const clipFormat = (): Fmt => { try { return document.createElement('video').canPlayType('video/webm') ? 'webm' : 'mp4'; } catch { return 'mp4'; } };
export const clipBytes = (f: Fmt): number => (typeof __CLIP_BYTES__ === 'object' ? __CLIP_BYTES__[f] : 0);
export const clipUrl = (id: string, f: Fmt) => new URL(`${import.meta.env.BASE_URL}clips/${id}.${f}`, location.origin).href;
/** Offline saving works once a service worker controls the page (production build, second load). */
export const canSaveOffline = () => typeof navigator !== 'undefined' && !!navigator.serviceWorker?.controller && typeof caches !== 'undefined';

/** How many clips (of this format) are already saved for offline use. */
export async function countSaved(f: Fmt): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  const keys = (await caches.keys()).filter(k => k.startsWith('drillplan-media-'));
  let n = 0;
  for (const id of CLIP_IDS) { const u = clipUrl(id, f); for (const k of keys) if (await (await caches.open(k)).match(u)) { n++; break; } }
  return n;
}

/** Download every clip not saved yet, 3 at a time. Reports progress; a failed clip is counted and reported, not retried. */
export async function downloadAll(f: Fmt, progress: (done: number, total: number) => void, signal?: AbortSignal): Promise<{ ok: number; failed: number }> {
  let ok = 0, failed = 0, done = 0; const queue = [...CLIP_IDS]; const total = queue.length;
  const worker = async () => {
    while (queue.length && !signal?.aborted) {
      const id = queue.shift()!;
      try { const r = await fetch(clipUrl(id, f), { credentials: 'same-origin', signal }); if (r.ok) { await r.arrayBuffer(); ok++; } else failed++; } catch { failed++; }
      progress(++done, total);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return { ok, failed };
}
