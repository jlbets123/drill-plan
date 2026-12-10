import { useEffect, useId, useState } from 'react';
import { Demo } from './Demo';
import { PTest, placementTests } from './placement';
import { LadderId, stepsOf } from './ladders';
import { Key } from './i18n';
import { useI18n } from './useI18n';
import { Confirm } from './Confirm';
import { GAP_SUGGEST, ProgState, TestResult, activeLadders, applyPlacement, ensureLadders, gapDays, placeFromLevel, placeFromTest, range, skipKeepingSteps } from './progression';


type TestKey = PTest['key'];
type Phase = 'intro' | 'test' | 'rest' | 'summary';
const GROUP_KEY: Record<string, Key> = { Push: 'ladder.push', Core: 'ladder.core', Squat: 'ladder.squat', Hinge: 'ladder.hinge', Pull: 'ladder.pull' };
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
export function Placement({ prog, level, goal, done, cancel, onlyBar = false }: { prog: ProgState; level: string; goal: string; done: (p: ProgState) => void; cancel: () => void; onlyBar?: boolean }) {
  const { t, step, ladderName, upper } = useI18n();
  const pt = (c: PTest, f: 'name' | 'cue' | 'how') => t(`pt.${c.key}.${f}` as Key);
  const [bar, setBar] = useState(onlyBar || prog.pullupBar);
  // Retest with ladders already set: "Skip test" keeps the current steps (it used to reset them to the quiz level).
  const hasLadders = Object.keys(prog.ladders).length > 0;
  const [askSkip, setAskSkip] = useState(false);
  /** Bar-only mode (turning the pull-up bar on later): just the dead hang and pull-ups, and only the bar ladder changes. */
  const testsFor = (b: boolean, pushups: number | undefined) => (onlyBar ? placementTests(true, undefined).filter(x => x.key === 'hangSecs' || x.key === 'pullups') : placementTests(b, pushups));
  const [phase, setPhase] = useState<Phase>('intro');
  const [k, setK] = useState(0);
  const [res, setRes] = useState<Partial<Record<TestKey, number>>>({});
  const [val, setVal] = useState(0);
  // Whether the number on this screen was entered (steppers or timer). An untouched 0 is "not entered", not a result of 0.
  const [entered, setEntered] = useState(false);
  const [askSave, setAskSave] = useState(false);
  const tests = testsFor(bar, res.pushups);
  const cur = tests[Math.min(k, tests.length - 1)];
  const clock = useClock();
  const rest = useClock();

  const finish = (skip: boolean) => {
    const base = { ...prog, pullupBar: bar };
    if (skip && hasLadders) { done(skipKeepingSteps(base, level, goal)); return; }
    const r: TestResult = skip ? {} : Object.fromEntries(Object.entries(res).filter(([, v]) => v != null));
    if (onlyBar) { const b = placeFromTest(r).bar; const keep = prog.ladders.bar?.stepIndex ?? placeFromLevel(level).bar;
      done(ensureLadders(applyPlacement(base, { bar: b ?? keep }, goal, prog.placement?.skipped ?? false), level, goal)); return; }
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
    const after = testsFor(bar, next.pushups);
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
    <div className="row"><button className="link" onClick={cancel}>{t('back')}</button><span className="muted">{t('pt.title')}</span><span /></div>
    <h1>{t('pt.intro.h')}</h1>
    <p className="muted">{onlyBar ? t('pt.barOnly.p') : t('pt.intro.p', { n: testsFor(bar, undefined).length })}</p>
    {!onlyBar && <div className="setrow"><span>{t('pt.bar')}</span><div className="toggle"><button className={!bar ? 'on' : ''} onClick={() => setBar(false)}>{t('pt.no')}</button><button className={bar ? 'on' : ''} onClick={() => setBar(true)}>{t('pt.yes')}</button></div></div>}
    <ol className="list small">{testsFor(bar, undefined).map(c => <li key={c.key}><Demo id={c.demo} name={pt(c, 'name')} thumb /><span className="t"><b>{pt(c, 'name')}</b></span><span className="muted">{t(GROUP_KEY[c.group])}</span></li>)}</ol>
    <p className="muted tiny">{t('pt.skipNote')}</p>
    <button className="cta" onClick={() => { setRes({}); openTest(0); }}>{t('pt.start')}</button>
    <button className="ghost" onClick={() => (hasLadders ? setAskSkip(true) : finish(true))}>{t(onlyBar ? 'pt.skipBar' : hasLadders ? 'pt.skipKeep' : 'pt.skipAll')}</button>
    {askSkip && <Confirm title={t('pt.skipKeep.title')} body={t('pt.skipKeep.body')} okLabel={t('pt.skipKeep.ok')} danger={false} onCancel={() => setAskSkip(false)} onConfirm={() => { setAskSkip(false); finish(true); }} />}
  </main>;

  if (phase === 'rest') { const left = Math.max(0, REST_SECS - Math.floor(rest.secs)); return <main className="card player rest">
    <div className="row"><button className="link" onClick={back}>{t('back')}</button><span className="muted">{t('pt.rest')}</span></div>
    <small className="muted">{t('pt.nextTest', { k: k + 1, n: tests.length })}</small>
    <h1>{t('pl.recover')}</h1>
    <Demo key={tests[k].demo} id={tests[k].demo} name={pt(tests[k], 'name')} />
    <p className="demo-label">{t('pl.upnext', { name: pt(tests[k], 'name') })}</p>
    <div className="ring live" style={{ '--p': String(left / REST_SECS) } as React.CSSProperties}><b>{mmss(left)}</b><small>{t('pt.restLabel')}</small></div>
    <p className="muted">{t('pt.restNote')}</p>
    <button className="cta" onClick={() => { rest.stop(); openTest(k); }}>{left === 0 ? t('pt.startNext') : t('pt.skipRest')}</button>
  </main>; }

  if (phase === 'summary') {
    const idx = { ...placeFromLevel(level), ...placeFromTest(res) };
    return <main className="card">
      <div className="row"><button className="link" onClick={back}>{t('back')}</button><span className="muted">{t('pt.title')}</span><span /></div>
      <h1>{t('pt.sum.h')}</h1>
      <p className="muted">{t('pt.sum.p')}</p>
      <div className="ptests">{(onlyBar ? ['bar' as LadderId] : activeLadders({ ...prog, pullupBar: bar })).map(l => {
        const steps = stepsOf(l, prog.advancedHinge); const i = Math.min(idx[l], steps.length - 1);
        return <div key={l} className="ptestrow"><span><b>{ladderName(l)}</b><small className="muted">{step(steps[i]).name}</small></span><span className="pill strength">{t('lad.stepOf', { i: i + 1, n: steps.length })}</span></div>;
      })}</div>
      <button className="cta" onClick={() => (Object.keys(prog.ladders).length ? setAskSave(true) : finish(false))}>{t('pt.save')}</button>
      {askSave && <Confirm title={t('confirm.title')} body={t('pt.overwrite.body')} okLabel={t('pt.overwrite.ok')} danger={false} onCancel={() => setAskSave(false)} onConfirm={() => finish(false)} />}
      <button className="ghost" onClick={back}>{t('back')}</button>
    </main>;
  }

  // One test per screen, styled like the workout player.
  const unit = cur.unit, unitLbl = t(unit === 'reps' ? 'u.reps' : 'u.seconds');
  const up = cur.timer === 'up' ? Math.floor(clock.secs) : 0;
  const left = cur.timer === 'down60' ? Math.max(0, 60 - Math.floor(clock.secs)) : 0;
  const shown = cur.timer === 'up' && clock.running ? up : val;
  return <main className="card player work">
    <div className="row"><button className="link" onClick={back}>{t('back')}</button><span className="muted">{t('pt.of', { k: k + 1, n: tests.length })}</span></div>
    <div className="progress"><div style={{ width: `${((k + 1) / tests.length) * 100}%` }} /></div>
    <small className="muted">{t('pt.kicker', { group: upper(t(GROUP_KEY[cur.group])) })}</small>
    <h1>{pt(cur, 'name')}</h1>
    <p className="how compact"><b>{pt(cur, 'cue')}.</b> {pt(cur, 'how')}</p>
    <Demo key={cur.demo} id={cur.demo} name={pt(cur, 'name')} />
    {cur.timer && <div className="timerbtns">
      {cur.timer === 'up'
        ? <button className="ghost" onClick={() => { if (clock.running) { const s = Math.floor(clock.secs); clock.stop(); setVal(s); setEntered(true); } else { clock.reset(); clock.start(); } }}>{clock.running ? t('pt.timerStop', { t: mmss(up) }) : clock.secs > 0 ? t('pt.timerRestart') : t('pt.timerStart')}</button>
        : <button className="ghost" onClick={() => { if (clock.running) clock.stop(); else { clock.reset(); clock.start(); } }}>{clock.running ? t('pt.cdRun', { t: mmss(left) }) : left === 0 && clock.secs > 0 ? t('pt.cdRestart') : t('pt.cdStart')}</button>}
    </div>}
    <div className="replog" aria-label={`${pt(cur, 'name')}: ${unitLbl}`}>
      <button className="ghost" aria-label={t(unit === 'reps' ? 'pl.less' : 'pl.lessSec')} onClick={() => { setVal(Math.max(0, val - 1)); setEntered(true); }}>−</button>
      <div className="ring"><b>{shown}</b><small className="unitlbl">{unitLbl}</small>{!(entered || (cur.timer === 'up' && clock.running)) && <small className="unitlbl hint">{t('pt.notEntered')}</small>}</div>
      <button className="ghost" aria-label={t(unit === 'reps' ? 'pl.more' : 'pl.moreSec')} onClick={() => { setVal(val + 1); setEntered(true); }}>+</button>
    </div>
    <div className="actionbar">
      <button className="cta" onClick={() => record(false)}>{k + 1 >= tests.length && !(cur.key === 'pushups' && entered && val === 0) ? t('pt.see') : t('pt.next')}</button>
      <button className="link skiplink" onClick={() => record(true)}>{t('pt.skipThis')}</button>
    </div>
  </main>;
}

/** Per-ladder progress: current step, target and how close the next step is. */
export function LadderList({ prog, goal, onStep, setsOf, pbOf }: { prog: ProgState; goal: string; onStep?: (l: LadderId, dir: 1 | -1) => void; setsOf?: (l: LadderId) => number | undefined; pbOf?: (stepId: string) => number | undefined }) {
  const { t, step, ladderName, date } = useI18n();
  return <div className="ladders">{activeLadders(prog).map(l => {
    const lp = prog.ladders[l]; if (!lp) return null;
    const steps = stepsOf(l, prog.advancedHinge); const st = steps[lp.stepIndex]; const next = steps[lp.stepIndex + 1];
    const [lo, hi] = range(goal, st.unit); const u = st.unit === 'secs' ? 's' : '';
    const pct = Math.round((Math.min(1, (lp.target - lo) / Math.max(1, hi - lo)) * 0.6 + Math.min(2, lp.streakTop) / 2 * 0.4) * 100);
    return <div key={l} className="ladder">
      <div className="row"><b>{ladderName(l)}: {step(st).name}</b><span className="pill strength">{t('lad.stepOf', { i: lp.stepIndex + 1, n: steps.length })}</span></div>
      <div className="progress"><div style={{ width: `${pct}%` }} /></div>
      <small className="muted">{t('lad.target', { s: setsOf?.(l) ?? 3, t: lp.target, u, side: st.perSide ? t('side.per') : '', lo, hi, tempo: lp.tempo ? t('lad.tempo') : '' })}{pbOf?.(st.id) != null && <> · {t('pb.best', { n: pbOf(st.id)!, u })}</>}<br />
        {next ? <>{t('lad.nextL')} <b>{step(next).name}</b> {t('lad.nextR', { hi, u, n: lp.streakTop })}</> : t('lad.top')}</small>
      <div className="steps">{steps.map((s, i) => <span key={s.id} className={'dot' + (i < lp.stepIndex ? ' done' : i === lp.stepIndex ? ' cur' : '')} title={step(s).name} />)}</div>
      {onStep && <div className="stepbtns">
        <button className="ghost" disabled={lp.stepIndex <= 0} aria-label={t('lad.downAria', { name: ladderName(l) })} onClick={() => onStep(l, -1)}>{t('lad.down')}</button>
        <button className="ghost" disabled={!next} aria-label={t('lad.upAria', { name: ladderName(l) })} onClick={() => onStep(l, 1)}>{t('lad.up')}</button></div>}
      {onStep && <details className="hist"><summary>{t('lad.hist')}</summary>{lp.history.length ? <ul>{lp.history.slice(-6).reverse().map((h, k) => {
        const hs = steps[Math.min(h.step, steps.length - 1)];
        return <li key={k}><span className="muted">{date(Date.parse(h.date), { month: 'short', day: 'numeric' })}</span> {step(hs).name}{h.reps.length ? <> · {h.reps.join(' / ')}{hs.unit === 'secs' ? ' s' : ''}</> : null}{h.event ? <> · <i>{t(`ev.${h.event}` as Key)}</i></> : null}</li>;
      })}</ul> : <p className="muted">{t('lad.histNone')}</p>}</details>}
    </div>;
  })}</div>;
}

/**
 * Short "How it works" for progressive training, for people who aren't trainers.
 * Collapsible: a real button with aria-expanded. Open by default until the placement test has been done.
 */
export function HowItWorks({ placementDone }: { placementDone: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(!placementDone);
  const id = useId();
  return <div className="howto">
    <button type="button" className="howto-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}>
      <span>{t('ps.how')}</span>
      <svg className="howto-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    <ul id={id} className="howto-body" hidden={!open}>
      {(['ps.how1', 'ps.how2', 'ps.how3', 'ps.how4', 'ps.how5'] as Key[]).map(k => <li key={k}>{t(k)}</li>)}
    </ul>
  </div>;
}

/** Settings block for progression mode. */
export function ProgSettings({ prog, set, retest, barTest, level, goal }: { prog: ProgState; set: (p: ProgState) => void; retest: () => void; barTest: () => void; level: string; goal: string }) {
  const { t, tn } = useI18n();
  const [askReset, setAskReset] = useState(false);
  // Turning the bar on with no tested bar step: offer the two bar tests instead of guessing from the quiz level.
  const [offerBar, setOfferBar] = useState(false);
  const sw = (on: boolean, label: string, flip: () => void, note?: string) => <div className="setrow"><span>{label}{note && <small className="muted">{note}</small>}</span>
    <button role="switch" aria-checked={on} aria-label={label} className={'switch' + (on ? ' on' : '')} onClick={flip}><i /></button></div>;
  const fix = (p: ProgState) => { const ladders = { ...p.ladders }; const h = ladders.hinge; const n = stepsOf('hinge', p.advancedHinge).length;
    if (h && h.stepIndex >= n) ladders.hinge = { ...h, stepIndex: n - 1, streakTop: 0, streakFail: 0 }; return ensureLadders({ ...p, ladders }, level, goal); };
  const g = gapDays(prog);
  return <>
    <h2>{t('ps.h')}</h2>
    <HowItWorks placementDone={!!prog.placement} />
    {sw(prog.enabled, t('ps.h'), () => { if (!prog.enabled && !prog.placement) retest(); else set({ ...prog, enabled: !prog.enabled }); },
      t('ps.swNote'))}
    {prog.enabled && <>
      {sw(prog.pullupBar, t('ps.bar'), () => { const on = !prog.pullupBar; set(fix({ ...prog, pullupBar: on })); setOfferBar(on && !prog.ladders.bar?.history.length); }, t('ps.barNote'))}
      {offerBar && prog.pullupBar && <div className="note"><span>{t('ps.barOffer')}</span><div className="row2"><button className="ghost" onClick={() => { setOfferBar(false); barTest(); }}>{t('ps.barTest')}</button><button className="ghost" onClick={() => setOfferBar(false)}>{t('ps.barKeep')}</button></div></div>}
      {sw(prog.advancedHinge, t('ps.adv'), () => set(fix({ ...prog, advancedHinge: !prog.advancedHinge })),
        t('ps.advNote'))}
      {g != null && g >= GAP_SUGGEST && <p className="note">{tn('ps.gap', g)}</p>}
      <button className="ghost" onClick={retest}>{t('ps.retest')}</button>
      <button className="ghost" onClick={() => setAskReset(true)}>{t('ps.resetLad')}</button>
      {askReset && <Confirm title={t('confirm.title')} body={t('reset.ladder.body')} onCancel={() => setAskReset(false)} onConfirm={() => { set({ ...prog, placement: undefined, ladders: {}, enabled: false }); setAskReset(false); }} />}
    </>}
  </>;
}

