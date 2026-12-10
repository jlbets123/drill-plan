// Theme screenshots. URL=... PREFIX=theme EXTRA=1 node scripts/repro/themes.mjs
import { chromium } from 'playwright';
const U = process.env.URL || 'http://localhost:4179/drill-plan/', P = process.env.PREFIX || 'theme', X = process.env.EXTRA;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--mute-audio'] });
for (const t of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('PAGEERROR', e.message));
  await p.goto(U); await p.evaluate(() => localStorage.clear());
  if (X && t === 'light') { await p.reload(); await p.waitForTimeout(400); await p.screenshot({ path: `screenshots/${P}-light-onboarding.png` }); }
  await p.evaluate(t => localStorage.setItem('drillplan.theme', t), t); await p.reload();
  await p.getByText('Skip, use defaults ›', { exact: true }).click(); await p.waitForTimeout(400);
  console.log(t, await p.evaluate(() => [document.documentElement.dataset.theme, document.querySelector('meta[name=theme-color]').content, [...document.scripts].map(s => s.src.split('/').pop()).join()]));
  await p.screenshot({ path: `screenshots/${P}-${t}-today.png` });
  await p.getByText('Start workout', { exact: true }).click(); await p.waitForTimeout(1800);
  await p.screenshot({ path: `screenshots/${P}-${t}-player.png` });
  if (X) {
    await p.getByRole('button', { name: /^Done/ }).first().click(); await p.waitForTimeout(500);
    await p.screenshot({ path: `screenshots/${P}-${t}-player2.png` });
    for (const n of ['library', 'progress', 'settings']) { await p.goto(U); await p.waitForTimeout(300); await p.getByText(n, { exact: true }).first().click(); await p.waitForTimeout(900); await p.screenshot({ path: `screenshots/${P}-${t}-${n}.png`, fullPage: n === 'settings' }); }
  }
  if (t === 'light') { await p.goto(U); await p.waitForTimeout(300); await p.getByText('settings', { exact: true }).first().click(); await p.waitForTimeout(500); await p.locator('.tpick').scrollIntoViewIfNeeded(); await p.screenshot({ path: `screenshots/${P}-settings-picker.png` }); }
  await ctx.close();
}
// migration: old 'white' -> light, 'system' -> auto
const ctx = await b.newContext(); const p = await ctx.newPage(); await p.goto(U);
await p.evaluate(() => localStorage.setItem('drillplan.theme', 'white')); await p.reload();
console.log('migrate', await p.evaluate(() => [document.documentElement.dataset.theme, localStorage.getItem('drillplan.theme')]));
await b.close();
