import { useEffect, useRef, useState } from 'react';
import { Demo } from './Demo';
import { Confirm } from './Confirm';
import { Key } from './i18n';
import { useI18n } from './useI18n';
import { radioKeys, radioTab } from './radio';
import { acceptTap, fmtSecs, parseTotal } from './fitcount';
import { mmss } from './fitcount';
import { Prefs, cue, unlockAudio } from './cues';
import { useWakeLock } from './wakelock';
import { Clock, clockStart, clockStop, clockZero, secsLeft, secsUp } from './player';
import { EVENTS, EventId, Log, TestMode, TestRec, eventsFor, recordsOf } from './log';

type Ev = (typeof EVENTS)[number];

/**
 * Fitness test: bodyweight events only (2-minute push-ups, 2-minute sit-ups, max forearm plank, optional max pull-ups).
 * Practice tests are for trying it out; record tests count as your official scores. No scoring tables, just your own trend.
 */
export function FitTest({ log, bar, prefs, save, close }: { log: Log; bar: boolean; prefs: Prefs; save: (t: TestRec) => void; close: () => void }) {
  const { t, upper } = useI18n();
  const [mode, setMode] = useState<TestMode | null>(null);
  const [withBar, setWithBar] = useState(bar);
  const [k, setK] = useState(-1); // -1 intro, events.length = summary
  const [res, setRes] = useState<Partial<Record<EventId, number>>>({});
  const [quit, setQuit] = useState(false);
  const evs = eventsFor(withBar);
  useWakeLock(k >= 0);
  const name = (e: Ev) => t(`ft.${e.id}.name` as Key);

  if (k < 0) return <main className="card">
    <div className="row"><button className="link" onClick={close}>{t('back')}</button><span className="muted">{t('ft.title')}</span><span /></div>
    <h1>{t('ft.intro.h')}</h1>
    <p className="muted">{t('ft.intro.p')}</p>
    <div className="opts" role="radiogroup" aria-label={t('ft.mode')} onKeyDown={radioKeys}>{(['practice', 'record'] as TestMode[]).map((m, i) =>
      <button key={m} role="radio" tabIndex={radioTab(mode === m, i, mode !== null)} aria-checked={mode === m} className={'opt' + (mode === m ? ' on' : '')} onClick={() => setMode(m)}><b>{t(`ft.mode.${m}` as Key)}</b><span className="muted">{t(`ft.mode.${m}.sub` as Key)}</span></button>)}</div>
    <div className="setrow"><span>{t('pt.bar')}</span><div className="toggle"><button className={!withBar ? 'on' : ''} onClick={() => setWithBar(false)}>{t('pt.no')}</button><button className={withBar ? 'on' : ''} onClick={() => setWithBar(true)}>{t('pt.yes')}</button></div></div>
    <ol className="list small">{evs.map(e => { const r = recordsOf(log, e.id);
      return <li key={e.id}><Demo id={e.demo} name={name(e)} thumb /><span className="t"><b>{name(e)}</b>{r.best != null && <small className="muted">{t('ft.bestSoFar', { n: e.unit === 'secs' ? fmtSecs(r.best) : r.best, u: '' })}</small>}</span></li>; })}</ol>
    <p className="tiny muted">{t('ft.safety')}</p>
    <button className="cta" disabled={!mode} onClick={() => { unlockAudio(); setRes({}); setK(0); }}>{t('ft.start')}</button>
  </main>;

  if (k >= evs.length) {
    const rows = evs.filter(e => res[e.id] != null);
    return <main className="card">
      <div className="row"><button className="link" onClick={() => setK(evs.length - 1)}>{t('back')}</button><span className="muted">{t(`ft.mode.${mode}` as Key)}</span><span /></div>
      <h1>{t('ft.sum.h')}</h1>
      {rows.length ? <div className="ptests">{rows.map(e => { const v = res[e.id]!; const r = recordsOf(log, e.id); const d = r.last != null ? v - r.last : null; const u = e.unit === 'secs' ? ' s' : '';
        return <div key={e.id} className="ptestrow"><span><b>{name(e)}</b><small className="muted">{r.last != null ? t('ft.vsLast', { d: (d! > 0 ? '+' : '') + d + u }) : t('ft.first')}{r.best != null && v > r.best ? ` · 🏅 ${t('ft.newBest')}` : ''}</small></span><span className="pill strength">{e.unit === 'secs' ? fmtSecs(v) : v}</span></div>; })}</div>
        : <p className="muted">{t('ft.sum.none')}</p>}
      <p className="tiny muted left">{t(mode === 'record' ? 'ft.sum.record' : 'ft.sum.practice')}</p>
      <div className="actionbar"><button className="cta" disabled={!rows.length} onClick={() => save({ date: new Date().toISOString(), mode: mode!, ev: res })}>{t('ft.save')}</button></div>
    </main>;
  }
  const e = evs[k];
  return <>
    <EventScreen key={e.id} e={e} k={k} n={evs.length} prefs={prefs} initial={res[e.id] ?? null} name={name(e)} kicker={upper(t(`ft.mode.${mode}` as Key))}
      onQuit={() => setQuit(true)} paused={quit}
      next={v => { const r = { ...res }; if (v == null) delete r[e.id]; else r[e.id] = v; setRes(r); setK(k + 1); }} />
    {quit && <Confirm title={t('ft.quit.title')} body={t('ft.quit.body')} okLabel={t('ft.quit.ok')} onCancel={() => setQuit(false)} onConfirm={close} />}
  </>;
}

const HOLD_MS = 800;

