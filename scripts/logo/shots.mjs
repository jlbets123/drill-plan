// Screenshots of the header lockup in each theme + the welcome screen. URL=... PREFIX=... node scripts/logo/shots.mjs
import { chromium } from 'playwright';
const U = process.env.URL || 'http://localhost:4179/drill-plan/', P = process.env.PREFIX || 'dev-logo', OUT = process.env.OUT || 'screenshots';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--mute-audio'] });
for (const t of ['white', 'slate', 'dark', 'sand']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('PAGEERROR', e.message));
  await p.goto(U); await p.evaluate(() => localStorage.clear());
  await p.evaluate(t => localStorage.setItem('drillplan.theme', t), t); await p.reload(); await p.waitForTimeout(500);
  if (t === 'white' || t === 'dark') await p.screenshot({ path: `${OUT}/${P}-welcome-${t}.png` });
  await p.getByText('Skip, use defaults ›', { exact: true }).click(); await p.waitForTimeout(500);
  await p.screenshot({ path: `${OUT}/${P}-header-${t}.png` });
  console.log(t, await p.evaluate(() => { const r = document.querySelector('header .logo').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), document.querySelector('header .lg-mark').getBoundingClientRect().height]; }));
  await ctx.close();
}
await b.close();
