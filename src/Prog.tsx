import { useEffect, useState } from 'react';
import { Demo } from './Demo';
import { PTest, placementTests } from './placement';
import { LADDERS, stepsOf } from './ladders';
import { ProgState, TestResult, activeLadders, applyPlacement, ensureLadders, gapDays, placeFromLevel, placeFromTest, range } from './progression';


type TestKey = PTest['key'];
type Phase = 'intro' | 'test' | 'rest' | 'summary';
const REST_SECS = 120;

/** Seconds shown by a timer, based on the wall clock so backgrounding the tab doesn't drift. */
function useClock() {
  const [st, setSt] = useState<{ from: number; base: number; running: boolean }>({ from: 0, base: 0, running: false });
  const [, bump] = useState(0);
  useEffect(() => { if (!st.running) return; const h = setInterval(() => bump(x => x + 1), 250); return () => clearInterval(h); }, [st.running]);
  const secs = st.base + (st.running ? (Date.now() - st.from) / 1000 : 0);
  return {
    secs, running: st.running,
    start: () => setSt(x => ({ from: Date.now(), base: x.running ? x.base + (Date.now() - x.from) / 1000 : x.base, running: true })),
    stop: () => setSt(x => ({ from: 0, base: x.running ? x.base + (Date.now() - x.from) / 1000 : x.base, running: false })),
    reset: () => setSt({ from: 0, base: 0, running: false }),
  };
}
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Guided placement test: intro, one test per screen (with demo, timer and rep logger), optional rest, summary.
 * Each result is optional; a skipped test falls back on the quiz level. Placement logic and storage are unchanged.
 */
