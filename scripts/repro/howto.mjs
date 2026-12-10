import { chromium } from 'playwright';
const U = process.argv[2] || 'http://localhost:4399/drill-plan/';
const TAG = process.argv[3] || '';
const SHOT = '/workspace/drill-plan-notes/screenshots/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--mute-audio'] });
const bad = []; const ok = (n, c, d = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${c ? '' : ' — ' + d}`); if (!c) bad.push(n); };
const app = { stage: 'app', step: 0, a: { goal: 'fit', level: 'intermediate', age: '30-39', place: 'home', days: 3, minutes: 45, focus: ['core'], units: 'metric' }, done: {} };
const placed = { version: 1, enabled: true, pullupBar: false, advancedHinge: false, placement: { date: '2026-12-01T10:00:00Z', skipped: false }, ladders: { push: { stepIndex: 2, target: 10, streakTop: 0, streakFail: 0, history: [] }, pull: { stepIndex: 0, target: 8, streakTop: 0, streakFail: 0, history: [] }, squat: { stepIndex: 1, target: 10, streakTop: 0, streakFail: 0, history: [] }, hinge: { stepIndex: 0, target: 10, streakTop: 0, streakFail: 0, history: [] }, core: { stepIndex: 0, target: 30, streakTop: 0, streakFail: 0, history: [] } } };
for (const lang of ['en', 'es']) for (const theme of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); p.on('pageerror', e => bad.push('PAGEERROR ' + e.message));
  await p.goto(U);
  await p.evaluate(([lang, app, theme]) => { localStorage.clear(); localStorage.setItem('drillplan.lang', lang); localStorage.setItem('drillplan.theme', theme); localStorage.setItem('drillplan.v2', JSON.stringify(app)); }, [lang, app, theme]);
  await p.reload(); await p.waitForTimeout(500);
  const nav = p.locator('nav button'); await nav.nth(3).click(); await p.waitForTimeout(300);
  const btn = p.locator('.howto-btn');
  ok(`${lang}/${theme} before placement: box open`, (await btn.getAttribute('aria-expanded')) === 'true');
  const bb = await btn.boundingBox(); ok(`${lang}/${theme} button ≥44px`, bb.height >= 44, String(bb.height));
  await p.locator('.howto').evaluate(e => e.scrollIntoView({ block: 'center' }));
  if (theme === 'light') await p.screenshot({ path: SHOT + `prog-howto-${lang}${TAG}.png` });
  else await p.screenshot({ path: SHOT + `prog-howto-${lang}-dark${TAG}.png` });
  await btn.click(); ok(`${lang}/${theme} click collapses`, (await btn.getAttribute('aria-expanded')) === 'false' && !(await p.locator('.howto-body').isVisible()));
  await btn.focus(); await p.keyboard.press('Enter'); ok(`${lang}/${theme} keyboard Enter opens`, (await btn.getAttribute('aria-expanded')) === 'true');
  const ctl = await btn.getAttribute('aria-controls'); ok(`${lang}/${theme} aria-controls target exists`, !!(await p.locator(`[id="${ctl}"]`).count()));
  // after placement
  await p.evaluate(pl => localStorage.setItem('drillplan.prog.v1', JSON.stringify(pl)), placed);
  await p.reload(); await p.waitForTimeout(500); await p.locator('nav button').nth(3).click(); await p.waitForTimeout(300);
  ok(`${lang}/${theme} after placement: collapsed`, (await p.locator('.howto-btn').getAttribute('aria-expanded')) === 'false');
  await ctx.close();
}
await b.close(); console.log(bad.length ? 'BAD: ' + bad.join('; ') : 'ALL OK');
