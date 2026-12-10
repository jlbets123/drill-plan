import { chromium } from 'playwright';
const U = process.argv[2] || 'http://localhost:4311/drill-plan/';
const SHOT = '/workspace/drill-plan-notes/screenshots/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--mute-audio'] });
const bad = []; const ok = (n, c, d = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${c ? '' : ' — ' + d}`); if (!c) bad.push(n); };
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
const p = await ctx.newPage(); p.on('pageerror', e => bad.push('PAGEERROR ' + e.message));
await p.goto(U);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('drillplan.lang', 'en');
  localStorage.setItem('drillplan.v2', JSON.stringify({ stage: 'app', step: 0, a: { goal: 'fit', level: 'intermediate', age: '30-39', place: 'home', days: 3, minutes: 45, focus: ['core'], units: 'imperial' }, done: {} }));
  localStorage.setItem('drillplan.prog.v1', JSON.stringify({ version: 1, enabled: true, pullupBar: false, advancedHinge: false, ladders: { push: { stepIndex: 2, target: 10, streakTop: 0, streakFail: 0, history: [] }, pull: { stepIndex: 0, target: 8, streakTop: 0, streakFail: 0, history: [] }, squat: { stepIndex: 1, target: 10, streakTop: 0, streakFail: 0, history: [] }, hinge: { stepIndex: 0, target: 10, streakTop: 0, streakFail: 0, history: [] }, core: { stepIndex: 0, target: 30, streakTop: 0, streakFail: 0, history: [] } } })); });
await p.reload(); await p.waitForTimeout(400);
await p.getByRole('button', { name: /start workout/i }).click();
// skip through prep: use Skip until a ladder rep screen
for (let n = 0; n < 40 && !(await p.locator('.replog').count()); n++) { await p.locator('.playerbar .cta').click({ force: true }).catch(() => {}); await p.waitForTimeout(60); }
const ringText = () => p.locator('.replog .ring b').first().innerText();
ok('rep logger starts not logged', (await ringText()) === '–');
ok('Log set disabled until entered', await p.locator('.playerbar .cta').isDisabled());
await p.screenshot({ path: SHOT + 'v3-replog-empty.png' });
await p.getByRole('button', { name: /log the target/i }).click(); const t = await ringText();
await p.locator('.playerbar .cta').click(); await p.waitForTimeout(100);
await p.locator('.playerbar .cta').click(); await p.waitForTimeout(100); // skip rest
// set 2: log 7 via +/-
await p.getByLabel('One more rep').click(); await p.locator('.playerbar .cta').click(); await p.waitForTimeout(100);
await p.screenshot({ path: SHOT + 'v3-rest.png' });
// Prev shows the logged value
await p.getByRole('button', { name: /prev/i }).click(); await p.waitForTimeout(100);
// may land on rest; go prev again until a work screen
for (let n = 0; n < 3 && !(await p.locator('.replog').count()); n++) { await p.getByRole('button', { name: /prev/i }).click(); await p.waitForTimeout(80); }
ok('Prev restores the logged value', Number(await ringText()) === Number(t) + 1, await ringText() + ' vs ' + t);
// open how-to pauses timer: go to a rest screen
await p.getByRole('button', { name: /pause/i }).count();
// reload mid-workout -> resume
await p.reload(); await p.waitForTimeout(400);
ok('resume card after reload', await p.getByText('Workout in progress').count() > 0);
await p.screenshot({ path: SHOT + 'v3-resume.png' });
await p.getByRole('button', { name: /resume workout/i }).click(); await p.waitForTimeout(200);
ok('resumed into player', await p.locator('.player').count() > 0);
// quit confirm
await p.getByRole('button', { name: /quit/i }).first().click(); await p.waitForTimeout(150);
ok('quit asks to confirm', await p.getByRole('dialog').count() > 0);
await p.screenshot({ path: SHOT + 'v3-quit-confirm.png' });
await p.getByRole('button', { name: /^cancel$/i }).click(); await p.waitForTimeout(100);
ok('cancel stays in workout', await p.locator('.player').count() > 0);
// how-to pauses timer
await p.getByRole('button', { name: /pause|resume/i }).first().click().catch(() => {});
// corrupt prog data
await p.evaluate(() => { localStorage.setItem('drillplan.prog.v1', '{"version":1,"ladders":null}'); }); await p.reload(); await p.waitForTimeout(400);
ok('corrupt data does not blank the app', await p.locator('#root *').count() > 5);
// export/import
await p.evaluate(() => localStorage.removeItem('drillplan.session.v1'));
await p.reload(); await p.waitForTimeout(300);
await p.locator('nav button').last().click();
const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /export backup/i }).click()]);
const path = '/tmp/v3-backup.json'; await dl.saveAs(path);
ok('export file name', /^drill-plan-backup-\d{4}-\d{2}-\d{2}\.json$/.test(dl.suggestedFilename()));
await p.evaluate(() => { localStorage.setItem('drillplan.theme', 'dark'); });
await p.setInputFiles('input[type=file]', path); await p.waitForTimeout(200);
ok('import asks to confirm', await p.getByRole('dialog').count() > 0);
await p.screenshot({ path: SHOT + 'v3-import-confirm.png' });
await p.getByRole('button', { name: /^replace$/i }).click(); await p.waitForTimeout(500);
const fs = await import('node:fs'); fs.writeFileSync('/tmp/v3-bad.json', '{"app":"drill-plan","format":1,"exportedAt":"2026-01-01T00:00:00Z","data":{"evil.key":1}}');
await p.locator('nav button').last().click();
await p.setInputFiles('input[type=file]', '/tmp/v3-bad.json'); await p.waitForTimeout(200);
ok('bad import rejected with message', await p.getByRole('status').filter({ hasText: /unexpected data/i }).count() > 0 && await p.getByRole('dialog').count() === 0);
console.log(bad.length ? 'FAILED: ' + bad.join('; ') : 'all flows ok'); await b.close(); process.exit(bad.length ? 1 : 0);
