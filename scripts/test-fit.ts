import { acceptTap, parseTotal, fmtSecs, TAP_DEBOUNCE_MS } from '../src/fitcount';
import { toggleUnits, type UnitMemo } from '../src/measures';
import { defAnswers } from '../src/state';
import { creditOrg } from '../src/content';
import { EN as en, ES as es } from '../src/i18n';
import { LADDERS, STEP_BY_ID } from '../src/ladders';
import { PHOTO_DEMOS, SVG_DEMOS, VIDEO_DEMOS } from '../src/demos';
import { LIB } from '../src/data';
import { stepTextFor } from '../src/localize';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) fails++; console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${c ? '' : ' — ' + d}`); };

// Tap debounce: a second touch inside 300 ms is the same rep.
ok('first tap counts', acceptTap(-1, 1000));
ok('tap 100 ms later ignored', !acceptTap(1000, 1100));
ok('tap 299 ms later ignored', !acceptTap(1000, 1000 + TAP_DEBOUNCE_MS - 1));
ok('tap 300 ms later counts', acceptTap(1000, 1000 + TAP_DEBOUNCE_MS));
{ let last = -1, n = 0; for (const t of [0, 50, 120, 400, 450, 800, 1099, 1100]) if (acceptTap(last, t)) { last = t; n++; }
  ok('burst of 8 touches counts 4 reps', n === 4, String(n)); }

// Editable total: digits only, 0-9999, empty -> null.
ok('parseTotal 42', parseTotal('42') === 42);
ok('parseTotal strips junk', parseTotal('4a2-') === 42);
ok('parseTotal empty -> null', parseTotal('') === null && parseTotal('abc') === null);
ok('parseTotal caps at 4 digits', parseTotal('123456') === 1234);
ok('parseTotal 007 -> 7', parseTotal('007') === 7);

// Plank times read the same everywhere.
ok('fmtSecs 3 -> "3 s"', fmtSecs(3) === '3 s');
ok('fmtSecs 65 -> "1:05"', fmtSecs(65) === '1:05');

// Unit toggle round trip is exact (QA L1).
{ const a0 = { ...defAnswers, units: 'imperial' as const, height: 70, weight: 165, target: 155 };
  const r1 = toggleUnits(a0, 'metric', null); const r2 = toggleUnits(r1.a, 'imperial', r1.memo);
  ok('165 lb -> kg -> 165 lb exactly', r2.a.weight === 165 && r2.a.height === 70 && r2.a.target === 155, JSON.stringify(r2.a));
  const r3 = toggleUnits({ ...r1.a, weight: 80 }, 'imperial', r1.memo as UnitMemo);
  ok('editing in between recomputes', r3.a.weight !== 165 && (r3.a.weight ?? 0) > 170); }

// ES credits and string parity for the new keys.
ok('ES org translated', creditOrg('U.S. Army', 'es') === 'Ejército de EE. UU.' && creditOrg('U.S. Army', 'en') === 'U.S. Army');
for (const k of ['ft.tapIntro', 'ft.tapIntroSit', 'ft.startTap', 'ft.tapAria', 'ft.tapHint', 'ft.holdStop', 'ft.holdStopAria', 'ft.totalHelp', 'ft.totalManual', 'ft.totalAria', 'ft.quit.ok', 'off.status', 'off.all', 'demo.src', 'nav.aria', 'prog.aria', 'cal.done', 'cal.next', 'cal.todo'])
  ok(`string ${k} in EN and ES`, !!(en as Record<string, string>)[k] && !!(es as Record<string, string>)[k]);
ok('ES says "los tests"', !/\blos test\b/.test(JSON.stringify(es)));
ok('offline strings take {ex} and {st}', /\{ex\}/.test((en as Record<string, string>)['off.status']) && /\{st\}/.test((es as Record<string, string>)['off.all']));
// Library lists every progression step, each with a demo (clip, photos or drawing) and text in both languages.
{ const all = Object.values(LADDERS).flatMap(l => l.steps);
  ok('library lists all steps once', all.length === Object.keys(STEP_BY_ID).length && all.length >= 40, String(all.length));
  const bad = all.filter(s => { const id = s.demo; return !(VIDEO_DEMOS[id] || id in PHOTO_DEMOS || SVG_DEMOS[id]); }).map(s => s.id);
  ok('every step has a clip, photos or a drawing', bad.length === 0, bad.join(','));
  const noEs = all.filter(s => stepTextFor('es', s).how === s.how).map(s => s.id);
  ok('every step has Castilian ES text', noEs.length === 0, noEs.join(','));
  const clips = Object.keys(VIDEO_DEMOS); const exN = clips.filter(id => LIB.some(e => e.id === id)).length;
  ok('clip counts split into exercises + steps', exN + (clips.length - exN) === clips.length && clips.length - exN > 0, `${exN}+${clips.length - exN}`); }
if (fails) { console.log(`${fails} failed`); process.exit(1); }
