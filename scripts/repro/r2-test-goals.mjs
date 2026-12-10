// Fitness test mode and skill goals, headless at 375x667 in EN and ES. Usage: node scripts/repro/r2-test-goals.mjs [url]
import { chromium } from 'playwright';
const U = process.argv[2] || 'http://localhost:4321/drill-plan/';
const SHOT = '/workspace/drill-plan-notes/screenshots/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--mute-audio'] });
const bad = []; const ok = (n, c, d = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${c ? '' : ' — ' + d}`); if (!c) bad.push(n); };
const ago = d => new Date(Date.now() - d * 864e5).toISOString();
for (const lang of ['en', 'es']) {
  const ES = lang === 'es';
  const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, locale: ES ? 'es-ES' : 'en-US', serviceWorkers: 'block' });
  const p = await ctx.newPage(); p.on('pageerror', e => bad.push(`${lang} PAGEERROR ${e.message}`));
  const nav = i => p.locator('nav button').nth(i).click();
  await p.goto(U);
  await p.evaluate(([l, a]) => { localStorage.clear(); localStorage.setItem('drillplan.lang', l);
    localStorage.setItem('drillplan.v2', JSON.stringify({ stage: 'app', step: 0, a: { goal: 'fit', level: 'beginner', age: '30-39', place: 'home', days: 3, minutes: 20, focus: ['core'], units: 'metric' }, done: {} }));
    const L = (i, t) => ({ stepIndex: i, target: t, streakTop: 0, streakFail: 0, history: [] });
    localStorage.setItem('drillplan.prog.v1', JSON.stringify({ version: 1, rev: 2, enabled: true, pullupBar: false, advancedHinge: false, placement: { date: a, skipped: false }, ladders: { push: L(1, 8), pull: L(0, 8), squat: L(1, 8), hinge: L(0, 8), core: L(0, 30) } }));
    localStorage.setItem('drillplan.log.v1', JSON.stringify({ version: 1, sessions: [], pbs: {}, tests: [{ date: a, mode: 'record', ev: { pushups2: 3 } }], goals: [] }));
  }, [lang, ago(20)]);
  await p.reload(); await p.waitForTimeout(300);
  await nav(2); await p.waitForTimeout(150);
  await p.locator('button', { hasText: ES ? 'Hacer un test de condición física' : 'Start a fitness test' }).click(); await p.waitForTimeout(150);
  ok(`${lang}: start disabled until a test type is picked`, await p.locator('main > .cta').isDisabled());
  ok(`${lang}: no pull-ups without a bar`, await p.locator('ol.list.small li').count() === 3);
  await p.getByRole('radio', { name: ES ? /Test oficial/ : /Record test/ }).click();
  await p.screenshot({ path: SHOT + `r2fix-test-intro-${lang}.png` });
  await p.locator('main > .cta').click(); await p.waitForTimeout(150);
  // push-ups: 2:00 countdown, count by tapping
  await p.locator('.timerbtns button').click(); await p.waitForTimeout(1300);
  ok(`${lang}: countdown running`, /1:5\d/.test(await p.locator('.timerbtns button').innerText()), await p.locator('.timerbtns button').innerText());
  for (let i = 0; i < 6; i++) await p.locator('.replog .ring.tap').click();
  ok(`${lang}: next disabled while the clock runs`, await p.locator('.actionbar .cta').isDisabled());
  await p.screenshot({ path: SHOT + `r2fix-test-event-${lang}.png` });
  await p.locator('.timerbtns button').click(); await p.waitForTimeout(100);
  await p.locator('.actionbar .cta').click(); await p.waitForTimeout(150);
  // sit-ups: skip
  await p.locator('.actionbar .ghost').click(); await p.waitForTimeout(150);
  // plank: stopwatch
  await p.locator('.timerbtns button').click(); await p.waitForTimeout(2300); await p.locator('.timerbtns button').click(); await p.waitForTimeout(100);
  await p.locator('.actionbar .cta').click(); await p.waitForTimeout(150);
  const sum = await p.locator('main').innerText();
  ok(`${lang}: summary compares with the last record (+3)`, sum.includes('+3'), sum);
  await p.screenshot({ path: SHOT + `r2fix-test-summary-${lang}.png` });
  await p.locator('.actionbar .cta').click(); await p.waitForTimeout(200);
  const lg = await p.evaluate(() => JSON.parse(localStorage.getItem('drillplan.log.v1')));
  const t = lg.tests[lg.tests.length - 1];
  ok(`${lang}: record saved (6 push-ups, plank ~2 s, no sit-ups)`, t.mode === 'record' && t.ev.pushups2 === 6 && t.ev.plank >= 2 && t.ev.situps2 == null, JSON.stringify(t));
  const txt = await p.locator('main').innerText();
  ok(`${lang}: test history shows last/best`, txt.includes(ES ? 'última 6 · mejor 6' : 'last 6 · best 6'), '');
  // skill goals
  await p.getByRole('radio', { name: ES ? 'Primera dominada' : 'First pull-up' }).click();
  await p.locator('#goal-due').fill('2027-03-01');
  await p.locator('button', { hasText: ES ? 'Añadir objetivo' : 'Add goal' }).click(); await p.waitForTimeout(100);
  await p.getByRole('radio', { name: ES ? 'Primera flexión completa' : 'First full push-up' }).click();
  await p.locator('button', { hasText: ES ? 'Añadir objetivo' : 'Add goal' }).click(); await p.waitForTimeout(150);
  const g = await p.locator('#goals-h').locator('..').innerText();
  ok(`${lang}: pull-up goal asks for a bar`, g.includes(ES ? 'Necesitas una barra' : 'Needs a pull-up bar'), g);
  ok(`${lang}: push-up goal shows steps left`, g.includes(ES ? '1 paso hasta' : '1 step to'), g);
  ok(`${lang}: target date shown`, /2027/.test(g));
  await p.locator('#goals-h').scrollIntoViewIfNeeded(); await p.screenshot({ path: SHOT + `r2fix-goals-${lang}.png` });
  // reaching the step: a push-up PB on push_std stamps the goal
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('drillplan.log.v1')); l.pbs.push_std = { v: 3, date: new Date().toISOString() }; localStorage.setItem('drillplan.log.v1', JSON.stringify(l)); });
  await p.reload(); await p.waitForTimeout(300); await nav(2); await p.waitForTimeout(150);
  const lg2 = await p.evaluate(() => JSON.parse(localStorage.getItem('drillplan.log.v1')));
  ok(`${lang}: goal stamped as reached`, !!lg2.goals.find(x => x.skill === 'pushup')?.achieved);
  ok(`${lang}: reached shown`, (await p.locator('.goal.done').count()) === 1);
  await ctx.close();
}
await b.close();
console.log(bad.length ? `\n${bad.length} FAILED: ${bad.join('; ')}` : '\nall test-mode / goal checks passed');
process.exit(bad.length ? 1 : 0);
