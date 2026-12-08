// Headless screenshots (mobile 390x844). Usage: npm run build && npx vite preview --port 4173 & node shots.mjs
import { chromium } from 'playwright';
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light' });
const p = await ctx.newPage();
const U = process.env.URL || 'http://localhost:4173/drill-plan/';
p.on('pageerror', e => console.log('PAGEERROR', e.message));
p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
const shot = n => p.screenshot({ path: `screenshots/${n}.png` });
const click = async (t, o = {}) => { await p.getByText(t, { exact: true, ...o }).first().click(); await p.waitForTimeout(250); };
const photo = new Set(['Push-Up', 'Squat', 'Walking Lunge', 'Mountain Climber', 'Sit-Up', 'V-Up', 'Overhead Arm Pull']);
await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.reload();
await click('Skip, use defaults ›');
await shot('01-today-light');
await click('Start workout');
await p.waitForTimeout(700); await shot('02-player-svg-light');
let did = false;
for (let i = 0; i < 60; i++) {
  const name = (await p.locator('h1').first().innerText()).trim();
  if (!did && photo.has(name)) { await p.waitForTimeout(1500); await shot('03-player-photo-light'); console.log('photo drill:', name); did = true; }
  if (name.startsWith('Mission complete')) break;
  await p.getByRole('button', { name: /^(Done|Skip)/ }).click(); await p.waitForTimeout(80);
}
await click('Log workout');
await click('progress'); await shot('04-progress-light');
await click('settings'); await shot('05-settings-light');
await click('library'); await shot('06-library-light');
await p.getByRole('button', { name: /Rower/ }).first().click(); await p.waitForTimeout(600); await shot('07-details-svg-light');
await p.getByText('‹ Back').click(); await p.getByRole('button', { name: /^Hand-Release Push-Up/ }).first().click().catch(() => {});
await p.waitForTimeout(100);
// dark
await click('‹ Back').catch(() => {});
await click('settings'); await click('☾ Dark'); await shot('08-settings-dark');
await click('today'); await shot('09-today-dark');
await click('Start workout'); await p.waitForTimeout(700); await shot('10-player-svg-dark');
console.log('theme pref:', await p.evaluate(() => localStorage.getItem('drillplan.theme')), 'v2 present:', await p.evaluate(() => !!localStorage.getItem('drillplan.v2')));
await b.close();
// reduced motion: static frame + play button
const b2 = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
const c2 = await b2.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
const q = await c2.newPage(); await q.goto(U); await q.evaluate(() => localStorage.clear()); await q.reload();
await q.getByText('Skip, use defaults ›').click(); await q.getByText('Start workout', { exact: true }).click(); await q.waitForTimeout(500);
await q.screenshot({ path: 'screenshots/11-reduced-motion.png' });
console.log('play button visible under reduced motion:', await q.getByRole('button', { name: /^Play .* demo/ }).count());
await b2.close();
