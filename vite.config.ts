import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Offline support: emits dist/sw.js, a small hand-written service worker (no dependency).
 * - Precaches the built app (index.html, hashed JS/CSS), icons, manifest, demo photos and video posters.
 * - Video clips are cached the first time they play (same-origin only) and served from cache offline, incl. Range requests.
 * - Cache names carry a content hash; old drillplan-* caches are deleted when a new version activates.
 */
function serviceWorker(): Plugin {
  const pub = 'public'
  const list = (dir: string, re: RegExp) => readdirSync(join(pub, dir)).filter(f => re.test(f)).sort().map(f => `${dir}/${f}`)
  const hashOf = (parts: (string | Buffer)[]) => { const h = createHash('sha256'); for (const p of parts) h.update(p); return h.digest('hex').slice(0, 12) }
  return {
    name: 'drillplan-sw',
    apply: 'build',
    enforce: 'post',
    generateBundle(_opts, bundle) {
      const built = Object.keys(bundle).filter(f => f !== 'sw.js' && !f.endsWith('.map')).sort()
      const statics = ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'manifest.webmanifest', 'logo-full.svg', 'logo-mark.svg',
        ...list('demos', /\.webp$/), ...list('clips', /\.webp$/)]
      const precache = [...built, ...statics]
      const files = Object.values(bundle).map(o => o.type === 'chunk' ? o.code : typeof o.source === 'string' ? o.source : Buffer.from(o.source))
      const coreV = hashOf([...precache, ...files.map(String), ...statics.map(f => readFileSync(join(pub, f)))])
      const clips = list('clips', /\.(webm|mp4)$/)
      const mediaV = hashOf(clips.map(f => readFileSync(join(pub, f))))
      const src = SW.replace('__CORE__', `drillplan-core-${coreV}`).replace('__MEDIA__', `drillplan-media-${mediaV}`).replace('__PRECACHE__', JSON.stringify(precache))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src })
    },
  }
}

const SW = `/* Drill Plan service worker (generated at build time). Same-origin only; no third-party requests. */
'use strict';
const CORE = '__CORE__';
const MEDIA = '__MEDIA__';
const PRECACHE = __PRECACHE__;
const SCOPE = new URL(self.registration.scope);
const INDEX = new URL('index.html', SCOPE).href;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CORE)
    .then((c) => c.addAll(PRECACHE.map((u) => new Request(new URL(u, SCOPE).href, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('drillplan-') && k !== CORE && k !== MEDIA).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function ranged(res, range) {
  return res.arrayBuffer().then((buf) => {
    const size = buf.byteLength;
    const m = /^bytes=(\\d*)-(\\d*)$/.exec(range.trim());
    let start = 0, end = size - 1;
    if (m) {
      if (m[1] === '' && m[2] !== '') { start = Math.max(0, size - Number(m[2])); }
      else { start = Number(m[1] || 0); if (m[2] !== '') end = Math.min(size - 1, Number(m[2])); }
    }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
    return new Response(buf.slice(start, end + 1), { status: 206, headers: {
      'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
  });
}

function media(e, url) {
  const key = url.origin + url.pathname;
  return caches.open(MEDIA).then((cache) => cache.match(key).then((hit) => {
    const range = e.request.headers.get('range');
    if (hit) return range ? ranged(hit, range) : hit;
    // Not cached, whole file asked for (e.g. "Download all demos"): one download, kept for offline use.
    if (!range) return fetch(key, { credentials: 'same-origin' }).then((r) => {
      if (r.ok && r.status === 200 && r.type === 'basic') { const copy = r.clone(); e.waitUntil(cache.put(key, copy).catch(() => undefined)); }
      return r;
    });
    // Not cached yet, ranged (video playback): answer from the network and store the whole file in the background for next time.
    e.waitUntil(fetch(key, { credentials: 'same-origin' })
      .then((r) => (r.ok && r.status === 200 && r.type === 'basic' ? cache.put(key, r) : undefined))
      .catch(() => undefined));
    return fetch(e.request);
  }));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return; // never touch other origins
  if (req.mode === 'navigate') {
    // Network first, revalidating past the HTTP cache (GitHub Pages sends max-age=600), so a new deploy shows up right away;
    // the cached app shell when offline.
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then((r) => {
      if (r.ok && !r.redirected && r.type === 'basic') { const copy = r.clone(); e.waitUntil(caches.open(CORE).then((c) => c.put(INDEX, copy))); }
      return r;
    }).catch(() => caches.match(INDEX).then((r) => r || Response.error())));
    return;
  }
  if (/\\.(webm|mp4)$/.test(url.pathname)) { e.respondWith(media(e, url)); return; }
  e.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req)));
});
`

// https://vite.dev/config/
// Served from GitHub Pages at https://jlbets123.github.io/drill-plan/
/** Total size of the demo clips per format, shown next to "Download all demos". */
function clipBytes() {
  const out = { webm: 0, mp4: 0 }
  for (const f of readdirSync(join('public', 'clips'))) { const m = /\.(webm|mp4)$/.exec(f); if (m) out[m[1] as 'webm' | 'mp4'] += statSync(join('public', 'clips', f)).size }
  return out
}

export default defineConfig({
  base: '/drill-plan/',
  plugins: [react(), serviceWorker()],
  define: { __CLIP_BYTES__: JSON.stringify(clipBytes()) },
})
