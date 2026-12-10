/* Drill Plan service worker (generated at build time). Same-origin only; no third-party requests. */
'use strict';
const CORE = 'drillplan-core-da5ee88ee1ca';
const MEDIA = 'drillplan-media-cfe717ea3557';
const PRECACHE = ["assets/Inter-400-46ZR2S42.woff2","assets/Inter-600-DTyV5hq2.woff2","assets/index-C3qYsjy7.css","assets/index-Djby3oMj.js","index.html","favicon.svg","favicon-32.png","apple-touch-icon.png","icon-192.png","icon-512.png","icon-maskable-512.png","manifest.webmanifest","logo-full.svg","logo-mark.svg","demos/hg_nordic-0.webp","demos/hg_nordic-1.webp","demos/hg_slide-0.webp","demos/hg_slide-1.webp","demos/pull_invstraight-0.webp","demos/pull_invstraight-1.webp","demos/push_onearm-0.webp","demos/push_onearm-1.webp","clips/8count.webp","clips/airsquat.webp","clips/bar_hang.webp","clips/bar_neg.webp","clips/bar_pullup.webp","clips/bar_scap.webp","clips/bar_top.webp","clips/bearcrawl.webp","clips/bendreach.webp","clips/bentleg.webp","clips/burpee.webp","clips/childpose.webp","clips/core_tap.webp","clips/firehydrant.webp","clips/flutter.webp","clips/fwdlunge.webp","clips/hg_bridge.webp","clips/hg_march.webp","clips/hg_slbridge.webp","clips/hg_sldl.webp","clips/highjumper.webp","clips/hrpu.webp","clips/ishoulder.webp","clips/jacks.webp","clips/lateralleg.webp","clips/lsetup.webp","clips/medialleg.webp","clips/mountainclimber.webp","clips/overhead.webp","clips/plank.webp","clips/powerjump.webp","clips/pronerow.webp","clips/pull_invbent.webp","clips/push_archer.webp","clips/push_close.webp","clips/push_decline.webp","clips/push_incline.webp","clips/push_wall.webp","clips/pushup.webp","clips/rearlunge.webp","clips/rower.webp","clips/singlelegpush.webp","clips/situp.webp","clips/sq_apistol.webp","clips/sq_box.webp","clips/sq_bulgarian.webp","clips/sq_shrimp.webp","clips/sq_split.webp","clips/squatbender.webp","clips/squatthrust.webp","clips/swimmer.webp","clips/tpushup.webp","clips/tshoulder.webp","clips/turnjump.webp","clips/vup.webp","clips/windmill.webp","clips/yshoulder.webp"];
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
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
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
  if (/\.(webm|mp4)$/.test(url.pathname)) { e.respondWith(media(e, url)); return; }
  e.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req)));
});
