// Review 2 fixes, headless at 375x667 in English and Spanish. Usage: node scripts/repro/r2-fixes.mjs [url]
import { chromium } from 'playwright';
const U = process.argv[2] || 'http://localhost:4321/drill-plan/';
const SHOT = '/workspace/drill-plan-notes/screenshots/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--mute-audio'] });
const bad = []; const ok = (n, c, d = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${c ? '' : ' — ' + d}`); if (!c) bad.push(n); };
const iso = d => new Date(Date.UTC(2026, 10, d, 12)).toISOString();
const ladders = { push: { stepIndex: 4, target: 9, streakTop: 0, streakFail: 0, history: [] }, pull: { stepIndex: 1, target: 8, streakTop: 0, streakFail: 0, history: [] }, squat: { stepIndex: 2, target: 10, streakTop: 0, streakFail: 0, history: [] }, hinge: { stepIndex: 1, target: 10, streakTop: 0, streakFail: 0, history: [] }, core: { stepIndex: 0, target: 30, streakTop: 0, streakFail: 0, history: [] } };
for (const lang of ['en', 'es']) {
  const ES = lang === 'es';
  const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, locale: ES ? 'es-ES' : 'en-US', serviceWorkers: 'block' });
  // Spanish run simulates iPhone Safari: no vibration API.
  if (ES) await ctx.addInitScript(() => { delete Navigator.prototype.vibrate; });
  const p = await ctx.newPage(); p.on('pageerror', e => bad.push(`${lang} PAGEERROR ${e.message}`));
  const nav = i => p.locator('nav button').nth(i).click();
  await p.goto(U);
  // --- quiz measurements: ES defaults to cm/kg, toggle says in / lb, decimal comma accepted
  await p.evaluate(l => { localStorage.clear(); localStorage.setItem('drillplan.lang', l);
    localStorage.setItem('drillplan.v2', JSON.stringify({ stage: 'quiz', step: 7, a: { goal: 'fit', level: 'beginner', age: '30-39', place: 'home', days: 3, minutes: 20, focus: ['core'], units: 'imperial' }, done: {} })); }, lang);
  await p.reload(); await p.waitForTimeout(300);
  const unitOn = await p.locator('.toggle button.on').innerText();
  ok(`${lang}: units default ${ES ? 'cm / kg' : 'in / lb'}`, unitOn === (ES ? 'cm / kg' : 'in / lb'), unitOn);
  ok(`${lang}: no "ft / lb" label`, !(await p.getByText('ft / lb').count()));
  await p.fill('#meas-weight', ES ? '70,5' : '165.5'); await p.waitForTimeout(100);
  ok(`${lang}: decimal accepted`, !(await p.locator('#meas-weight-err').count()) && await p.inputValue('#meas-weight') === (ES ? '70,5' : '165.5'));
  await p.fill('#meas-height', 'abc'); await p.waitForTimeout(100);
  ok(`${lang}: junk shows an error`, await p.locator('#meas-height-err').count() === 1);
  await p.fill('#meas-height', ES ? '178' : '70');
  await p.screenshot({ path: SHOT + `r2fix-quiz-${lang}.png` });
  await p.locator('.meas .cta').click(); await p.waitForTimeout(200);
  ok(`${lang}: results have no BMI`, !(await p.getByText(ES ? 'IMC' : 'BMI', { exact: true }).count()));
  // --- B2: 5 days with 15 done -> retake with 2 days
  const done = {}; let k = 1; for (let w = 1; w <= 3; w++) for (let d = 1; d <= 5; d++) done[`w${w}d${d}`] = iso(k++);
  await p.evaluate(([done, ladders]) => {
    localStorage.setItem('drillplan.v2', JSON.stringify({ stage: 'app', step: 0, a: { goal: 'build', level: 'intermediate', age: '30-39', place: 'home', days: 5, minutes: 15, focus: ['core'], units: 'metric' }, done }));
    localStorage.setItem('drillplan.prog.v1', JSON.stringify({ version: 1, rev: 2, enabled: true, pullupBar: false, advancedHinge: false, placement: { date: '2026-11-01T00:00:00.000Z', skipped: false }, lastSession: '2026-11-01T00:00:00.000Z', ladders }));
  }, [done, ladders]);
  await p.reload(); await p.waitForTimeout(300);
  await nav(3); await p.locator('button', { hasText: ES ? 'Repetir el cuestionario' : 'Retake quiz' }).click(); await p.waitForTimeout(150);
  // walk: goal, age, level, place (click selected options), days = 2
  for (let i = 0; i < 4; i++) { await p.locator('.opt.on, .opt').first().click(); await p.waitForTimeout(250); }
  await p.locator('.opt', { hasText: /^2/ }).click(); await p.waitForTimeout(250);
  await p.locator('.opt', { hasText: '15' }).click(); await p.waitForTimeout(250);
  await p.locator('.cta').click(); await p.waitForTimeout(150);
  await p.locator('.meas .cta').click(); await p.waitForTimeout(150);
  await p.locator('.actionbar .cta').click(); await p.waitForTimeout(200);
  const kick = await p.locator('main small.muted').first().innerText();
  ok(`${lang}: after 5->2 days, next is week 4 day 1 (cycle position kept)`, /4 .*1/.test(kick), kick);
  await nav(2); await p.waitForTimeout(150);
  const cnt = await p.locator('main p', { hasText: '/' }).first().innerText();
  ok(`${lang}: progress 6 / 8`, cnt.startsWith('6 / 8'), cnt);
  const w = await p.locator('main > .progress div').first().evaluate(e => e.getBoundingClientRect().width / e.parentElement.getBoundingClientRect().width);
  ok(`${lang}: bar <= 100%`, w <= 1.001, String(w));
  // --- B7: real set count (15 min -> 2 sets)
  const tgt = await p.locator('.ladder small').first().innerText();
  ok(`${lang}: target label shows 2 sets`, /(Target|Objetivo) 2 ×/.test(tgt), tgt);
  await p.screenshot({ path: SHOT + `r2fix-progress-${lang}.png`, fullPage: true });
  // --- B5 + B1: gap note shows, retest Skip asks and keeps steps, note gone
  await nav(0); await p.waitForTimeout(150);
  ok(`${lang}: gap note shown after a long break`, await p.locator('.gapnote').count() === 1);
  await nav(3); await p.locator('button', { hasText: ES ? 'Repetir la prueba de nivel' : /retake placement test/i }).click(); await p.waitForTimeout(150);
  await p.locator('button', { hasText: ES ? 'mantener mis pasos actuales' : 'keep my current steps' }).click(); await p.waitForTimeout(150);
  ok(`${lang}: skip asks first`, await p.getByRole('dialog').count() === 1);
  await p.screenshot({ path: SHOT + `r2fix-skip-confirm-${lang}.png` });
  await p.getByRole('dialog').locator('button', { hasText: ES ? 'Mantener mis pasos' : 'Keep my steps' }).click(); await p.waitForTimeout(250);
  const pr = await p.evaluate(() => JSON.parse(localStorage.getItem('drillplan.prog.v1')));
  ok(`${lang}: skip kept push step 5 and core step 1`, pr.ladders.push.stepIndex === 4 && pr.ladders.core.stepIndex === 0, JSON.stringify(pr.ladders.push));
  await nav(0); await p.waitForTimeout(150);
  ok(`${lang}: gap note gone after retest/skip`, await p.locator('.gapnote').count() === 0);
  // --- B8: invalid ladder rebuilt on load
  await p.evaluate(() => { const pr = JSON.parse(localStorage.getItem('drillplan.prog.v1')); pr.ladders.core = { stepIndex: 'x' }; localStorage.setItem('drillplan.prog.v1', JSON.stringify(pr)); });
  await p.reload(); await p.waitForTimeout(300);
  ok(`${lang}: invalid ladder rebuilt`, await p.evaluate(() => !!JSON.parse(localStorage.getItem('drillplan.prog.v1')).ladders.core));
  // --- B10: bar on -> offer bar tests (bar-only placement)
  await nav(3); await p.waitForTimeout(100);
  await p.getByRole('switch', { name: ES ? 'Tengo una barra de dominadas' : /pull-up bar/i }).click(); await p.waitForTimeout(150);
  ok(`${lang}: bar tests offered`, await p.locator('button', { hasText: ES ? 'Hacer las pruebas en barra' : 'Take the bar tests' }).count() === 1);
  await p.locator('button', { hasText: ES ? 'Hacer las pruebas en barra' : 'Take the bar tests' }).click(); await p.waitForTimeout(150);
  ok(`${lang}: bar-only test has 2 tests`, await p.locator('ol.list.small li').count() === 2);
  await p.locator('main .row .link').first().click(); await p.waitForTimeout(150);
  // --- theme-color follows theme; update toast; tap targets
  await nav(3); await p.waitForTimeout(100);
  await p.locator('.tpick button').nth(2).click(); await p.waitForTimeout(100);
  ok(`${lang}: theme-color meta follows theme`, await p.evaluate(() => document.querySelector('meta[name="theme-color"]').content) === '#151a12');
  await p.locator('.tpick button').nth(0).click();
  const small = await p.evaluate(() => [...document.querySelectorAll('main button, main a, main summary, nav button, [role=switch]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 43.5 || r.width < 24); }).map(e => (e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 20) + ':' + Math.round(e.getBoundingClientRect().height)));
  ok(`${lang}: settings tap targets >= 44 px`, small.length === 0, small.join(' | '));
  ok(`${lang}: vibration switch ${ES ? 'hidden (no API)' : 'shown'}`, (await p.getByRole('switch', { name: ES ? 'Vibración' : 'Vibration' }).count()) === (ES ? 0 : 1));
  await p.evaluate(() => window.dispatchEvent(new Event('drillplan-update'))); await p.waitForTimeout(100);
  ok(`${lang}: update toast`, await p.locator('.toast').count() === 1);
  await p.screenshot({ path: SHOT + `r2fix-settings-${lang}.png` });
  if (ES) {
    const all = await p.evaluate(() => document.body.innerText);
    ok('es: about credits translated', all.includes('Las demostraciones en vídeo') && all.includes('detente si algo te duele'));
    await nav(1); await p.waitForTimeout(150);
    const lib = await p.evaluate(() => document.body.innerText);
    ok('es: no "Tijeras" in library', !/\bTijeras\b/.test(lib) && lib.includes('Batido de piernas'));
  }
  await ctx.close();
}
await b.close();
console.log(bad.length ? `\n${bad.length} FAILED: ${bad.join('; ')}` : '\nall r2 browser checks passed');
process.exit(bad.length ? 1 : 0);