export function Placement({ prog, level, goal, done, cancel }: { prog: ProgState; level: string; goal: string; done: (p: ProgState) => void; cancel: () => void }) {
  const [bar, setBar] = useState(prog.pullupBar);
  const [phase, setPhase] = useState<Phase>('intro');
  const [k, setK] = useState(0);
  const [res, setRes] = useState<Partial<Record<TestKey, number>>>({});
  const [val, setVal] = useState(0);
  // Whether the number on this screen was entered (steppers or timer). An untouched 0 is "not entered", not a result of 0.
  const [entered, setEntered] = useState(false);
  const tests = placementTests(bar, res.pushups);
  const cur = tests[Math.min(k, tests.length - 1)];
  const clock = useClock();
  const rest = useClock();

  const finish = (skip: boolean) => {
    const base = { ...prog, pullupBar: bar };
    const r: TestResult = skip ? {} : Object.fromEntries(Object.entries(res).filter(([, v]) => v != null));
    const idx = { ...placeFromLevel(level), ...placeFromTest(r) };
    done(ensureLadders(applyPlacement(base, idx, goal, skip), level, goal));
  };
  const openTest = (n: number) => { const v = res[tests[n]?.key]; setK(n); setVal(v ?? 0); setEntered(v != null); clock.reset(); setPhase('test'); };
  const record = (skip: boolean) => {
    let v = val;
    const timed = !skip && cur.timer === 'up' && clock.running;
    if (timed) { v = Math.floor(clock.secs); clock.stop(); }
    const next = { ...res };
    if (skip || (!entered && !timed)) delete next[cur.key]; else next[cur.key] = v;
    setRes(next);
    const after = placementTests(bar, next.pushups);
    if (k + 1 >= after.length) { setPhase('summary'); return; }
    rest.reset(); rest.start(); setK(k + 1); setPhase('rest');
  };
  // Stop the 60 s squat countdown and the rest countdown when they run out.
  useEffect(() => { if (phase === 'test' && cur.timer === 'down60' && clock.running && clock.secs >= 60) clock.stop(); }, [phase, cur, clock]);
  useEffect(() => { if (phase === 'rest' && rest.running && rest.secs >= REST_SECS) rest.stop(); }, [phase, rest]);
  // Keep a number entered on this test screen when leaving with Back (otherwise it was lost on return).
  const keepEntered = () => { if (phase !== 'test' || !entered) return; let v = val; if (cur.timer === 'up' && clock.running) { v = Math.floor(clock.secs); clock.stop(); } setRes(r => ({ ...r, [cur.key]: v })); };
  const back = () => {
    keepEntered();
    if (phase === 'intro') { cancel(); return; }
    if (phase === 'rest') { rest.stop(); openTest(k - 1); return; }
    if (phase === 'summary') { openTest(tests.length - 1); return; }
    if (k === 0) { setPhase('intro'); return; }
    openTest(k - 1);
  };

  if (phase === 'intro') return <main className="card">
    <div className="row"><button className="link" onClick={cancel}>‹ Back</button><span className="muted">Placement test</span><span /></div>
    <h1>Find your starting step</h1>
    <p className="muted">About 10 minutes. You'll do {placementTests(bar, undefined).length} short tests, one per screen, each with a demo. Rest 2–3 minutes between tests and stop each one when your form breaks.</p>
    <div className="setrow"><span>Do you have a pull-up bar?</span><div className="toggle"><button className={!bar ? 'on' : ''} onClick={() => setBar(false)}>No</button><button className={bar ? 'on' : ''} onClick={() => setBar(true)}>Yes</button></div></div>
    <ol className="list small">{placementTests(bar, undefined).map(t => <li key={t.key}><Demo id={t.demo} name={t.name} thumb /><span className="t"><b>{t.name}</b></span><span className="muted">{t.group}</span></li>)}</ol>
    <p className="muted tiny">Any test you skip uses your quiz level for that ladder.</p>
    <button className="cta" onClick={() => { setRes({}); openTest(0); }}>Start the test</button>
    <button className="ghost" onClick={() => finish(true)}>Skip test, use my quiz level</button>
  </main>;

  if (phase === 'rest') { const left = Math.max(0, REST_SECS - Math.floor(rest.secs)); return <main className="card player rest">
    <div className="row"><button className="link" onClick={back}>‹ Back</button><span className="muted">Rest</span></div>
    <small className="muted">NEXT: TEST {k + 1} OF {tests.length}</small>
    <h1>Recover</h1>
    <Demo key={tests[k].demo} id={tests[k].demo} name={tests[k].name} />
    <p className="demo-label">Up next: {tests[k].name}</p>
    <div className="ring"><b>{mmss(left)}</b><small>rest</small></div>
    <p className="muted">Rest 2–3 minutes between tests. Skip the rest when you feel ready.</p>
    <button className="cta" onClick={() => { rest.stop(); openTest(k); }}>{left === 0 ? 'Start next test ›' : 'Skip rest ›'}</button>
  </main>; }

  if (phase === 'summary') {
    const idx = { ...placeFromLevel(level), ...placeFromTest(res) };
    return <main className="card">
      <div className="row"><button className="link" onClick={back}>‹ Back</button><span className="muted">Placement test</span><span /></div>
      <h1>Your starting steps</h1>
      <p className="muted">Based on your results. Skipped tests use your quiz level.</p>
      <div className="ptests">{activeLadders({ ...prog, pullupBar: bar }).map(l => {
        const steps = stepsOf(l, prog.advancedHinge); const i = Math.min(idx[l], steps.length - 1);
        return <div key={l} className="ptestrow"><span><b>{LADDERS[l].name}</b><small className="muted">{steps[i].name}</small></span><span className="pill strength">step {i + 1}/{steps.length}</span></div>;
      })}</div>
      <button className="cta" onClick={() => finish(false)}>Save my starting steps</button>
      <button className="ghost" onClick={back}>‹ Back</button>
    </main>;
  }

  // One test per screen, styled like the workout player.
  const unit = cur.unit;
  const up = cur.timer === 'up' ? Math.floor(clock.secs) : 0;
  const left = cur.timer === 'down60' ? Math.max(0, 60 - Math.floor(clock.secs)) : 0;
  const shown = cur.timer === 'up' && clock.running ? up : val;
  return <main className="card player work">
    <div className="row"><button className="link" onClick={back}>‹ Back</button><span className="muted">Test {k + 1} of {tests.length}</span></div>
    <div className="progress"><div style={{ width: `${((k + 1) / tests.length) * 100}%` }} /></div>
    <small className="muted">PLACEMENT TEST · {cur.group.toUpperCase()}</small>
    <h1>{cur.name}</h1>
    <p className="how compact"><b>{cur.cue}.</b> {cur.how}</p>
    <Demo key={cur.demo} id={cur.demo} name={cur.name} />
    {cur.timer && <div className="timerbtns">
      {cur.timer === 'up'
        ? <button className="ghost" onClick={() => { if (clock.running) { const s = Math.floor(clock.secs); clock.stop(); setVal(s); setEntered(true); } else { clock.reset(); clock.start(); } }}>{clock.running ? `Stop timer (${mmss(up)})` : clock.secs > 0 ? 'Restart timer' : 'Start timer'}</button>
        : <button className="ghost" onClick={() => { if (clock.running) clock.stop(); else { clock.reset(); clock.start(); } }}>{clock.running ? `Countdown ${mmss(left)}` : left === 0 && clock.secs > 0 ? 'Restart 60 s timer' : 'Start 60 s timer'}</button>}
    </div>}
    <div className="replog" aria-label={`${cur.name}: ${unit}`}>
      <button className="ghost" aria-label={unit === 'reps' ? 'One less rep' : 'One less second'} onClick={() => { setVal(Math.max(0, val - 1)); setEntered(true); }}>−</button>
      <div className="ring"><b>{shown}</b><small className="unitlbl">{entered || (cur.timer === 'up' && clock.running) ? unit : `${unit} · not entered`}</small></div>
      <button className="ghost" aria-label={unit === 'reps' ? 'One more rep' : 'One more second'} onClick={() => { setVal(val + 1); setEntered(true); }}>+</button>
    </div>
    <div className="actionbar">
      <button className="cta" onClick={() => record(false)}>{k + 1 >= tests.length && !(cur.key === 'pushups' && entered && val === 0) ? 'See my starting steps' : 'Next test ›'}</button>
      <button className="link skiplink" onClick={() => record(true)}>Skip this test</button>
    </div>
  </main>;
}

