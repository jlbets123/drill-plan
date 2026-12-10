// Calendar reminders (.ics) and "Download all demos" (service worker on), 375x667, EN and ES. Usage: node scripts/repro/r2-offline-rem.mjs [url]
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const U = process.argv[2] || 'http://localhost:4321/drill-plan/';
const SHOT = '/workspace/drill-plan-notes/screenshots/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--mute-audio'] });
const bad = []; const ok = (n, c, d = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${c ? '' : ' — ' + d}`); if (!c) bad.push(n); };
const origin = new URL(U).origin;
for (const lang of ['en', 'es']) {
  const ES = lang === 'es';
  const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, locale: ES ? 'es-ES' : 'en-US', acceptDownloads: true });
  const p = await ctx.newPage(); p.on('pageerror', e => bad.push(`${lang} PAGEERROR ${e.message}`));
  const foreign = []; ctx.on('request', r => { if (!r.url().startsWith(origin) && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) foreign.push(r.url()); });
  await p.goto(U);
  await p.evaluate(l => { localStorage.clear(); localStorage.setItem('drillplan.lang', l);
    localStorage.setItem('drillplan.v2', JSON.stringify({ stage: 'app', step: 0, a: { goal: 'fit', level: 'beginner', age: '30-39', place: 'home', days: 3, minutes: 20, focus: ['core'], units: 'metric' }, done: {} })); }, lang);
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(500);
  ok(`${lang}: page controlled by the service worker`, await p.evaluate(() => !!navigator.serviceWorker.controller));
  await p.locator('nav button').nth(3).click(); await p.waitForTimeout(300);
  // reminders
  const rb = p.locator('button', { hasText: ES ? 'Descargar recordatorios' : 'Download calendar reminders' });
  ok(`${lang}: reminder button disabled until days + time`, await rb.isDisabled());
  await p.getByRole('button', { name: ES ? 'lunes' : 'Monday' }).click(); await p.getByRole('button', { name: ES ? 'miércoles' : 'Wednesday' }).click();
  await p.fill('#rem-time', '18:30');
  const [dl] = await Promise.all([p.waitForEvent('download'), rb.click()]);
  const f = `/tmp/r2-rem-${lang}.ics`; await dl.saveAs(f); const ics = readFileSync(f, 'utf8');
  ok(`${lang}: .ics file`, dl.suggestedFilename() === 'drill-plan-reminders.ics' && ics.includes('RRULE:FREQ=WEEKLY;BYDAY=MO,WE') && /DTSTART:\d{8}T183000/.test(ics), ics.slice(0, 300));
  ok(`${lang}: .ics text in the app language`, ics.includes(ES ? 'SUMMARY:Entrenamiento de Drill Plan' : 'SUMMARY:Drill Plan workout'));
  await p.locator('#rem-h').scrollIntoViewIfNeeded(); await p.screenshot({ path: SHOT + `r2fix-reminders-${lang}.png` });
  // download all demos
  const st = await p.locator('#off-h').locator('..').innerText();
  ok(`${lang}: size estimate shown`, /(\d+[.,]\d) MB/.test(st) && st.includes(ES ? '0 de 57' : '0 of 57'), st);
  await p.locator('button', { hasText: ES ? 'Descargar todas las demostraciones' : 'Download all demos' }).click();
  await p.waitForTimeout(150); await p.locator('#off-h').scrollIntoViewIfNeeded(); await p.screenshot({ path: SHOT + `r2fix-offline-progress-${lang}.png` });
  await p.locator('#off-h').locator('..').locator('.note').waitFor({ timeout: 60000 });
  const st2 = await p.locator('#off-h').locator('..').innerText();
  ok(`${lang}: all 57 saved`, st2.includes(ES ? 'Los 57 vídeos' : 'All 57 demo videos'), st2);
  await ctx.setOffline(true);
  const r = await p.evaluate(async () => { const x = await fetch('/drill-plan/clips/rower.' + (document.createElement('video').canPlayType('video/webm') ? 'webm' : 'mp4')); return [x.status, (await x.arrayBuffer()).byteLength]; });
  ok(`${lang}: unseen clip plays offline`, r[0] === 200 && r[1] > 1000, JSON.stringify(r));
  await p.reload(); await p.waitForTimeout(400);
  ok(`${lang}: app loads offline`, await p.locator('nav button').count() === 4);
  ok(`${lang}: no third-party requests`, foreign.length === 0, foreign.join(' '));
  await ctx.close();
}
await b.close();
console.log(bad.length ? `\n${bad.length} FAILED: ${bad.join('; ')}` : '\nall reminder / offline checks passed');
process.exit(bad.length ? 1 : 0);
