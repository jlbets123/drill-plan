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
await p.getByText('library', { exact: true }).first().click(); await p.waitForTimeout(800);
for (const [nm, f] of [['8-Count Bodybuilder', '20-8count-light'], ['Side-Straddle Hop', '21-jumping-jacks-light'], ['Bear Crawl', '22-bear-crawl-light'], ['Burpee', '23-burpee-light'], ['Fire Hydrant', '24-fire-hydrant-light']]) {
  await p.getByRole('button', { name: new RegExp(nm) }).first().click(); await p.waitForTimeout(2500);
  const st = await p.evaluate(() => { const v = document.querySelector('video.clip'); return v && { t: v.currentTime.toFixed(2), paused: v.paused, src: v.currentSrc.split('/').pop(), w: v.videoWidth }; });
  console.log(nm, JSON.stringify(st));
  await p.screenshot({ path: `screenshots/${f}.png` });
  await p.getByText('‹ Back').click(); await p.waitForTimeout(400);
}
console.log(media.slice(0, 8).join('\n'));
await b.close();