/** Per-ladder progress: current step, target and how close the next step is. */
export function LadderList({ prog, goal }: { prog: ProgState; goal: string }) {
  return <div className="ladders">{activeLadders(prog).map(l => {
    const lp = prog.ladders[l]; if (!lp) return null;
    const steps = stepsOf(l, prog.advancedHinge); const st = steps[lp.stepIndex]; const next = steps[lp.stepIndex + 1];
    const [lo, hi] = range(goal, st.unit); const u = st.unit === 'secs' ? 's' : '';
    const pct = Math.round((Math.min(1, (lp.target - lo) / Math.max(1, hi - lo)) * 0.6 + Math.min(2, lp.streakTop) / 2 * 0.4) * 100);
    return <div key={l} className="ladder">
      <div className="row"><b>{LADDERS[l].name}: {st.name}</b><span className="pill strength">step {lp.stepIndex + 1}/{steps.length}</span></div>
      <div className="progress"><div style={{ width: `${pct}%` }} /></div>
      <small className="muted">Target 3 × {lp.target}{u}{st.perSide ? ' per side' : ''} (range {lo}–{hi}{u}){lp.tempo ? ' · slow-tempo bridge' : ''}<br />
        {next ? <>Next: <b>{next.name}</b> after 2 sessions in a row at {hi}{u} on every set ({lp.streakTop}/2)</> : 'Top of this ladder: keep adding sets or slow the tempo.'}</small>
      <div className="steps">{steps.map((s, i) => <span key={s.id} className={'dot' + (i < lp.stepIndex ? ' done' : i === lp.stepIndex ? ' cur' : '')} title={s.name} />)}</div>
    </div>;
  })}</div>;
}

/** Settings block for progression mode. */
export function ProgSettings({ prog, set, retest, level, goal }: { prog: ProgState; set: (p: ProgState) => void; retest: () => void; level: string; goal: string }) {
  const sw = (on: boolean, label: string, flip: () => void, note?: string) => <div className="setrow"><span>{label}{note && <small className="muted">{note}</small>}</span>
    <button role="switch" aria-checked={on} aria-label={label} className={'switch' + (on ? ' on' : '')} onClick={flip}><i /></button></div>;
  const fix = (p: ProgState) => { const ladders = { ...p.ladders }; const h = ladders.hinge; const n = stepsOf('hinge', p.advancedHinge).length;
    if (h && h.stepIndex >= n) ladders.hinge = { ...h, stepIndex: n - 1, streakTop: 0, streakFail: 0 }; return ensureLadders({ ...p, ladders }, level, goal); };
  const g = gapDays(prog);
  return <>
    <h2>Progression mode</h2>
    {sw(prog.enabled, 'Progression mode', () => { if (!prog.enabled && !prog.placement) retest(); else set({ ...prog, enabled: !prog.enabled }); },
      'Strength drills climb a ladder of harder steps as you hit your reps. Warm-up, conditioning and cool-down stay Army PT.')}
    {prog.enabled && <>
      {sw(prog.pullupBar, 'I have a pull-up bar', () => set(fix({ ...prog, pullupBar: !prog.pullupBar })), 'Off: rows with no bar (floor, towel and table rows).')}
      {sw(prog.advancedHinge, 'Advanced hamstring steps', () => set(fix({ ...prog, advancedHinge: !prog.advancedHinge })),
        'Adds sliding leg curls and Nordic curl negatives. These load the hamstrings hard: start with 1–2 slow reps, anchor the ankles securely, use a pad under the knees, and skip them if you have a recent hamstring or knee injury.')}
      {g != null && g > 14 && <p className="note">It has been {g} days since your last ladder session. Consider retaking the test or dropping a step.</p>}
      <button className="ghost" onClick={retest}>Retake placement test</button>
      <button className="ghost" onClick={() => set({ ...prog, placement: undefined, ladders: {}, enabled: false })}>Reset ladder progress</button>
    </>}
  </>;
}

