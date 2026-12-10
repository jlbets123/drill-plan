import { useEffect, useRef, useState } from 'react';
import { Demo } from './Demo';
import { Confirm } from './Confirm';
import { Key } from './i18n';
import { useI18n } from './useI18n';
import { Prefs, cue, unlockAudio } from './cues';
import { useWakeLock } from './wakelock';
import { Clock, clockStart, clockStop, clockZero, secsLeft, secsUp } from './player';
import { EVENTS, EventId, Log, TestMode, TestRec, eventsFor, recordsOf } from './log';

type Ev = (typeof EVENTS)[number];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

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
    <div className="opts" role="radiogroup" aria-label={t('ft.mode')}>{(['practice', 'record'] as TestMode[]).map(m =>
      <button key={m} role="radio" aria-checked={mode === m} className={'opt' + (mode === m ? ' on' : '')} onClick={() => setMode(m)}><b>{t(`ft.mode.${m}` as Key)}</b><span className="muted">{t(`ft.mode.${m}.sub` as Key)}</span></button>)}</div>
    <div className="setrow"><span>{t('pt.bar')}</span><div className="toggle"><button className={!withBar ? 'on' : ''} onClick={() => setWithBar(false)}>{t('pt.no')}</button><button className={withBar ? 'on' : ''} onClick={() => setWithBar(true)}>{t('pt.yes')}</button></div></div>
    <ol className="list small">{evs.map(e => { const r = recordsOf(log, e.id);
      return <li key={e.id}><Demo id={e.demo} name={name(e)} thumb /><span className="t"><b>{name(e)}</b>{r.best != null && <small className="muted">{t('ft.bestSoFar', { n: r.best, u: e.unit === 'secs' ? ' s' : '' })}</small>}</span></li>; })}</ol>
    <p className="tiny muted">{t('ft.safety')}</p>
    <button className="cta" disabled={!mode} onClick={() => { unlockAudio(); setRes({}); setK(0); }}>{t('ft.start')}</button>
  </main>;

  if (k >= evs.length) {
    const rows = evs.filter(e => res[e.id] != null);
    return <main className="card">
      <div className="row"><button className="link" onClick={() => setK(evs.length - 1)}>{t('back')}</button><span className="muted">{t(`ft.mode.${mode}` as Key)}</span><span /></div>
      <h1>{t('ft.sum.h')}</h1>
      {rows.length ? <div className="ptests">{rows.map(e => { const v = res[e.id]!; const r = recordsOf(log, e.id); const d = r.last != null ? v - r.last : null; const u = e.unit === 'secs' ? ' s' : '';
        return <div key={e.id} className="ptestrow"><span><b>{name(e)}</b><small className="muted">{r.last != null ? t('ft.vsLast', { d: (d! > 0 ? '+' : '') + d + u }) : t('ft.first')}{r.best != null && v > r.best ? ` · 🏅 ${t('ft.newBest')}` : ''}</small></span><span className="pill strength">{e.unit === 'secs' ? mmss(v) : v}</span></div>; })}</div>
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
    {quit && <Confirm title={t('ft.quit.title')} body={t('ft.quit.body')} okLabel={t('quit.ok')} onCancel={() => setQuit(false)} onConfirm={close} />}
  </>;
}

function EventScreen({ e, k, n, prefs, initial, name, kicker, next, onQuit, paused }: { e: Ev; k: number; n: number; prefs: Prefs; initial: number | null; name: string; kicker: string; next: (v: number | null) => void; onQuit: () => void; paused: boolean }) {
  const { t } = useI18n();
  const [clock, setClock] = useState<Clock>(clockZero);
  const [run, setRun] = useState(false);
  const [val, setVal] = useState<number | null>(initial);
  const [now, setNow] = useState(() => Date.now());
  const last = useRef(-1);
  const dur = e.secs ?? 0;
  const running = run && !paused;
  useEffect(() => { setClock(c => (running ? clockStart(c) : clockStop(c))); }, [running]);
  useEffect(() => { if (!running) return; const h = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(h); }, [running]);
  const left = dur ? secsLeft(dur, clock, now) : 0; const up = secsUp(clock, now);
  useEffect(() => {
    if (!running || !dur) return;
    if (left <= 3 && left > 0 && last.current !== left) { last.current = left; cue(prefs, 'tick'); }
    if (left <= 0) { cue(prefs, 'end'); setRun(false); }
  }, [now, running]); // eslint-disable-line react-hooks/exhaustive-deps
  const timed = e.unit === 'secs';
  const shown = timed ? (run ? up : val) : val;
  const startStop = () => {
    unlockAudio();
    if (timed) { if (run) { setRun(false); setVal(secsUp(clock)); } else { setClock(clockZero()); setVal(null); setRun(true); } return; }
    // Pause keeps the countdown where it was; starting again after it ran out (or the first time) starts a fresh 2:00.
    if (run) setRun(false); else { if (left === 0 || clock.base === 0) { setClock(clockZero()); last.current = -1; setVal(v => (left === 0 ? 0 : v ?? 0)); } setRun(true); }
  };
  const timeLabel = timed ? mmss(up) : dur ? mmss(left) : '';
  return <main className="card player work">
    <div className="row"><button className="link" onClick={onQuit}>{t('pl.quit')}</button><span className="muted">{t('ft.of', { k: k + 1, n })}</span></div>
    <div className="progress"><div style={{ width: `${((k + 1) / n) * 100}%` }} /></div>
    <small className="muted">{t('ft.kicker', { mode: kicker })}</small>
    <h1>{name}</h1>
    <p className="how compact">{t(`ft.${e.id}.how` as Key)}</p>
    <Demo id={e.demo} name={name} />
    {(timed || dur > 0) && <div className="timerbtns"><button className="ghost" onClick={startStop}>
      {run ? t(timed ? 'ft.stopAt' : 'ft.pauseAt', { t: timeLabel }) : timed ? (val != null ? t('ft.again') : t('ft.startClock')) : left === 0 && val != null ? t('ft.again') : t('ft.startCd', { t: mmss(dur) })}</button></div>}
    {timed ? <div className={'ring' + (run ? ' live' : shown == null ? ' empty' : '')}><b>{shown == null ? '–' : mmss(shown)}</b><small>{t('ft.hold')}</small></div>
      : <div className="replog">
        <button className="ghost" aria-label={t('pl.less')} onClick={() => setVal(v => Math.max(0, (v ?? 0) - 1))}>−</button>
        <button className="ring tap" aria-label={t('ft.tapAria')} onClick={() => setVal(v => (v ?? 0) + 1)}><b>{val ?? '–'}</b><small>{t('ft.tap')}</small></button>
        <button className="ghost" aria-label={t('pl.more')} onClick={() => setVal(v => (v ?? 0) + 1)}>+</button></div>}
    <div className="actionbar"><div className="ctrls">
      <button className="ghost" onClick={() => next(null)}>{t('pt.skipThis')}</button>
      <button className="cta" disabled={shown == null || run} onClick={() => next(val)}>{k + 1 >= n ? t('ft.finish') : t('ft.next')}</button></div></div>
  </main>;
}
