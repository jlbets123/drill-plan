import { ARMY_SOURCES } from './demos';
import { creditOrg, creditTitle } from './content';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Answers, Day, SCHEDULE_DEFAULTS, estimateMin, generate, progDay } from './plan';
import { EXAMPLES, MEAS_KEYS, MeasKey, RANGES, UnitMemo, toggleUnits, measError, parseNum, projection, quizMeasuresOk } from './measures';
import { Confirm } from './Confirm';
import { PROG_KEY, ProgState, Rating, Results as LadderResults, applyWorkout, dropBack, ensureLadders, fitToGoal, gapDays, loadProg, stepBy, suggestDropBack } from './progression';
import { LadderId, stepsOf } from './ladders';
import { LadderList, Placement, ProgSettings } from './Prog';
import { Ex, LIB } from './data';
import { Demo } from './Demo';
import { PREFS, useTheme } from './theme';
import { Key, LANGS, Lang } from './i18n';
import { useI18n } from './useI18n';
import { LogoFull, LogoLockup } from './Logo';
import { KEY, SESSION_KEY, Session, State, defAnswers, loadSession, loadState, rebaseDone } from './state';
import { radioKeys } from './radio';
import { Logs, Phase, buildPhases, clockStart, clockStop, clockZero, Clock, daySig, logSet, logged, secsLeft, secsUp, toResults, valueAt } from './player';
import { PREFS_KEY, Prefs, canVibrate, cue, loadPrefs, unlockAudio } from './cues';
import { useWakeLock } from './wakelock';
import { useFocusTrap } from './focus';
import { LOG_KEY, Log, MAX_TESTS, beats, loadLog, migrateLog, recordWorkout, skillReached, stats } from './log';
import { FitTest } from './FitTest';
import { Goals, TestHistory } from './Goals';
import { OfflineDemos } from './Extras';
import { STEP_BY_ID, LADDERS, Step } from './ladders';
import { MAX_BACKUP_BYTES, applyBackup, backupFileName, makeBackup, parseBackup } from './backup';

/** Tiny EN | ES toggle shown in the top-right corner during onboarding (after a reset Settings is out of reach). */
function LangMini(){
  const {lang,setLang,t:_}=useI18n();
  return <div className="langmini" role="radiogroup" aria-label={_('set.langLabel')} onKeyDown={radioKeys}>{LANGS.map(l=>
    <button key={l} type="button" role="radio" tabIndex={lang===l?0:-1} aria-checked={lang===l} lang={l} aria-label={l==='en'?'English':'Español'} className={lang===l?'on':''} onClick={()=>setLang(l)}>{l.toUpperCase()}</button>)}</div>;
}

// Gender and build were asked but never changed the plan, so they were dropped (old answers are kept but ignored).
const skipDefaults:Partial<Answers>={goal:'fit',age:'30-39',level:'intermediate',place:'home',...SCHEDULE_DEFAULTS,focus:['core','chest','legs']};
const def:Answers=defAnswers;
const key=(d:Day)=>`w${d.week}d${d.day}`;
const safeSet=(k:string,v:string)=>{ try{ localStorage.setItem(k,v); }catch{/* storage full or blocked */} };
const safeDel=(k:string)=>{ try{ localStorage.removeItem(k); }catch{/* ignore */} };
const safeGet=(k:string)=>{ try{ return localStorage.getItem(k); }catch{ return null; } };

/** Quiz questions. Titles and labels are i18n keys (labels not starting with `q.`/`focus.` are shown as-is); the stored option values never change. */
const Q:{k:keyof Answers;t:Key;sub?:Key;opts?:[string,string,string?][];multi?:boolean}[]=[
 {k:'goal',t:'q.goal.t',opts:[['build','q.goal.build','💪'],['lose','q.goal.lose','🔥'],['fit','q.goal.fit','🎖️']]},
 {k:'age',t:'q.age.t',sub:'q.age.sub',opts:[['18-29','18–29'],['30-39','30–39'],['40-49','40–49'],['50+','50+']]},
 {k:'level',t:'q.level.t',sub:'q.level.sub',opts:[['beginner','q.level.beginner','q.level.beginner.sub'],['intermediate','q.level.intermediate','q.level.intermediate.sub'],['advanced','q.level.advanced','q.level.advanced.sub']]},
 {k:'place',t:'q.place.t',sub:'q.place.sub',opts:[['home','q.place.home'],['barracks','q.place.barracks'],['outdoors','q.place.outdoors']]},
 {k:'days',t:'q.days.t',opts:[['2','2'],['3','3'],['4','4'],['5','5']]},
 {k:'minutes',t:'q.minutes.t',opts:[['15','15'],['20','20'],['30','30'],['45','45']]},
 {k:'focus',t:'q.focus.t',sub:'q.focus.sub',multi:true,opts:[['chest','focus.chest'],['arms','focus.arms'],['back','focus.back'],['core','focus.core'],['legs','focus.legs'],['cardio','focus.cardio']]},
 {k:'height',t:'q.height.t'},
];
const isKey=(x:string)=>x.startsWith('q.')||x.startsWith('focus.');
export const MAX_STEP=Q.length-1;