function EventScreen({ e, k, n, prefs, initial, name, kicker, next, onQuit, paused }: { e: Ev; k: number; n: number; prefs: Prefs; initial: number | null; name: string; kicker: string; next: (v: number | null) => void; onQuit: () => void; paused: boolean }) {
  const { t } = useI18n();
  const [clock, setClock] = useState<Clock>(clockZero);
  const [run, setRun] = useState(false);
  const [val, setVal] = useState<number | null>(initial);
  const [tapped, setTapped] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const last = useRef(-1); const lastTap = useRef(-1); const hold = useRef<number | undefined>(undefined);
  const dur = e.secs ?? 0;
  const running = run && !paused;
  useEffect(() => { setClock(c => (running ? clockStart(c) : clockStop(c))); }, [running]);
  useEffect(() => { if (!running) return; const h = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(h); }, [running]);
  const left = dur ? secsLeft(dur, clock, now) : 0; const up = secsUp(clock, now);
  useEffect(() => {
    if (!running || !dur) return;
    if (left <= 3 && left > 0 && last.current !== left) { last.current = left; cue(prefs, 'tick'); }
    if (left <= 0) { cue(prefs, 'end'); setTapped(val); setRun(false); }
  }, [now, running]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => window.clearTimeout(hold.current), []);
  const timed = e.unit === 'secs';
  const tapMode = !timed && dur > 0; // push-ups / sit-ups: the whole screen counts reps while the clock runs
  const shown = timed ? (run ? up : val) : val;
  const startTimed = () => { unlockAudio(); if (run) { setRun(false); setVal(secsUp(clock)); } else { setClock(clockZero()); setVal(null); setRun(true); } };
  const startTap = () => { unlockAudio(); setClock(clockZero()); last.current = -1; lastTap.current = -1; setVal(0); setTapped(null); setRun(true); };
  const tap = () => { const t0 = Date.now(); if (!acceptTap(lastTap.current, t0)) return; lastTap.current = t0; setVal(v => (v ?? 0) + 1); cue(prefs, 'rep'); };
  const stopNow = () => { setTapped(val); setRun(false); };
  const holdStart = () => { window.clearTimeout(hold.current); hold.current = window.setTimeout(stopNow, HOLD_MS); };
  const holdEnd = () => window.clearTimeout(hold.current);
  const timeLabel = timed ? mmss(up) : '';
  const edit = (v: number) => setVal(Math.max(0, Math.min(9999, v)));
  const editor = <div className="totaledit">
    <p className="muted tiny">{tapMode && tapped != null ? t('ft.totalHelp', { n: tapped }) : t('ft.totalManual')}</p>
    <div className="replog">
      <button className="ghost" aria-label={t('pl.less')} onClick={() => edit((val ?? 0) - 1)}>−</button>
      <input className="totalinput" type="text" inputMode="numeric" autoComplete="off" aria-label={t('ft.totalAria')} placeholder="–" value={val ?? ''} onChange={ev => setVal(parseTotal(ev.target.value))} />
      <button className="ghost" aria-label={t('pl.more')} onClick={() => edit((val ?? 0) + 1)}>+</button></div>
    {tapMode && <button className="ghost" onClick={startTap}>{t('ft.again')}</button>}</div>;
  return <main className="card player work hasbar">
    <div className="row"><button className="link" onClick={onQuit}>{t('pl.quit')}</button><span className="muted">{t('ft.of', { k: k + 1, n })}</span></div>
    <div className="progress"><div style={{ width: `${((k + 1) / n) * 100}%` }} /></div>
    <small className="muted">{t('ft.kicker', { mode: kicker })}</small>
    <h1>{name}</h1>
    <p className="how compact">{t(`ft.${e.id}.how` as Key)}</p>
    <Demo id={e.demo} name={name} />
    {timed ? <>
      <div className="timerbtns"><button className="ghost" onClick={startTimed}>{run ? t('ft.stopAt', { t: timeLabel }) : val != null ? t('ft.again') : t('ft.startClock')}</button></div>
      <div className={'ring' + (run ? ' live' : shown == null ? ' empty' : '')}><b>{shown == null ? '–' : mmss(shown)}</b><small>{t('ft.hold')}</small></div></>
    : tapMode ? (val == null ? <><p className="note">{t(e.id === 'situps2' ? 'ft.tapIntroSit' : 'ft.tapIntro')}</p><div className="timerbtns"><button className="ghost" onClick={startTap}>{t('ft.startTap', { t: mmss(dur) })}</button></div></> : !run && editor)
    : editor}
    {tapMode && run && <div className="tapfull" role="button" tabIndex={0} aria-label={t('ft.tapAria')} onPointerDown={ev => { ev.preventDefault(); tap(); }}
      onKeyDown={ev => { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat && ev.target === ev.currentTarget) { ev.preventDefault(); tap(); } }}>
      <span className="tapclock" aria-hidden="true">{mmss(left)}</span>
      <b className="tapcount" aria-live="off">{val ?? 0}</b>
      <small className="taphint">{t('ft.tapHint')}</small>
      <button className="tapstop" aria-label={t('ft.holdStopAria')} onPointerDown={ev => { ev.stopPropagation(); holdStart(); }} onPointerUp={holdEnd} onPointerLeave={holdEnd} onPointerCancel={holdEnd}
        onKeyDown={ev => { ev.stopPropagation(); if ((ev.key === 'Enter' || ev.key === ' ') && !ev.repeat) { ev.preventDefault(); holdStart(); } }} onKeyUp={holdEnd} onBlur={holdEnd}>{t('ft.holdStop')}</button>
    </div>}
    <div className="actionbar"><div className="ctrls">
      <button className="ghost" onClick={() => next(null)}>{t('pt.skipThis')}</button>
      <button className="cta" disabled={shown == null || run} onClick={() => next(val)}>{k + 1 >= n ? t('ft.finish') : t('ft.next')}</button></div></div>
  </main>;
}
