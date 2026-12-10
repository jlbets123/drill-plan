// History, streak and personal bests, headless at 375x667 in EN and ES. Usage: node scripts/repro/r2-history.mjs [url]
import { chromium } from 'playwright';
const U = process.argv[2] || 'http://localhost:4321/drill-plan/';
const SHOT = '/workspace/drill-plan-notes/screenshots/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--mute-audio'] });
const bad = []; const ok = (n, c, d = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${c ? '' : ' — ' + d}`); if (!c) bad.push(n); };
const ago = d => new Date(Date.now() - d * 864e5).toISOString();
const L = (i, t) => ({ stepIndex: i, target: t, streakTop: 0, streakFail: 0, history: [] });
for (const lang of ['en', 'es']) {
  const ES = lang === 'es';
  const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, locale: ES ? 'es-ES' : 'en-US', serviceWorkers: 'block' });
  const p = await ctx.newPage(); p.on('pageerror', e => bad.push(`${lang} PAGEERROR ${e.message}`));
  const nav = i => p.locator('nav button').nth(i).click();
  await p.goto(U);
  await p.evaluate(([l, a7, a2]) => { localStorage.clear(); localStorage.setItem('drillplan.lang', l);
    localStorage.setItem('drillplan.v2', JSON.stringify({ stage: 'app', step: 0, a: { goal: 'fit', level: 'beginner', age: '30-39', place: 'home', days: 3, minutes: 15, focus: ['core'], units: 'metric' }, done: { w1d1: a7, w1d2: a2 } }));
    const push = { stepIndex: 2, target: 8, streakTop: 0, streakFail: 0, history: [{ date: a2, step: 2, reps: [9, 8, 8], rating: 'right' }] };
    localStorage.setItem('drillplan.prog.v1', JSON.stringify({ version: 1, rev: 2, enabled: true, pullupBar: false, advancedHinge: false, placement: { date: a7, skipped: false }, lastSession: a2, ladders: { push, pull: { stepIndex: 0, target: 8, streakTop: 0, streakFail: 0, history: [] }, squat: { stepIndex: 1, target: 8, streakTop: 0, streakFail: 0, history: [] }, hinge: { stepIndex: 0, target: 8, streakTop: 0, streakFail: 0, history: [] }, core: { stepIndex: 0, target: 30, streakTop: 0, streakFail: 0, history: [] } } }));
  }, [lang, ago(7), ago(2)]);
  await p.reload(); await p.waitForTimeout(400);
  const log0 = await p.evaluate(() => JSON.parse(localStorage.getItem('drillplan.log.v1')));
  ok(`${lang}: old data migrated (2 sessions, push PB 9)`, log0.sessions.length === 2 && log0.pbs.push_std?.v === 9, JSON.stringify(log0.pbs));
  // run today's workout: every ladder set logged one above target (new bests)
  await p.locator('main .cta').first().click(); await p.waitForTimeout(200);
  let sawPb = false;
  for (let n = 0; n < 250; n++) {
    if (await p.locator('.player.rate').count()) { await p.locator('.player.rate .opt').nth(1).click(); await p.waitForTimeout(60); continue; }
    if (await p.locator('.summary, .center h1').count() && !(await p.locator('.playerbar').count())) {
      sawPb = await p.locator('.pbnew').count() > 0; await p.screenshot({ path: SHOT + `r2fix-finish-pb-${lang}.png` });
      await p.locator('main .cta').click(); await p.waitForTimeout(200); break;
    }
    if (await p.locator('.replog').count()) { await p.locator('.replog > button').last().click(); await p.waitForTimeout(40); }
    await p.locator('.playerbar .cta').click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(50);
  }
  ok(`${lang}: finish screen shows a new personal best`, sawPb);
  const log1 = await p.evaluate(() => JSON.parse(localStorage.getItem('drillplan.log.v1')));
  ok(`${lang}: session logged with minutes`, log1.sessions.length === 3 && log1.sessions[2].min > 0, JSON.stringify(log1.sessions[2]));
  ok(`${lang}: push PB raised to 9+`, (log1.pbs.push_std?.v ?? 0) >= 9);
  // reset progress keeps lifetime history
  await nav(3); await p.locator('button', { hasText: ES ? 'Reiniciar progreso' : 'Reset progress' }).click(); await p.getByRole('dialog').locator('button.danger, button').last().click(); await p.waitForTimeout(200);
  await nav(2); await p.waitForTimeout(200);
  const txt = await p.locator('main').innerText();
  ok(`${lang}: history shown after reset (3 sessions)`, txt.includes(ES ? 'Historial de entrenamientos' : 'Workout history') && /\n3\n/.test(txt), txt.slice(0, 200));
  ok(`${lang}: week streak shown`, new RegExp(ES ? 'Racha \\(semanas\\)\\s+\\d' : 'Week streak\\s+\\d', 'i').test(txt));
  ok(`${lang}: personal bests listed`, txt.includes(ES ? 'Mejores marcas' : 'Personal bests') && txt.includes(ES ? 'Flexión' : 'Push-Up'));
  await p.locator('#hist-h').scrollIntoViewIfNeeded(); await p.screenshot({ path: SHOT + `r2fix-history-${lang}.png` });
  await ctx.close();
}
await b.close();
console.log(bad.length ? `\n${bad.length} FAILED: ${bad.join('; ')}` : '\nall history checks passed');
process.exit(bad.length ? 1 : 0);