export default function App(){
  const [s,setS]=useState<State>(()=>loadState(safeGet(KEY),MAX_STEP));
  useEffect(()=>{safeSet(KEY,JSON.stringify(s));},[s]);
  // Progression mode keeps its own key and never rewrites drillplan.v2.
  const [prog,setProg]=useState<ProgState>(()=>loadProg(safeGet(PROG_KEY)));
  useEffect(()=>{ if(prog.enabled||prog.placement) safeSet(PROG_KEY,JSON.stringify(prog)); else safeDel(PROG_KEY); },[prog]);
  // Keep ladder targets inside the current goal's range (after a goal change, or old data); a goal change also resets streaks.
  useEffect(()=>{ if(!Object.keys(prog.ladders).length) return; const n=fitToGoal(prog,s.a.goal); if(n!==prog) setProg(n); },[prog,s.a.goal]);
  // A ladder dropped by validation (bad data or an import) is rebuilt from the quiz level instead of silently missing.
  useEffect(()=>{ if(!prog.enabled||!prog.placement) return; const n=ensureLadders(prog,s.a.level,s.a.goal); if(n!==prog) setProg(n); },[prog,s.a.level,s.a.goal]);
  // Lifetime history, personal bests, test scores and skill goals (never wiped by a new cycle or "Reset progress").
  const [log,setLog]=useState<Log>(()=>loadLog(safeGet(LOG_KEY))??migrateLog(s.done,s.cycle??1,prog));
  useEffect(()=>{safeSet(LOG_KEY,JSON.stringify(log));},[log]);
  // Stamp a skill goal as reached the first time its ladder step is logged (or passed).
  useEffect(()=>{ if(!log.goals.some(g=>!g.achieved&&skillReached(g.skill,log,prog))) return; const now=new Date().toISOString();
    setLog({...log,goals:log.goals.map(g=>!g.achieved&&skillReached(g.skill,log,prog)?{...g,achieved:now}:g)}); },[log,prog]);
  const [placing,setPlacing]=useState<false|'all'|'bar'>(false);
  const [update,setUpdate]=useState(false);
  useEffect(()=>{ const on=()=>setUpdate(true); window.addEventListener('drillplan-update',on); return()=>window.removeEventListener('drillplan-update',on); },[]);
  // Unanswered days/minutes (new quiz) fall back to the skip defaults so a plan is always well-formed.
  const plan=useMemo(()=>generate(s.a,s.cycle??1),[s.a,s.cycle]);
  // Changing the days per week keeps your place in the cycle (finished weeks stay finished) instead of orphaning sessions.
  const up=(p:Partial<State>)=>setS(x=>{ const n={...x,...p}; const od=x.a.days??SCHEDULE_DEFAULTS.days, nd=n.a.days??SCHEDULE_DEFAULTS.days;
    if(p.a&&od!==nd&&!p.done) n.done=rebaseDone(x.done,od,nd); return n; });
  const welcome=s.stage==='quiz'&&s.step===0&&!placing;
  return <div className={'shell'+(welcome?' welcome':'')}>
    {s.stage!=='app'&&!placing&&<LangMini/>}
    <header><LogoLockup/></header>
    {s.stage==='quiz'&&<Quiz s={s} up={up}/>}
    {placing?<Placement key={placing} onlyBar={placing==='bar'} prog={prog} level={s.a.level} goal={s.a.goal} cancel={()=>setPlacing(false)} done={p=>{setProg(p);setPlacing(false);up({stage:'app'});}}/>:<>
    {s.stage==='results'&&<Results a={s.a} plan={plan} next={()=>up({stage:'app'})} prog={()=>setPlacing('all')}/>}
    {s.stage==='app'&&<AppArea s={s} plan={plan} up={up} prog={prog} setProg={setProg} log={log} setLog={setLog} place={()=>setPlacing('all')} barTest={()=>setPlacing('bar')}/>}</>}
    {update&&<UpdateToast close={()=>setUpdate(false)}/>}
  </div>;
}

/** Shown when a new version of the app has been installed in the background (see main.tsx). */
function UpdateToast({close}:{close:()=>void}){
  const {t:_}=useI18n();
  return <div className="toast" role="status"><span>{_('upd.ready')}</span><button className="chip" onClick={()=>location.reload()}>{_('upd.reload')}</button><button className="link" aria-label={_('upd.later')} onClick={close}>✕</button></div>;
}

/** Number field that accepts a decimal comma ("70,5") and keeps what you typed while you type. */
function MeasInput({id,value,onChange,placeholder,bad,describedBy}:{id:string;value:number|null;onChange:(v:number|null)=>void;placeholder:string;bad:boolean;describedBy?:string}){
  const {lang}=useI18n();
  const show=(v:number|null)=>v==null?'':lang==='es'?String(v).replace('.',','):String(v);
  const [text,setText]=useState(()=>show(value));
  // Follow outside changes (unit switch, language) without fighting the user's typing.
  useEffect(()=>{ const cur=parseNum(text); const same=Object.is(cur,value)||(cur!=null&&Number.isNaN(cur)&&(value==null||Number.isNaN(value))); if(!same) setText(show(value)); },[value,lang]); // eslint-disable-line react-hooks/exhaustive-deps
  return <input id={id} type="text" inputMode="decimal" autoComplete="off" value={text} placeholder={placeholder} aria-invalid={bad||undefined} aria-describedby={describedBy}
    onChange={e=>{ const v=e.target.value.slice(0,8); setText(v); const n=parseNum(v); onChange(n==null?null:Number.isFinite(n)?n:NaN); }}/>;
}

