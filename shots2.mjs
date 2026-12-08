// Video-demo screenshots (390x844, light). Usage: npm run build && npx vite preview --port 4173 & node shots2.mjs
import { chromium } from 'playwright';
const opt = process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] } : {};
const U = process.env.URL || 'http://localhost:4173/drill-plan/';
const b = await chromium.launch(opt);
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light' });
const p = await ctx.newPage();
p.on('pageerror', e => console.log('PAGEERROR', e.message));
p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
const media = [];
p.on('response', r => { if (/\/clips\//.test(r.url())) media.push(`${r.status()} ${r.headers()['content-type']} ${r.url().split('/').pop()}`); });
await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.reload();
await p.getByText('Skip, use defaults ›', { exact: true }).click(); await p.waitForTimeout(300);
await p.getByText('Start workout', { exact: true }).click();
let n = 0;
for (let i = 0; i < 60 && n < 3; i++) {
  const name = (await p.locator('h1').first().innerText()).trim();
  if (name.startsWith('Mission complete')) break;
  if (await p.locator('video.clip').count()) {
    await p.waitForTimeout(2200);
    const st = await p.evaluate(() => { const v = document.querySelector('video.clip'); return v && { t: v.currentTime.toFixed(2), paused: v.paused, src: v.currentSrc.split('/').pop(), w: v.videoWidth }; });
    console.log(name, JSON.stringify(st));
    await p.screenshot({ path: `screenshots/13-player-video-${++n}-light.png` });
  }
  for (let k = 0; k < 3; k++) await p.getByRole('button', { name: /^(Done|Skip)/ }).click().catch(() => {});
  await p.waitForTimeout(120);
}
await p.goto(U); await p.waitForTimeout(300);
await p.getByText('library', { exact: true }).first().click(); await p.waitForTimeout(1200);
await p.screenshot({ path: 'screenshots/16-library-light.png' });
await p.getByRole('button', { name: /Bent-Leg Lateral Raise/ }).first().click(); await p.waitForTimeout(1600);
await p.screenshot({ path: 'screenshots/17-details-svg-light.png' });
console.log(media.slice(0, 12).join('\n'));
await b.close();
const b2 = await chromium.launch(opt);
const c2 = await b2.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
const q = await c2.newPage(); await q.goto(U); await q.evaluate(() => localStorage.clear()); await q.reload();
await q.getByText('Skip, use defaults ›').click(); await q.getByText('Start workout', { exact: true }).click(); await q.waitForTimeout(800);
console.log('reduced: paused=', await q.evaluate(() => document.querySelector('video')?.paused), 'play btn', await q.getByRole('button', { name: /^Play .* demo/ }).count());
await q.screenshot({ path: 'screenshots/18-reduced-motion-video.png' });
await b2.close();
