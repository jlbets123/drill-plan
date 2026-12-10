import { useState } from 'react';
import { Key } from './i18n';
import { useI18n } from './useI18n';
import { fmtSecs } from './fitcount';
import { radioKeys, radioTab } from './radio';
import { STEP_BY_ID, stepsOf } from './ladders';
import { ProgState } from './progression';
import { EVENTS, Log, SKILLS, SKILL_IDS, SkillGoal, SkillId, isDay, recordsOf, skillReached, stepsToSkill } from './log';

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Skill goals (first pull-up, L-sit ...), each tied to a ladder step, with an optional target date. */
export function Goals({ log, prog, setGoals }: { log: Log; prog: ProgState; setGoals: (g: SkillGoal[]) => void }) {
  const { t, tn, date, step, ladderName } = useI18n();
  const [pick, setPick] = useState<SkillId | null>(null);
  const [due, setDue] = useState('');
  const free = SKILL_IDS.filter(s => !log.goals.some(g => g.skill === s));
  const fmt = (d: string) => date(Date.parse(d + 'T12:00:00'), { day: 'numeric', month: 'short', year: 'numeric' });
  return <section aria-labelledby="goals-h"><h2 id="goals-h">{t('goal.h')}</h2>
    {log.goals.length ? <div className="ladders">{log.goals.map(g => {
      const sk = SKILLS[g.skill]; const st = STEP_BY_ID[sk.step]; const lp = prog.ladders[sk.ladder];
      const done = !!g.achieved || skillReached(g.skill, log, prog); const left = stepsToSkill(g.skill, prog);
      const steps = stepsOf(sk.ladder, true); const target = steps.findIndex(x => x.id === sk.step);
      const pct = done ? 100 : lp ? Math.round(Math.min(1, (lp.stepIndex + 1) / (target + 1)) * 100) : 0;
      const late = !done && g.due && g.due < today();
      return <div key={g.skill} className={'ladder goal' + (done ? ' done' : '')}>
        <div className="row"><b>{done ? '✓ ' : ''}{t(`skill.${g.skill}` as Key)}</b><button className="link" aria-label={t('goal.removeAria', { name: t(`skill.${g.skill}` as Key) })} onClick={() => setGoals(log.goals.filter(x => x.skill !== g.skill))}>✕</button></div>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><div style={{ width: `${pct}%` }} /></div>
        <small className="muted">{done ? (g.achieved ? t('goal.doneOn', { d: date(Date.parse(g.achieved), { day: 'numeric', month: 'short', year: 'numeric' }) }) : t('goal.done'))
          : !lp ? t(sk.ladder === 'bar' ? 'goal.needBar' : 'goal.needProg')
          : left ? <>{ladderName(sk.ladder)}: {tn('goal.steps', left)} <b>{step(st).name}</b></> : t(sk.min > 1 ? 'goal.onStepHold' : 'goal.onStep', { name: step(st).name, n: sk.min })}
          {g.due && !done ? <> · <span className={late ? 'late' : ''}>{t(late ? 'goal.late' : 'goal.by', { d: fmt(g.due) })}</span></> : null}</small>
      </div>; })}</div> : <p className="muted">{t('goal.none')}</p>}
    {free.length > 0 && <div className="goaladd">
      <div className="chips" role="radiogroup" aria-label={t('goal.pick')} onKeyDown={radioKeys}>{free.map((s, i) => <button key={s} role="radio" tabIndex={radioTab(pick === s, i, pick !== null)} aria-checked={pick === s} className={'chip' + (pick === s ? ' on' : '')} onClick={() => setPick(s)}>{t(`skill.${s}` as Key)}</button>)}</div>
      <label className="duefield" htmlFor="goal-due">{t('goal.due')}<input id="goal-due" type="date" min={today()} value={due} onChange={e => setDue(e.target.value)} /></label>
      <button className="ghost" disabled={!pick} onClick={() => { if (!pick) return; setGoals([...log.goals, { skill: pick, created: new Date().toISOString(), ...(isDay(due) ? { due } : {}) }]); setPick(null); setDue(''); }}>{t('goal.add')}</button>
    </div>}
  </section>;
}

/** Fitness-test history: last and best record per event, and a small trend line of record tests. */
export function TestHistory({ log, start }: { log: Log; start: () => void }) {
  const { t, date } = useI18n();
  const recs = log.tests.filter(x => x.mode === 'record');
  return <section aria-labelledby="ft-h"><h2 id="ft-h">{t('ft.h')}</h2>
    <p className="tiny muted left">{t('ft.p')}</p>
    {EVENTS.map(e => { const r = recordsOf(log, e.id); if (!r.n) return null; const xs = recs.filter(x => x.ev[e.id] != null).slice(-8);
      const vals = xs.map(x => x.ev[e.id]!); const lo = Math.min(...vals), hi = Math.max(...vals);
      const pts = vals.map((v, i) => `${vals.length === 1 ? 50 : 4 + (i * 92) / (vals.length - 1)},${hi === lo ? 14 : 24 - ((v - lo) / (hi - lo)) * 20}`).join(' ');
      return <div key={e.id} className="ftrow"><span className="t"><b>{t(`ft.${e.id}.name` as Key)}</b><small className="muted">{t('ft.lastBest', { l: e.unit === 'secs' ? fmtSecs(r.last!) : r.last!, b: e.unit === 'secs' ? fmtSecs(r.best!) : r.best!, u: '' })} · {date(Date.parse(xs[xs.length - 1].date), { day: 'numeric', month: 'short' })}</small></span>
        <svg viewBox="0 0 100 28" className="spark" role="img" aria-label={t('ft.trendAria', { list: vals.join(', ') })}><polyline points={pts} fill="none" className="chart-line" strokeWidth="2" />{vals.length === 1 && <circle cx="50" cy="14" r="2.5" className="chart-end" />}</svg></div>; })}
    {!recs.length && <p className="muted">{t(log.tests.length ? 'ft.onlyPractice' : 'ft.none')}</p>}
    <button className="ghost" onClick={start}>{t('ft.open')}</button>
  </section>;
}