function Quiz({s,up}:{s:State;up:(p:Partial<State>)=>void}){
  const {t:_,tn,lang}=useI18n();
  const q=Q[s.step]; const a=s.a;
  const set=(p:Partial<Answers>)=>up({a:{...a,...p}});
  // Spain uses cm / kg: while nothing has been typed, the measurements step follows the language.
  const blank=MEAS_KEYS.every(k=>a[k]==null);
  useEffect(()=>{ if(q.k==='height'&&blank){ const u=lang==='es'?'metric':'imperial'; if(a.units!==u) set({units:u}); } },[q.k,lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const next=()=> s.step<Q.length-1?up({step:s.step+1}):up({stage:'results'});
  const val=a[q.k];
  const units=useRef<UnitMemo|null>(null);
  // Move focus to the new question's heading after each answer (keyboard and screen-reader users keep their place).
  const h1=useRef<HTMLHeadingElement>(null); const firstRun=useRef(true);
  useEffect(()=>{ if(firstRun.current){ firstRun.current=false; return; } h1.current?.focus(); },[s.step]);
  return <main className="card">
    {!s.step&&<LogoFull/>}
    <div className="progress"><div style={{width:`${(s.step+1)/Q.length*100}%`}}/></div>
    <div className="row muted">{s.step>0?<button className="link" onClick={()=>up({step:s.step-1})}>{_('back')}</button>:<span/>}<span>{s.step+1}/{Q.length}</span><button className="link" onClick={()=>up({a:{...def,...skipDefaults},stage:'app'})}>{_('quiz.skip')}</button></div>
    <h1 ref={h1} tabIndex={-1}>{_(q.t)}</h1>{q.sub&&<p className="muted">{_(q.sub)}</p>}
    {q.opts&&<div className="opts">{q.opts.map(([v,l,e])=>{
      const on=q.multi?a.focus.includes(v):String(val)===v;
      return <button key={v} className={'opt'+(on?' on':'')} onClick={()=>{
        if(q.multi) set({focus:on?a.focus.filter(f=>f!==v):[...a.focus,v]});
        else { set({[q.k]:q.k==='days'||q.k==='minutes'?Number(v):v} as Partial<Answers>); setTimeout(()=>up({step:s.step+1}),150); }
      }}><b>{q.k==='days'?tn('n.days',Number(v)):q.k==='minutes'?_('n.min',{n:v}):isKey(l)?_(l as Key):l}</b>{e&&<span className="muted">{isKey(e)?_(e as Key):e}</span>}</button>;})}</div>}
    {q.multi&&<button className="cta" disabled={!a.focus.length} onClick={next}>{_('cont')}</button>}
    {q.k==='height'&&<div className="meas">
      <div className="toggle">{(['imperial','metric'] as const).map(u=><button key={u} className={a.units===u?'on':''} onClick={()=>{ const r=toggleUnits(a,u,units.current); units.current=r.memo; up({a:r.a}); }}>{u==='imperial'?'in / lb':'cm / kg'}</button>)}</div>
      <p className="tiny muted measnote">{_('meas.optional')}</p>
      {MEAS_KEYS.map(k=>{
        const unit=_(`u.${k==='height'?'height':'weight'}.${a.units==='metric'?'metric':'imperial'}` as Key);
        const [lo,hi]=RANGES[a.units][k]; const bad=measError(k,a[k],a.units); const id=`meas-${k}`;
        return <div className="measfield" key={k}>
          <label htmlFor={id}>{_(`m.${k}.${a.units==='metric'?(k==='height'?'cm':'kg'):(k==='height'?'in':'lb')}` as Key)}</label>
          <div className={'measinput'+(bad?' bad':'')}>
            <MeasInput id={id} value={a[k]} bad={bad} describedBy={bad?`${id}-err`:undefined} placeholder={_('meas.eg',{n:EXAMPLES[a.units][k],u:unit})}
              onChange={v=>set({[k as MeasKey]:v} as Partial<Answers>)}/>
          </div>
          {bad&&<p className="err" id={`${id}-err`} role="alert">{_('meas.range',{lo,hi,u:unit})}</p>}
        </div>;})}
      <button className="cta" disabled={!quizMeasuresOk(a)} onClick={next}>{_('quiz.build')}</button></div>}
  </main>;
}


function Results({a,plan,next,prog}:{a:Answers;plan:Day[];next:()=>void;prog:()=>void}){
  const {t:_,date,num,ex,dayTitle}=useI18n();
  const u=a.units==='metric'?'kg':'lb';
  // The chart must fit the goal: no weight-loss line for "build muscle", no gain line for "lose fat".
  const pj=projection(a); const chart=pj?.kind==='chart'?pj:null;
  const w0=a.weight??0, t0=a.target??0, diff=t0-w0;
  const pts=Array.from({length:7},(_,i)=>w0+diff*(1-Math.pow(1-i/6,1.6)));
  const lo=Math.min(...pts)-2,hi=Math.max(...pts)+2;
  const P=pts.map((v,i)=>[20+i*43,110-((v-lo)/(hi-lo||1))*90]);
  const end=chart?date(Date.now()+chart.weeks*7*864e5,{month:'short',day:'numeric'}):'';
  return <main className="card hasbar">
    <h1>{_('res.h')}</h1>
    <div className="stats two"><div><small>{_('res.level')}</small><b>{_(('lvl.'+a.level) as Key)}</b></div><div><small>{_('res.schedule')}</small><b>{a.days??3}×{a.minutes??20}′</b></div></div>
    <p>{_('res.goal')} <b>{_(a.goal==='build'?'goal.build':a.goal==='lose'?'goal.lose':'goal.fit')}</b>{chart&&<> {_('res.reach')} <b>{a.target} {u}</b> {_('res.by')} <b>{end}</b></>}.</p>
    {pj&&pj.kind!=='chart'&&<p className="note">{_(pj.kind==='same'?'res.same':pj.kind==='mismatch-build'?'res.mismatch.build':'res.mismatch.lose')}</p>}
    {chart&&<svg viewBox="0 0 300 130" className="chart" role="img" aria-label={`${_('chart.now',{w:w0,u})} → ${end} · ${a.target}${u}`}><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" className="chart-grad" stopOpacity=".5"/><stop offset="1" className="chart-grad" stopOpacity="0"/></linearGradient></defs>
      <path d={`M${P.map(p=>p.join(',')).join(' L')} L278,120 L20,120Z`} fill="url(#g)"/>
      <polyline points={P.map(p=>p.join(',')).join(' ')} fill="none" className="chart-line" strokeWidth="3"/>
      <circle cx={P[0][0]} cy={P[0][1]} r="5" className="chart-start"/><circle cx={P[6][0]} cy={P[6][1]} r="6" className="chart-end"/>
      <text x="20" y="128" className="ax">{_('chart.now',{w:w0,u})}</text><text x="280" y="128" textAnchor="end" className="ax">{end} · {a.target}{u}</text></svg>}
    {chart&&chart.dir>0&&<p className="tiny muted">{_('res.gainNote',{r:num(chart.rate,2),u})}</p>}
    <h2>{_('res.preview')}</h2>
    {[1,2,3,4].map(w=><details key={w} open={w===1}><summary>{_('res.week',{w})}{w===4?<> · <span className="muted">{_('pl.deload').toLowerCase()}</span></>:null}</summary>{plan.filter(d=>d.week===w).map(d=><div key={d.day} className="mini"><b>{_('res.day',{d:d.day,title:dayTitle(d)})}</b><span className="muted"> {d.items.filter(i=>i.ex.cat!=='prep'&&i.ex.cat!=='recovery').map(i=>ex(i.ex).name).join(' · ')}</span></div>)}</details>)}
    <div className="offer"><b>{_('offer.b')}</b><p className="muted">{_('offer.p')}</p>
      <button className="ghost" onClick={prog}>{_('offer.btn')}</button></div>
    {/* Pinned in a bar with its own background (not floating over the list), so it never covers the Week 4 preview. */}
    <div className="actionbar"><button className="cta" onClick={next}>{_('res.start')}</button></div>
  </main>;
}

const sameLocalDay=(a:number,b:number)=>new Date(a).toDateString()===new Date(b).toDateString();

function AppArea({s,plan,up,prog,setProg,log,setLog,place,barTest}:{s:State;plan:Day[];up:(p:Partial<State>)=>void;prog:ProgState;setProg:(p:ProgState)=>void;log:Log;setLog:(l:Log)=>void;place:()=>void;barTest:()=>void}){
  const [tab,setTab]=useState<'today'|'library'|'progress'|'settings'>('today');
  const [info,setInfo]=useState<Ex|null>(null);
  const [stepInfo,setStepInfo]=useState<Step|null>(null); // library view of a progression step: read-only, never touches ladders or progress
  const [theme,setTheme]=useTheme();
  const [ask,setAsk]=useState<null|'progress'|'all'|'discard'>(null);
  const {t:_,tn,lang,setLang,ex:exT,step:stepT,cat,dayTitle,dateTime,date,ladderName}=useI18n();
  const [playing,setPlaying]=useState<{day:Day;resume:Session|null}|null>(null);
  const [session,setSession]=useState<Session|null>(()=>loadSession(safeGet(SESSION_KEY)));
  const [prefs,setPrefsState]=useState<Prefs>(()=>loadPrefs(safeGet(PREFS_KEY)));
  const setPrefs=(p:Prefs)=>{ setPrefsState(p); safeSet(PREFS_KEY,JSON.stringify(p)); };
  const [gapMsg,setGapMsg]=useState(false);
  const [testing,setTesting]=useState(false);
  const [msg,setMsg]=useState('');
  const [pendingImport,setPendingImport]=useState<{exportedAt:string;values:Record<string,string>}|null>(null);
  const fileRef=useRef<HTMLInputElement>(null);
  const cycle=s.cycle??1;
  const doneN=plan.filter(d=>s.done[key(d)]).length;
  const base=plan.find(d=>!s.done[key(d)]);
  const progOn=prog.enabled&&Object.keys(prog.ladders).length>0;
  const today=useMemo(()=>base&&progOn?progDay(base,prog,s.a):base,[base,progOn,prog,s.a]);
  const gap=progOn?gapDays(prog):null;
  // A saved session is only offered for the same workout it was started on (same plan day and the same drills).
  const resumable=session&&today&&session.key===key(today)&&session.sig===daySig(today)?session:null;
  useEffect(()=>{ if(session&&!resumable&&!playing){ safeDel(SESSION_KEY); setSession(null); } },[session,resumable,playing]);
  const saveSession=(x:Session|null)=>{ if(x) safeSet(SESSION_KEY,JSON.stringify(x)); else safeDel(SESSION_KEY); setSession(x); };
  const start=(resume:Session|null)=>{ unlockAudio(); if(!today) return; if(!resume) saveSession(null); setPlaying({day:today,resume}); };
  const lastDone=Object.values(s.done).reduce((m,t)=>Math.max(m,Date.parse(t)||0),0);
  const twice=lastDone>0&&sameLocalDay(lastDone,Date.now());
  // The drill detail sheet is rendered next to the player (not instead of it), so tapping a drill in the
  // player's list opens it right away and closing it returns to the same set (the player pauses its timer meanwhile).
  const leave=(ok:boolean,res?:LadderResults,mv?:LadderId[])=>{
    if(ok&&playing){ const d=playing.day; const now=new Date().toISOString(); up({done:{...s.done,[key(d)]:now}}); if(res&&progOn) setProg(applyWorkout(prog,d.items,res,mv??[],s.a.goal,{deload:!!d.deload,date:now}));
      setLog(recordWorkout(log,d,key(d),cycle,estimateMin(d),progOn?res:undefined,now).log); }
    saveSession(null); setPlaying(null); setInfo(null);
  };
  const exportBackup=()=>{
    const b=makeBackup(localStorage,MAX_STEP); const file=backupFileName();
    const url=URL.createObjectURL(new Blob([JSON.stringify(b,null,2)],{type:'application/json'}));
    const a=document.createElement('a'); a.href=url; a.download=file; a.rel='noopener'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000); setMsg(_('exp.done',{file}));
  };
  const importFile=(f:File|undefined)=>{
    if(fileRef.current) fileRef.current.value='';
    if(!f) return; if(f.size>MAX_BACKUP_BYTES){ setMsg(_('imp.err.size')); return; }
    f.text().then(text=>{ const r=parseBackup(text,MAX_STEP); if(!r.ok){ setMsg(_(`imp.err.${r.error}` as Key)); return; } setMsg(''); setPendingImport(r); }).catch(()=>setMsg(_('imp.err.read')));
  };
  const sw=(on:boolean,label:string,flip:()=>void,note?:string,disabled?:boolean)=><div className="setrow"><span>{label}{note&&<small className="muted">{note}</small>}</span>
    <button role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={'switch'+(on?' on':'')} onClick={flip}><i/></button></div>;
  const kicker=today?(cycle>1?_('today.weekC',{c:cycle,w:today.week,d:today.day}):_('today.week',{w:today.week,d:today.day})):'';
  return <>
  {testing?<FitTest log={log} bar={prog.pullupBar} prefs={prefs} close={()=>setTesting(false)} save={r=>{setLog({...log,tests:[...log.tests,r].slice(-MAX_TESTS)});setTesting(false);setTab('progress');}}/>
  :playing?<Player day={playing.day} log={log} dayKey={key(playing.day)} initial={playing.resume} paused={!!info} prog={prog} prefs={prefs} info={setInfo} save={saveSession} close={leave}/>:<main className="card app">
    {tab==='today'&&(today?<>
      {resumable&&<div className="resume" role="region" aria-label={_('resume.h')}><b>{_('resume.h')}</b>
        <p className="muted">{_('resume.p',{title:dayTitle(today),pct:Math.round(Math.min(resumable.i,buildPhases(today).length)/Math.max(1,buildPhases(today).length)*100),time:dateTime(Date.parse(resumable.savedAt))})}</p>
        <div className="row2"><button className="cta" onClick={()=>start(resumable)}>{_('resume.btn')}</button><button className="ghost" onClick={()=>setAsk('discard')}>{_('resume.discard')}</button></div></div>}
      <small className="muted">{kicker}</small><h1>{dayTitle(today)}</h1>
      <p className="muted">{_('today.meta',{drills:tn('today.drills',today.items.length),m:estimateMin(today),eq:_(progOn&&prog.pullupBar?'eq.bar':'eq.none')})}</p>
      {today.deload&&<p className="note">{_('today.deload')}</p>}
      {twice&&<p className="note">{_('today.twice')}</p>}
      {progOn&&suggestDropBack(prog)&&gap!=null&&<div className="note gapnote"><span>{tn('today.gap',gap)}</span>
        <div className="row2"><button className="ghost" onClick={()=>{setProg(dropBack(prog,s.a.goal));setGapMsg(true);}}>{_('gap.drop')}</button><button className="ghost" onClick={()=>setProg({...prog,gapAck:new Date().toISOString()})}>{_('gap.keep')}</button></div></div>}
      {gapMsg&&<p className="note" role="status">{_('gap.dropped')}</p>}
      {!resumable&&<button className="cta" onClick={()=>start(null)}>{_('today.start')}</button>}
      <ol className="list">{today.items.map((i,n)=><li key={n}><button className="rowbtn drill" onClick={()=>setInfo(i.ex)} aria-label={_('show.demo',{name:exT(i.ex).name})}><span className="t"><b>{exT(i.ex).name}</b><small className="muted">{cat(i.ex.cat)}{i.ladder?` · ${ladderName(i.ladder)}`:''}</small></span><span className="muted rx">{i.sets}× {i.reps?(i.perSide?_('item.repsSide',{n:i.reps}):_('item.reps',{n:i.reps})):_('item.secs',{n:i.secs??0})}</span></button></li>)}</ol>
      <p className="tiny muted">{_('today.tap')}</p>
    </>:<><h1>{_('today.done.h')}</h1><p>{_('today.done.p',{n:plan.length})}</p>
      <button className="cta" onClick={()=>up({done:{},cycle:cycle+1})}>{_('today.nextCycle',{c:cycle+1})}</button></>)}
    {tab==='library'&&<><h1>{_('lib.h')}</h1><p className="muted">{_('lib.p',{n:LIB.length})}</p>
      <ul className="list">{LIB.map(e=><li key={e.id}><button className="rowbtn libitem" onClick={()=>setInfo(e)}><Demo id={e.id} name={exT(e).name} thumb/><span className="t"><b>{exT(e).name}</b><small>{exT(e).source}</small></span><span className="muted">›</span></button></li>)}</ul>
      <h2>{_('lib.steps')}</h2><p className="muted">{_('lib.stepsP')}</p>
      {Object.values(LADDERS).map(l=><section key={l.id} aria-label={ladderName(l.id)}><h3 className="ladh">{ladderName(l.id)}</h3>
        <ul className="list">{l.steps.map((st,i)=>{const x=stepT(st); return <li key={st.id}><button className="rowbtn libitem" onClick={()=>setStepInfo(st)}><Demo id={st.id} name={x.name} thumb/><span className="t"><b>{x.name}</b><small>{_('lib.stepOf',{i:i+1,n:l.steps.length})}{st.perSide?` · ${_('lib.side')}`:''}{st.unit==='secs'?` · ${_('lib.hold')}`:''}</small></span><span className="muted">›</span></button></li>;})}</ul></section>)}</>}
    {tab==='progress'&&<><h1>{_('prog.h')}</h1>
      {progOn&&<><h2>{_('prog.ladders')}</h2><LadderList prog={prog} goal={s.a.goal} pbOf={id=>log.pbs[id]?.v} setsOf={l=>today?.items.find(i=>i.ladder===l)?.sets} onStep={(l,dir)=>{const lp=prog.ladders[l]; if(lp) setProg({...prog,ladders:{...prog.ladders,[l]:stepBy(lp,l,dir,s.a.goal,prog.advancedHinge)}});}}/><h2>{_('prog.sessions')}</h2></>}<p>{_('prog.count',{a:doneN,b:plan.length})}</p>
      <div className="progress" role="progressbar" aria-label={_('prog.aria')} aria-valuemin={0} aria-valuemax={plan.length} aria-valuenow={doneN}><div style={{width:`${Math.min(100,doneN/Math.max(1,plan.length)*100)}%`}}/></div>
      <div className="cal">{plan.map(d=><div key={key(d)} role="img" aria-label={_(s.done[key(d)]?'cal.done':d===base?'cal.next':'cal.todo',{w:d.week,d:d.day})} className={'cell'+(s.done[key(d)]?' done':'')+(d===base?' next':'')}><small>{_('cal.w')}{d.week}</small>{_('cal.d')}{d.day}</div>)}</div>
      {Object.entries(s.done).map(([k,t])=>{const m=/^w(\d+)d(\d+)$/.exec(k);return <div key={k} className="mini">✓ {m?_('sess.code',{w:m[1],d:m[2]}):k.toUpperCase()} — {dateTime(new Date(t).getTime())}</div>;})}
      <History log={log} days={s.a.days??SCHEDULE_DEFAULTS.days}/>
      <Goals log={log} prog={prog} setGoals={g=>setLog({...log,goals:g})}/>
      <TestHistory log={log} start={()=>setTesting(true)}/></>}
    {tab==='settings'&&<><h1>{_('set.h')}</h1>
      <h2>{_('set.theme')}</h2>
      <div className="tpick" role="radiogroup" aria-label={_('set.themeLabel')} onKeyDown={radioKeys}>{PREFS.map(t=><button key={t} role="radio" tabIndex={theme===t?0:-1} aria-checked={theme===t} className={theme===t?'on':''} onClick={()=>setTheme(t)}>{_(`theme.${t}` as Key)}</button>)}</div>
      <p className="tiny muted left">{_('theme.autoNote')}</p>
      <h2>{_('set.lang')}</h2>
      <div className="themes langsw" role="radiogroup" aria-label={_('set.langLabel')} onKeyDown={radioKeys}>{(LANGS as Lang[]).map(l=><button key={l} role="radio" tabIndex={lang===l?0:-1} aria-checked={lang===l} lang={l} className={lang===l?'on':''} onClick={()=>setLang(l)}>{l==='en'?'English':'Español'}</button>)}</div>
      <h2>{_('set.cues')}</h2>
      {sw(prefs.sound,_('set.sound'),()=>{ unlockAudio(); setPrefs({...prefs,sound:!prefs.sound}); },_('set.soundNote'))}
      {/* iPhone Safari has no vibration API: hide the switch there (beeps remain the cue) instead of showing a dead toggle. */}
      {canVibrate()&&sw(prefs.vibrate,_('set.vibrate'),()=>setPrefs({...prefs,vibrate:!prefs.vibrate}),_('set.vibrateNote'))}
      <p className="tiny muted left">{_('set.wake')}</p>
      <ProgSettings prog={prog} set={setProg} retest={place} barTest={barTest} level={s.a.level} goal={s.a.goal}/>
      <h2>{_('set.data')}</h2>
      <button className="ghost" onClick={()=>setAsk('progress')}>{_('set.reset')}</button>
      <button className="ghost" onClick={()=>up({stage:'quiz',step:0})}>{_('set.retake')}</button>
      <button className="ghost danger" onClick={()=>setAsk('all')}>{_('set.resetAll')}</button>
      <h2>{_('set.backup')}</h2>
      <p className="tiny muted left">{_('set.backupNote')}</p>
      <button className="ghost" onClick={exportBackup}>{_('set.export')}</button>
      <button className="ghost" onClick={()=>fileRef.current?.click()}>{_('set.import')}</button>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden aria-hidden="true" tabIndex={-1} onChange={e=>importFile(e.target.files?.[0])}/>
      {msg&&<p className="note" role="status">{msg}</p>}
      <OfflineDemos/>
      <div className="about"><b>{_('about.h')}</b><br/>{_('about.intro')}<br/><br/>{_('about.videos')}<ul className="srcs">{Object.values(ARMY_SOURCES).map(s => <li key={s.url}>{creditOrg(s.org,lang)}: <a href={s.url} target="_blank" rel="noopener noreferrer">{creditTitle(s.title)}</a> ({s.channel})</li>)}</ul>{_('about.credits')} {_('about.safety')}</div></>}
    <nav aria-label={_('nav.aria')}>{(['today','library','progress','settings'] as const).map(t=><button key={t} className={tab===t?'on':''} aria-current={tab===t?'page':undefined} onClick={()=>setTab(t)}><NavIcon k={t}/><span>{_(('nav.'+t) as Key)}</span></button>)}</nav>
  </main>}
  {info&&<Details ex={info} close={()=>setInfo(null)} back={playing?'back.workout':tab==='library'?'back.library':'back.plan'}/>}
  {stepInfo&&<StepDetails st={stepInfo} close={()=>setStepInfo(null)}/>}
  {ask&&<Confirm title={_('confirm.title')} body={_(ask==='all'?'reset.all.body':ask==='discard'?'discard.body':'reset.progress.body')} okLabel={ask==='discard'?_('discard.ok'):undefined} onCancel={()=>setAsk(null)} onConfirm={()=>{
    if(ask==='all'){ safeDel(KEY); safeDel(PROG_KEY); safeDel(SESSION_KEY); safeDel(LOG_KEY); location.reload(); return; }
    if(ask==='discard'){ saveSession(null); setAsk(null); return; }
    up({done:{}}); setAsk(null);
  }}/>}
  {pendingImport&&<Confirm title={_('imp.title')} body={_('imp.body',{date:date(Date.parse(pendingImport.exportedAt),{year:'numeric',month:'short',day:'numeric'})})} okLabel={_('imp.ok')} onCancel={()=>setPendingImport(null)} onConfirm={()=>{
    try{ applyBackup(localStorage,pendingImport.values); }catch{ setMsg(_('imp.err.read')); setPendingImport(null); return; }
    location.reload();
  }}/>}
  </>;
}

/** Lifetime history: totals, weekly streak, recent sessions and personal bests per ladder step. */
function History({log,days}:{log:Log;days:number}){
  const {t:_,date,dayTitle,ladderName,nameOf}=useI18n();
  const st=stats(log); const recent=log.sessions.slice(-10).reverse();
  const pbs=Object.entries(log.pbs).filter(([id])=>STEP_BY_ID[id]).sort(([a],[b])=>STEP_BY_ID[a].ladder.localeCompare(STEP_BY_ID[b].ladder)||STEP_BY_ID[a].index-STEP_BY_ID[b].index);
  return <section aria-labelledby="hist-h"><h2 id="hist-h">{_('hist.h')}</h2>
    <div className="stats"><div><small>{_('hist.total')}</small><b>{st.total}</b></div><div><small>{_('hist.streak')}</small><b>{st.streak}</b></div><div><small>{_('hist.thisWeek')}</small><b>{st.thisWeek} / {days}</b></div></div>
    <p className="tiny muted left">{_('hist.note',{best:st.best})}</p>
    {recent.length?<ul className="list small hlist">{recent.map((x,n)=>{const m=/^w(\d+)d(\d+)$/.exec(x.key);
      return <li key={n}><span>{date(Date.parse(x.date),{weekday:'short',day:'numeric',month:'short'})}</span><b>{x.title?dayTitle({title:x.title,ladders:x.lad}):m?_('sess.code',{w:m[1],d:m[2]}):''}</b><span className="muted">{x.min?`~${x.min} min`:''}</span></li>;})}</ul>
      :<p className="muted">{_('hist.none')}</p>}
    <h2>{_('pb.h')}</h2>
    {pbs.length?<ul className="list small">{pbs.map(([id,pb])=>{const st=STEP_BY_ID[id];
      return <li key={id}><span className="t"><b>{nameOf(id)}</b><small className="muted">{ladderName(st.ladder)} · {date(Date.parse(pb.date),{day:'numeric',month:'short'})}</small></span><span className="pill strength">{pb.v}{st.unit==='secs'?' s':''}</span></li>;})}</ul>
      :<p className="muted">{_('pb.none')}</p>}
  </section>;
}

/** Thin progress ring: --p is the filled share (0–1), drawn by CSS (see .ring in index.css). */
const ringP=(v:number,of:number)=>({'--p':String(Math.max(0,Math.min(1,of>0?v/of:0)))}) as React.CSSProperties;

const NAV_ICONS:Record<string,string>={today:'M5 3v18M5 4h12l-2 4 2 4H5',library:'M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z',progress:'M4 20V10M10 20V4M16 20v-8M22 20H2',settings:'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2'};
function NavIcon({k}:{k:string}){ return <svg className="navicon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d={NAV_ICONS[k]}/></svg>; }

const RATES:[Rating,Key,Key][]=[['easy','rate.easy','rate.easyD'],['right','rate.right','rate.rightD'],['hard','rate.hard','rate.hardD']];

/**
 * Workout player.
 * - Timers run on the wall clock (no drift when the phone locks) and pause while the how-to sheet or a dialog is open.
 * - Ladder reps start "not logged": tap − / + (starting from the target) or "Did N"; nothing is logged by just tapping through.
 * - Ladder holds use a count-up stopwatch, so you can log more than the target; the seconds can be corrected with − / +.
 * - Going back with Prev shows the value logged for that set, and re-logging changes only that set.
 * - Progress is saved after every step (drillplan.session.v1) so a reload can resume; Quit asks first.
 */
function Player({day,log,dayKey,initial,paused,close,info,prog,prefs,save}:{day:Day;log:Log;dayKey:string;initial:Session|null;paused:boolean;close:(ok:boolean,res?:LadderResults,moveUp?:LadderId[])=>void;info:(e:Ex)=>void;prog:ProgState;prefs:Prefs;save:(s:Session|null)=>void}){
  const {t:_,ex:exT,step:stepT,ladderName,dayTitle,upper}=useI18n();
  const phases=useMemo(()=>buildPhases(day),[day]);
  const sig=useMemo(()=>daySig(day),[day]);
  const [i,setI]=useState(()=>Math.min(initial?.i??0,phases.length)); const ph:Phase|undefined=phases[i];
  const [res,setRes]=useState<Logs>(()=>initial?.res??{});
  const [ask,setAsk]=useState<LadderId|null>(()=>initial?.ask??null);
  const [mv,setMv]=useState<LadderId[]>(()=>initial?.mv??[]);
  const [userPaused,setUserPaused]=useState(!!initial); // a resumed workout waits for you to press Resume
  const [clock,setClock]=useState<Clock>(clockZero);
  const [holding,setHolding]=useState(false);
  const lad0=ph?.kind==='work'?ph.item.ladder:undefined;
  const [draft,setDraft]=useState<number|null>(()=>lad0&&ph?valueAt(initial?.res??{},lad0,ph.set):null);
  const [note,setNote]=useState('');
  const [quit,setQuit]=useState(false);
  const [now,setNow]=useState(()=>Date.now());
  const cued=useRef<{i:number;last:number;hit:boolean}>({i:-1,last:-1,hit:false});
  useWakeLock(true);
  const lad=lad0;
  const isHold=!!(lad&&ph?.kind==='work'&&ph.item.secs!=null);
  const isReps=!!(lad&&ph?.kind==='work'&&ph.item.reps!=null);
  const dur=ph&&!isHold?(ph.kind==='rest'?ph.item.rest:ph.item.secs??0):0;
  const blocked=paused||!!ask||quit;
  const running=!!ph&&!blocked&&(isHold?holding:dur>0&&!userPaused);
  useEffect(()=>{ setClock(c=>running?clockStart(c):clockStop(c)); },[running,i]);
  useEffect(()=>{ if(!running) return; const h=setInterval(()=>setNow(Date.now()),200); return()=>clearInterval(h); },[running]);
  // Save after every step so a reload (or a phone that kills the tab) can resume here.
  useEffect(()=>{ save({v:1,key:dayKey,sig,i,res,mv,ask,savedAt:new Date().toISOString()}); },[i,res,mv,ask]); // eslint-disable-line react-hooks/exhaustive-deps
  const go=(n:number)=>{ const p=phases[n]; const l=p?.kind==='work'?p.item.ladder:undefined;
    setI(n); setClock(clockZero()); setHolding(false); setNote(''); setNow(Date.now()); setDraft(l&&p?valueAt(res,l,p.set):null); };
  /** Leave a work phase: ladder sets log the reps (or seconds held); after the last set ask for a rating. */
  const finishSet=(v:number|null)=>{
    if(!ph||!lad) return go(i+1);
    const r2=logSet(res,lad,ph.set,v); setRes(r2);
    if(ph.set===ph.item.sets&&logged(r2[lad]).length){ setAsk(lad); setHolding(false); setClock(clockZero()); return; }
    go(i+1);
  };
  const complete=()=>{
    setNote('');
    if(isReps){ if(draft==null) return; finishSet(draft); return; }
    if(isHold){
      const v=holding?secsUp(clock):draft; if(v==null) return;
      // A hold under 3 s (Stop tapped right away) is not counted, so it can't register as a miss.
      if(v<3){ setNote(_('pl.skipped',{n:ph!.set})); finishSet(null); return; }
      finishSet(v); return;
    }
    go(i+1);
  };
  // Countdown end and cues (last 3 s, end; target reached on a hold).
  const left=dur?secsLeft(dur,clock,now):0; const upS=isHold?secsUp(clock,now):0;
  useEffect(()=>{
    if(!running||!ph) return;
    if(cued.current.i!==i) cued.current={i,last:-1,hit:false};
    if(isHold){ if(!cued.current.hit&&upS>=(ph.item.secs??0)){ cued.current.hit=true; cue(prefs,'target'); } return; }
    if(left<=3&&left>0&&cued.current.last!==left){ cued.current.last=left; cue(prefs,'tick'); }
    if(left<=0){ cue(prefs,'end'); complete(); }
  },[now,running]); // eslint-disable-line react-hooks/exhaustive-deps
  if(!ph){
    const rows=day.items.filter(it=>it.ladder&&logged(res[it.ladder]).length);
    const sets=rows.reduce((n,it)=>n+logged(res[it.ladder!]).length,0);
    const reps=rows.filter(it=>!it.secs).reduce((n,it)=>n+logged(res[it.ladder!]).reduce((a,b)=>a+b,0),0);
    const pbN=rows.filter(it=>beats(log,it.ex.id,Math.max(0,...logged(res[it.ladder!])))).length;
    return <main className="card center fin hasbar"><div className="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.5L19 7.5"/></svg></div><h1>{_('fin.h')}</h1><p className="muted">{_('fin.sub',{title:dayTitle(day),w:day.week,d:day.day})}</p>
      <dl className="statlist"><div><dt>{_('fin.drills')}</dt><dd>{day.items.length}</dd></div>
        {rows.length>0&&<><div><dt>{_('fin.sets')}</dt><dd>{sets}</dd></div>{reps>0&&<div><dt>{_('fin.reps')}</dt><dd>{reps}</dd></div>}<div><dt>{_('fin.pbs')}</dt><dd>{pbN}</dd></div></>}</dl>
      {rows.length>0&&<><h2 className="lh">{_('fin.ladders')}</h2><div className="summary">{rows.map(it=>{const l=it.ladder!; const r=res[l]!; const steps=stepsOf(l,prog.advancedHinge); const lp=prog.ladders[l]; const nxt=lp&&steps[lp.stepIndex+1];
        return <div key={l} className="mini"><div className="srow"><span className="t"><b>{exT(it.ex).name}</b><small className="muted">{ladderName(l)} · {_(RATES.find(x=>x[0]===r.rating)?.[1]??'rate.right')}</small>{beats(log,it.ex.id,Math.max(0,...logged(r)))&&<span className="pbnew">{_('pb.new')}</span>}</span><span className="sv"><b>{logged(r).join(' / ')}{it.secs?' s':''}</b></span></div>
          {r.rating==='easy'&&nxt&&!day.deload&&<label className="mvup"><input type="checkbox" checked={mv.includes(l)} onChange={e=>setMv(e.target.checked?[...mv,l]:mv.filter(x=>x!==l))}/> <span>{_('fin.move',{name:'\u0000'}).split('\u0000').flatMap((part,n)=>n?[<b key="b">{stepT(nxt).name}</b>,part]:[part])}</span></label>}</div>;})}</div></>}
      <div className="actionbar"><button className="cta" onClick={()=>close(true,toResults(res),mv)}>{_('fin.log')}</button></div></main>;
  }
  const ex=ph.item.ex; const exTx=exT(ex); const nextEx=phases.slice(i+1).find(p=>p.kind==='work');
  const step=lad?prog.ladders[lad]:undefined; const nSteps=lad?stepsOf(lad,prog.advancedHinge).length:0;
  const quitDlg=quit&&<Confirm title={_('quit.title')} body={_('quit.body')} okLabel={_('quit.ok')} onCancel={()=>setQuit(false)} onConfirm={()=>{setQuit(false);close(false);}}/>;
  if(ask){ const it=day.items.find(x=>x.ladder===ask)!; return <main className="card player rate">
    <div className="row"><button className="link" onClick={()=>setAsk(null)}>{_('back')}</button><span /></div>
    <small className="muted">{_('rate.hdr',{name:upper(ladderName(ask))})}</small><h1>{_('rate.q',{name:exT(it.ex).name})}</h1>
    <p className="muted">{_('rate.logged',{reps:logged(res[ask]).join(' / '),u:it.secs?' s':''})}</p>
    <div className="opts">{RATES.map(([k,l,d])=><button key={k} className="opt" onClick={()=>{setRes({...res,[ask]:{...res[ask]!,rating:k}});setAsk(null);go(i+1);}}><b>{_(l)}</b><span className="muted">{_(d)}</span></button>)}</div>
  </main>; }
  const target=ph.item.reps??ph.item.secs??0;
  const bump=(d:number)=>setDraft(v=>Math.max(0,(v??target)+d));
  const shownHold=holding?upS:draft;
  const canLog=isReps?draft!=null:isHold?(holding||draft!=null):true;
  return <main className={'card player '+ph.kind}>
    <div className="row"><button className="link" onClick={()=>setQuit(true)}>{_('pl.quit')}</button><span className="muted">{Math.round(i/phases.length*100)}%</span></div>
    <div className="progress"><div style={{width:`${i/phases.length*100}%`}}/></div>
    <small className="muted">{ph.kind==='rest'?_('pl.rest'):_('pl.set',{n:ph.set,m:ph.item.sets})}{day.deload?` · ${_('pl.deload')}`:''} · {upper(exTx.source)}</small>
    <h1>{ph.kind==='rest'?_('pl.recover'):exTx.name}</h1>
    {lad&&step&&ph.kind==='work'&&<div className="rung"><span>{_('pl.step',{a:step.stepIndex+1,b:nSteps})}</span><div className="progress"><div style={{width:`${(step.stepIndex+1)/nSteps*100}%`}}/></div><span className="muted">{_('pl.rungInfo',{lo:ph.item.lo??'',hi:ph.item.hi??'',u:ph.item.secs?' s':'',side:ph.item.perSide?_('side.per'):'',n:step.streakTop})}</span></div>}
    {(()=>{const shown=ph.kind==='rest'?nextEx?.item.ex:ex; return shown&&<><Demo key={shown.id} id={shown.id} name={exT(shown).name}/>{ph.kind==='rest'&&<p className="demo-label">{_('pl.upnext',{name:exT(shown).name})}</p>}</>;})()}
    {isReps?<><div className="replog" aria-label={_('pl.repsDone')}>
      <button className="ghost" aria-label={_('pl.less')} onClick={()=>bump(-1)}>−</button>
      <div key={i} className={'ring'+(draft==null?' empty':'')} style={ringP(draft??0,target)} aria-live="polite"><b>{draft??'–'}</b><small>{_('pl.repsTarget',{u:_(ph.item.perSide?'pl.repsSide':'pl.reps'),n:target})}</small>{draft==null&&<small className="hint">{_('pl.notLogged')}</small>}</div>
      <button className="ghost" aria-label={_('pl.more')} onClick={()=>bump(1)}>+</button></div>
      <div className="logtools"><button className="chip" aria-label={_('pl.didTargetAria',{n:target})} onClick={()=>setDraft(target)}>{_('pl.didTarget',{n:target})}</button><button className="link" onClick={()=>finishSet(null)}>{_('pl.skipSet')}</button></div></>
    :isHold?<><div className="replog" aria-label={_('pl.secsDone')}>
      <button className="ghost" aria-label={_('pl.lessSec')} disabled={holding} onClick={()=>bump(-1)}>−</button>
      <div key={i} className={'ring'+(holding?' live':shownHold==null?' empty':'')} style={ringP(shownHold??0,target)} aria-live="off"><b>{shownHold??'–'}</b><small>{_('pl.holdTarget',{n:target})}</small>{!holding&&draft==null&&<small className="hint">{_('pl.notLogged')}</small>}</div>
      <button className="ghost" aria-label={_('pl.moreSec')} disabled={holding} onClick={()=>bump(1)}>+</button></div>
      <div className="logtools"><button className="chip" onClick={()=>{ if(holding){ setDraft(secsUp(clock)); setHolding(false); setClock(clockZero()); } else { unlockAudio(); setClock(clockZero()); setDraft(null); setHolding(true); } }}>{holding?_('pl.holdStop'):draft!=null?_('pl.holdAgain'):_('pl.holdStart')}</button><button className="link" onClick={()=>finishSet(null)}>{_('pl.skipSet')}</button></div>
      {holding&&upS>=target&&<p className="note" role="status">{_('pl.holdHit')}</p>}</>
    :<div key={i} className={'ring'+(dur>0?' live':'')} style={ringP(left,dur)}>{ph.kind==='work'&&ph.item.reps?<><b>{ph.item.reps}</b><small>{_('pl.reps')}</small></>:<><b>{left}</b><small>{_('pl.sec')}</small></>}</div>}
    {note&&<p className="note" role="status">{note}</p>}
    {ph.kind==='work'&&<p className="how">{exTx.how}</p>}
    {ph.kind==='rest'&&nextEx&&<p className="muted">{_('pl.next')} <b>{exT(nextEx.item.ex).name}</b></p>}
    <div className="actionbar playerbar"><div className="ctrls">
      <button className="ghost" disabled={!i} onClick={()=>go(i-1)}>{_('pl.prev')}</button>
      {dur>0&&<button className="ghost" onClick={()=>{unlockAudio();setUserPaused(!userPaused);}}>{_(userPaused?'pl.resume':'pl.pause')}</button>}
      <button className="cta" disabled={!canLog} onClick={complete}>{ph.kind==='work'&&ph.item.reps?_(lad?'pl.logset':'pl.done'):_(lad&&ph.kind==='work'?'pl.logset':'pl.skip')}</button></div></div>
    <ul className="list small">{day.items.map((it,n)=><li key={n} className={it===ph.item?'cur':''}><button className="rowbtn" onClick={()=>info(it.ex)}><b>{exT(it.ex).name}</b></button><span className="muted">{it.sets}×{it.reps?it.reps:_('item.secs',{n:it.secs??0})}</span></li>)}</ul>
    {quitDlg}
  </main>;
}

function Details({ex,close,back}:{ex:Ex;close:()=>void;back:Key}){
  const {t:_,ex:exT,cat,upper}=useI18n(); const x=exT(ex);
  const box=useRef<HTMLDivElement>(null);
  useFocusTrap(box,close); // Tab stays inside the sheet, Escape closes it, focus returns to the drill you tapped
  return <div className="sheet" role="dialog" aria-modal="true" aria-label={_('det.aria',{name:x.name})} ref={box}>
    <div className="row"><button className="link" onClick={close} autoFocus>‹ {_(back)}</button><span className={'pill '+ex.cat}>{cat(ex.cat)}</span></div>
    <small className="muted kicker">{_('det.kicker')}</small><h1>{x.name}</h1>
    <small className="muted">{upper(x.source)}</small>
    <Demo key={ex.id} id={ex.id} name={x.name}/>
    <p className="how">{x.how}</p>
    {ex.cat==='strength'?null:<p className="muted">{_('det.works',{focus:ex.focus.map(f=>_(('focus.'+f) as Key).toLowerCase()).join(', '),l:ex.level})}</p>}
    <div className="actionbar sheetbar"><button className="cta" onClick={close}>{_(back)}</button></div>
  </div>;
}

/** Read-only how-to sheet for one progression step (opened from the Library). Nothing here reads or writes ladder state. */
function StepDetails({st,close}:{st:Step;close:()=>void}){
  const {t:_,step:stepT,ladderName,upper}=useI18n(); const x=stepT(st); const meta=STEP_BY_ID[st.id]; const lad=ladderName(meta.ladder); const n=LADDERS[meta.ladder].steps.length;
  const box=useRef<HTMLDivElement>(null);
  useFocusTrap(box,close);
  return <div className="sheet" role="dialog" aria-modal="true" aria-label={_('det.aria',{name:x.name})} ref={box}>
    <div className="row"><button className="link" onClick={close} autoFocus>‹ {_('back.library')}</button><span className="pill strength">{lad}</span></div>
    <small className="muted kicker">{upper(_('det.stepKicker',{ladder:lad}))}</small><h1>{x.name}</h1>
    <small className="muted">{_('det.stepOf',{i:meta.index+1,n,ladder:lad.toLowerCase()})}</small>
    <Demo key={st.id} id={st.id} name={x.name}/>
    <p className="how">{x.how}</p>
    <div className="actionbar sheetbar"><button className="cta" onClick={close}>{_('back.library')}</button></div>
  </div>;
}
