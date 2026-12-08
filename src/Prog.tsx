import { useState } from 'react';
import { LADDERS, stepsOf } from './ladders';
import { ProgState, TestResult, activeLadders, applyPlacement, ensureLadders, gapDays, placeFromLevel, placeFromTest, range } from './progression';


const num = (v: string) => (v === '' ? undefined : Math.max(0, Math.round(Number(v)) || 0));

/** Placement test: each field is optional; anything left blank falls back on the quiz level. */
export function Placement({ prog, level, goal, done, cancel }: { prog: ProgState; level: string; goal: string; done: (p: ProgState) => void; cancel: () => void }) {
  const [bar, setBar] = useState(prog.pullupBar);
  const [t, setT] = useState<Record<string, string>>({});
  const f = (k: keyof TestResult, label: string, hint: string) => <label key={k} className="ptest">{label}<small className="muted">{hint}</small>
    <input type="number" inputMode="numeric" min={0} value={t[k] ?? ''} onChange={e => setT({ ...t, [k]: e.target.value })} /></label>;
  const finish = (skip: boolean) => {
    const base = { ...prog, pullupBar: bar };
    const r: TestResult = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, num(v)]).filter(([, v]) => v != null));
    const idx = { ...placeFromLevel(level), ...(skip ? {} : placeFromTest(r)) };
    done(ensureLadders(applyPlacement(base, idx, goal, skip), level, goal));
  };
  return <main className="card">
    <div className="row"><button className="link" onClick={cancel}>‹ Back</button><span className="muted">Placement test</span><span /></div>
    <h1>Find your starting step</h1>
    <p className="muted">About 10 minutes. Rest 2–3 minutes between tests and stop each one when your form breaks. Leave any box empty to use your quiz level for that ladder.</p>
    <div className="setrow"><span>Do you have a pull-up bar?</span><div className="toggle"><button className={!bar ? 'on' : ''} onClick={() => setBar(false)}>No</button><button className={bar ? 'on' : ''} onClick={() => setBar(true)}>Yes</button></div></div>
    <h2>Push</h2>{f('pushups', 'Max push-ups', 'Strict, chest to a fist from the floor')}{t.pushups === '0' && f('inclineMax', 'Max incline push-ups', 'Hands on a counter or table')}
    <h2>Core</h2>{f('plankSecs', 'Forearm plank (seconds)', 'Until the hips sag')}
    <h2>Squat</h2>{f('squats60', 'Squats in 60 seconds', 'Thighs to parallel')}
    <h2>Hinge</h2>{f('bridgeSecs', 'Glute bridge hold (seconds)', 'Hips level, up to 60 s')}{f('slBridge', 'Single-leg bridges (weaker side)', 'Hips level')}
    <h2>Pull</h2>{bar ? <>{f('hangSecs', 'Dead hang (seconds)', 'Straight arms')}{f('pullups', 'Max pull-ups', 'Chin over the bar, no kipping')}</> : f('proneRows', 'Prone rows in a row', 'Slow, squeeze the shoulder blades')}
    <button className="cta" onClick={() => finish(false)}>Save my starting steps</button>
    <button className="ghost" onClick={() => finish(true)}>Skip test, use my quiz level</button>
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

