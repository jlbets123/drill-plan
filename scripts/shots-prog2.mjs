import { chromium } from 'playwright';
const base = process.argv[2] || 'http://localhost:4173/drill-plan/'; const pre = process.argv[3] || 'screenshots/prog2-';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light' })).newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(base); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('drillplan.theme', 'light'); }); await p.reload();
await p.getByText('Skip, use defaults ›', { exact: true }).click();
const L = (i) => ({ stepIndex: i, target: 8, streakTop: 0, streakFail: 0, history: [] });
await p.evaluate((ls) => localStorage.setItem('drillplan.prog.v1', JSON.stringify({ version: 1, enabled: true, pullupBar: true, advancedHinge: false, placement: { date: new Date().toISOString(), skipped: true }, ladders: ls })),
  { push: L(6), bar: L(4), pull: L(0), squat: L(4), hinge: L(0), core: L(3) }); await p.reload();
for (const [nm, f] of [['Pull-Up', '01-pullup-video'], ['Glute Bridge', '02-glute-bridge-video'], ['Bulgarian Split Squat', '03-bulgarian-video'], ['Hollow Body Hold', '04-hollow-drawing'], ['Pseudo-Planche Push-Up', '05-pseudo-planche-drawing']]) {
  await p.getByRole('button', { name: new RegExp(`^${nm}: show demo`) }).first().click(); await p.waitForTimeout(2200);
  const st = await p.evaluate(() => { const v = document.querySelector('.demo video'); return v ? { t: v.currentTime.toFixed(2), paused: v.paused, ready: v.readyState } : { svg: !!document.querySelector('.demo svg') }; });
  console.log(nm, JSON.stringify(st)); await p.screenshot({ path: `${pre}${f}.png` }); await p.getByText('‹ Back').click(); await p.waitForTimeout(300);
}
console.log('errors', JSON.stringify(errs)); await b.close();
