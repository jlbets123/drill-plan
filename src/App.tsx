import { ARMY_SOURCES } from './demos';
import { useEffect, useMemo, useState } from 'react';
import { Answers, Day, Item, SCHEDULE_DEFAULTS, generate, progDay } from './plan';
import { EXAMPLES, MEAS_KEYS, RANGES, bmiOf, convertUnits, hasWeights, measError, quizMeasuresOk, sanitizeMeasures } from './measures';
import { Confirm } from './Confirm';
import { PROG_KEY, ProgState, Rating, Results as LadderResults, applyWorkout, gapDays, loadProg } from './progression';
import { LadderId, stepsOf } from './ladders';
import { LadderList, Placement, ProgSettings } from './Prog';
import { Ex, LIB, LEGACY_IDS } from './data';
import { Demo } from './Demo';
import { SWATCH, THEMES, ThemePref, useTheme } from './theme';
import { Key, LANGS, Lang } from './i18n';
import { useI18n } from './useI18n';
import { LogoFull, LogoLockup } from './Logo';

/** Tiny EN | ES toggle shown in the top-right corner during onboarding (after a reset Settings is out of reach). */
function LangMini(){
  const {lang,setLang,t:_}=useI18n();
  return <div className="langmini" role="radiogroup" aria-label={_('set.langLabel')}>{LANGS.map(l=>
    <button key={l} type="button" role="radio" aria-checked={lang===l} lang={l} aria-label={l==='en'?'English':'Español'} className={lang===l?'on':''} onClick={()=>setLang(l)}>{l.toUpperCase()}</button>)}</div>;
}

type Stage = 'quiz'|'results'|'app';
interface State { stage:Stage; step:number; a:Answers; done:Record<string,string>; }
const skipDefaults:Partial<Answers>={goal:'fit',gender:'male',age:'30-39',body:'average',level:'intermediate',place:'home',...SCHEDULE_DEFAULTS,focus:['core','chest','legs']};
const def:Answers={goal:'',gender:'',age:'',body:'',level:'',place:'',days:null,minutes:null,focus:[],units:'imperial',height:null,weight:null,target:null};
const KEY='drillplan.v2';
const load=():State=>{ try{ const s=localStorage.getItem(KEY); if(s){ const p=JSON.parse(s,(_k,v)=>typeof v==='string'&&Object.prototype.hasOwnProperty.call(LEGACY_IDS,v)?LEGACY_IDS[v]:v); if(p&&p.a) p.a=sanitizeMeasures({...def,...p.a}); return p;}}catch{/* ignore */} return {stage:'quiz',step:0,a:def,done:{}}; };
const key=(d:Day)=>`w${d.week}d${d.day}`;

/** Quiz questions. Titles and labels are i18n keys (labels not starting with `q.`/`focus.` are shown as-is); the stored option values never change. */
const Q:{k:keyof Answers;t:Key;sub?:Key;opts?:[string,string,string?][];multi?:boolean}[]=[
 {k:'goal',t:'q.goal.t',opts:[['build','q.goal.build','💪'],['lose','q.goal.lose','🔥'],['fit','q.goal.fit','🎖️']]},
 {k:'gender',t:'q.gender.t',opts:[['male','q.gender.male','♂'],['female','q.gender.female','♀']]},
 {k:'age',t:'q.age.t',opts:[['18-29','18–29'],['30-39','30–39'],['40-49','40–49'],['50+','50+']]},
 {k:'body',t:'q.body.t',opts:[['slim','q.body.slim'],['average','q.body.average'],['heavy','q.body.heavy'],['athletic','q.body.athletic']]},
 {k:'level',t:'q.level.t',sub:'q.level.sub',opts:[['beginner','q.level.beginner','q.level.beginner.sub'],['intermediate','q.level.intermediate','q.level.intermediate.sub'],['advanced','q.level.advanced','q.level.advanced.sub']]},
 {k:'place',t:'q.place.t',sub:'q.place.sub',opts:[['home','q.place.home'],['barracks','q.place.barracks'],['outdoors','q.place.outdoors']]},
 {k:'days',t:'q.days.t',opts:[['2','2'],['3','3'],['4','4'],['5','5']]},
 {k:'minutes',t:'q.minutes.t',opts:[['15','15'],['20','20'],['30','30'],['45','45']]},
 {k:'focus',t:'q.focus.t',sub:'q.focus.sub',multi:true,opts:[['chest','focus.chest'],['arms','focus.arms'],['back','focus.back'],['core','focus.core'],['legs','focus.legs'],['cardio','focus.cardio']]},
 {k:'height',t:'q.height.t'},
];
const isKey=(x:string)=>x.startsWith('q.')||x.startsWith('focus.');

export default function App(){
  const [s,setS]=useState<State>(load);
  useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(s));},[s]);
  // Progression mode keeps its own key and never rewrites drillplan.v2.
  const [prog,setProg]=useState<ProgState>(()=>loadProg(localStorage.getItem(PROG_KEY)));
  useEffect(()=>{ if(prog.enabled||prog.placement) localStorage.setItem(PROG_KEY,JSON.stringify(prog)); else localStorage.removeItem(PROG_KEY); },[prog]);
  const [placing,setPlacing]=useState(false);
  // Unanswered days/minutes (new quiz) fall back to the skip defaults so a plan is always well-formed.
  const plan=useMemo(()=>generate(s.a),[s.a]);
  const up=(p:Partial<State>)=>setS(x=>({...x,...p}));
  const welcome=s.stage==='quiz'&&s.step===0&&!placing;
  return <div className={'shell'+(welcome?' welcome':'')}>
    {s.stage!=='app'&&!placing&&<LangMini/>}
    <header><LogoLockup/></header>
    {s.stage==='quiz'&&<Quiz s={s} up={up}/>}
    {placing?<Placement prog={prog} level={s.a.level} goal={s.a.goal} cancel={()=>setPlacing(false)} done={p=>{setProg(p);setPlacing(false);up({stage:'app'});}}/>:<>
    {s.stage==='results'&&<Results a={s.a} plan={plan} next={()=>up({stage:'app'})} prog={()=>setPlacing(true)}/>}
    {s.stage==='app'&&<AppArea s={s} plan={plan} up={up} prog={prog} setProg={setProg} place={()=>setPlacing(true)}/>}</>}
  </div>;
}

function Quiz({s,up}:{s:State;up:(p:Partial<State>)=>void}){
  const {t:_,tn}=useI18n();
  const q=Q[s.step]; const a=s.a;
  const set=(p:Partial<Answers>)=>up({a:{...a,...p}});
  const next=()=> s.step<Q.length-1?up({step:s.step+1}):up({stage:'results'});
  const val=a[q.k];
  return <main className="card">
    {!s.step&&<LogoFull/>}
    <div className="progress"><div style={{width:`${(s.step+1)/Q.length*100}%`}}/></div>
    <div className="row muted"><button className="link" disabled={!s.step} onClick={()=>up({step:s.step-1})}>{_('back')}</button><span>{s.step+1}/{Q.length}</span><button className="link" onClick={()=>up({a:{...def,...skipDefaults},stage:'app'})}>{_('quiz.skip')}</button></div>
    <h1>{_(q.t)}</h1>{q.sub&&<p className="muted">{_(q.sub)}</p>}
    {q.opts&&<div className="opts">{q.opts.map(([v,l,e])=>{
      const on=q.multi?a.focus.includes(v):String(val)===v;
      return <button key={v} className={'opt'+(on?' on':'')} onClick={()=>{
        if(q.multi) set({focus:on?a.focus.filter(f=>f!==v):[...a.focus,v]});
        else { set({[q.k]:q.k==='days'||q.k==='minutes'?Number(v):v} as Partial<Answers>); setTimeout(()=>up({step:s.step+1}),150); }
      }}><b>{q.k==='days'?tn('n.days',Number(v)):q.k==='minutes'?_('n.min',{n:v}):isKey(l)?_(l as Key):l}</b>{e&&<span className="muted">{isKey(e)?_(e as Key):e}</span>}</button>;})}</div>}
    {q.multi&&<button className="cta" disabled={!a.focus.length} onClick={next}>{_('cont')}</button>}
    {q.k==='height'&&<div className="meas">
      <div className="toggle">{(['imperial','metric'] as const).map(u=><button key={u} className={a.units===u?'on':''} onClick={()=>set(convertUnits(a,u))}>{u==='imperial'?'ft / lb':'cm / kg'}</button>)}</div>
      <p className="tiny muted measnote">{_('meas.optional')}</p>
      {MEAS_KEYS.map(k=>{
        const unit=_(`u.${k==='height'?'height':'weight'}.${a.units==='metric'?'metric':'imperial'}` as Key);
        const [lo,hi]=RANGES[a.units][k]; const bad=measError(k,a[k],a.units); const id=`meas-${k}`;
        return <div className="measfield" key={k}>
          <label htmlFor={id}>{_(`m.${k}.${a.units==='metric'?(k==='height'?'cm':'kg'):(k==='height'?'in':'lb')}` as Key)}</label>
          <div className={'measinput'+(bad?' bad':'')}>
            <input id={id} type="number" inputMode="decimal" min={lo} max={hi} step="any" value={a[k]??''} placeholder={_('meas.eg',{n:EXAMPLES[a.units][k],u:unit})}
              aria-invalid={bad||undefined} aria-describedby={bad?`${id}-err`:undefined}
              onChange={e=>{const v=e.target.value.trim();const n=v===''?null:Number(v);set({[k]:n==null||Number.isFinite(n)?n:null} as Partial<Answers>);}}/>
          </div>
          {bad&&<p className="err" id={`${id}-err`} role="alert">{_('meas.range',{lo,hi,u:unit})}</p>}
        </div>;})}
      <button className="cta" disabled={!quizMeasuresOk(a)} onClick={next}>{_('quiz.build')}</button></div>}
  </main>;
}

function Results({a,plan,next,prog}:{a:Answers;plan:Day[];next:()=>void;prog:()=>void}){
  const {t:_,date,num,ex,dayTitle}=useI18n();
  const b=bmiOf(a); const cat=b==null?'':_(b<18.5?'res.under':b<25?'res.healthy':b<30?'res.over':'res.obese');
  const u=a.units==='metric'?'kg':'lb'; const chart=hasWeights(a); const w0=a.weight??0, t0=a.target??0;
  const diff=t0-w0;
  const weeks=Math.max(4,Math.round(Math.abs(diff)/(a.units==='metric'?0.5:1.1)));
  const pts=Array.from({length:7},(_,i)=>w0+diff*(1-Math.pow(1-i/6,1.6)));
  const lo=Math.min(...pts)-2,hi=Math.max(...pts)+2;
  const P=pts.map((v,i)=>[20+i*43,110-((v-lo)/(hi-lo||1))*90]);
  const end=date(Date.now()+weeks*7*864e5,{month:'short',day:'numeric'});
  return <main className="card">
    <h1>{_('res.h')}</h1>
    <div className="stats">{b!=null&&<div><small>{_('res.bmi')}</small><b>{num(b,1)}</b><span className="muted">{cat}</span></div>}<div><small>{_('res.level')}</small><b>{_(('lvl.'+a.level) as Key)}</b></div><div><small>{_('res.schedule')}</small><b>{a.days??3}×{a.minutes??20}′</b></div></div>
    <p>{_('res.goal')} <b>{_(a.goal==='build'?'goal.build':a.goal==='lose'?'goal.lose':'goal.fit')}</b>{chart&&<> {_('res.reach')} <b>{a.target} {u}</b> {_('res.by')} <b>{end}</b></>}.</p>
    {chart&&<svg viewBox="0 0 300 130" className="chart"><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" className="chart-grad" stopOpacity=".5"/><stop offset="1" className="chart-grad" stopOpacity="0"/></linearGradient></defs>
      <path d={`M${P.map(p=>p.join(',')).join(' L')} L278,120 L20,120Z`} fill="url(#g)"/>
      <polyline points={P.map(p=>p.join(',')).join(' ')} fill="none" className="chart-line" strokeWidth="3"/>
      <circle cx={P[0][0]} cy={P[0][1]} r="5" className="chart-start"/><circle cx={P[6][0]} cy={P[6][1]} r="6" className="chart-end"/>
      <text x="20" y="128" className="ax">{_('chart.now',{w:w0,u})}</text><text x="280" y="128" textAnchor="end" className="ax">{end} · {a.target}{u}</text></svg>}
    <h2>{_('res.preview')}</h2>
    {[1,2,3,4].map(w=><details key={w} open={w===1}><summary>{_('res.week',{w})}</summary>{plan.filter(d=>d.week===w).map(d=><div key={d.day} className="mini"><b>{_('res.day',{d:d.day,title:dayTitle(d)})}</b><span className="muted"> {d.items.filter(i=>i.ex.cat!=='prep'&&i.ex.cat!=='recovery').map(i=>ex(i.ex).name).join(' · ')}</span></div>)}</details>)}
    <div className="offer"><b>{_('offer.b')}</b><p className="muted">{_('offer.p')}</p>
      <button className="ghost" onClick={prog}>{_('offer.btn')}</button></div>
    <button className="cta sticky" onClick={next}>{_('res.start')}</button>
  </main>;
}

function AppArea({s,plan,up,prog,setProg,place}:{s:State;plan:Day[];up:(p:Partial<State>)=>void;prog:ProgState;setProg:(p:ProgState)=>void;place:()=>void}){
  const [tab,setTab]=useState<'today'|'library'|'progress'|'settings'>('today');
  const [info,setInfo]=useState<Ex|null>(null);
  const [theme,setTheme]=useTheme();
  const [askReset,setAskReset]=useState<null|'progress'|'all'>(null);
  const {t:_,tn,lang,setLang,ex:exT,cat,dayTitle,dateTime}=useI18n();
  const [playing,setPlaying]=useState<Day|null>(null);
  const base=plan.find(d=>!s.done[key(d)]);
  const progOn=prog.enabled&&Object.keys(prog.ladders).length>0;
  const today=base&&progOn?progDay(base,prog,s.a):base;
  const gap=progOn?gapDays(prog):null;
  // The drill detail sheet is rendered next to the player (not instead of it), so tapping a drill in the
  // player's list opens it right away and closing it returns to the same set. Leaving the player closes the sheet.
  const leave=(ok:boolean,res?:LadderResults,mv?:LadderId[])=>{ if(ok&&playing){ up({done:{...s.done,[key(playing)]:new Date().toISOString()}}); if(res&&progOn) setProg(applyWorkout(prog,playing.items,res,mv??[],s.a.goal)); } setPlaying(null); setInfo(null); };
  return <>
  {playing?<Player day={playing} info={setInfo} prog={prog} close={leave}/>:<main className="card app">
    {tab==='today'&&(today?<>
      <small className="muted">{_('today.week',{w:today.week,d:today.day})}</small><h1>{dayTitle(today)}</h1>
      <p className="muted">{_('today.meta',{drills:tn('today.drills',today.items.length),m:s.a.minutes??20,eq:_(progOn&&prog.pullupBar?'eq.bar':'eq.none')})}</p>
      {gap!=null&&gap>14&&<p className="note">{tn('today.gap',gap)}</p>}
      <button className="cta" onClick={()=>setPlaying(today)}>{_('today.start')}</button>
      <ol className="list">{today.items.map((i,n)=><li key={n}><button className="rowbtn" onClick={()=>setInfo(i.ex)} aria-label={_('show.demo',{name:exT(i.ex).name})}><span className={'pill '+i.ex.cat}>{cat(i.ex.cat)}</span><b>{exT(i.ex).name}</b><span className="muted">{i.sets}× {i.reps?(i.perSide?_('item.repsSide',{n:i.reps}):_('item.reps',{n:i.reps})):_('item.secs',{n:i.secs??0})} ›</span></button></li>)}</ol>
      <p className="tiny muted">{_('today.tap')}</p>
    </>:<><h1>{_('today.done.h')}</h1><p>{_('today.done.p',{n:plan.length})}</p></>)}
    {tab==='library'&&<><h1>{_('lib.h')}</h1><p className="muted">{_('lib.p',{n:LIB.length})}</p>
      <ul className="list">{LIB.map(e=><li key={e.id}><button className="rowbtn libitem" onClick={()=>setInfo(e)}><Demo id={e.id} name={exT(e).name} thumb/><span className="t"><b>{exT(e).name}</b><small>{exT(e).source}</small></span><span className="muted">›</span></button></li>)}</ul></>}
    {tab==='progress'&&<><h1>{_('prog.h')}</h1>
      {progOn&&<><h2>{_('prog.ladders')}</h2><LadderList prog={prog} goal={s.a.goal}/><h2>{_('prog.sessions')}</h2></>}<p>{_('prog.count',{a:Object.keys(s.done).length,b:plan.length})}</p>
      <div className="progress"><div style={{width:`${Object.keys(s.done).length/plan.length*100}%`}}/></div>
      <div className="cal">{plan.map(d=><div key={key(d)} className={'cell'+(s.done[key(d)]?' done':'')+(d===today?' next':'')}><small>{_('cal.w')}{d.week}</small>{_('cal.d')}{d.day}</div>)}</div>
      {Object.entries(s.done).map(([k,t])=>{const m=/^w(\d+)d(\d+)$/.exec(k);return <div key={k} className="mini">✓ {m?_('sess.code',{w:m[1],d:m[2]}):k.toUpperCase()} — {dateTime(new Date(t).getTime())}</div>;})}</>}
    {tab==='settings'&&<><h1>{_('set.h')}</h1>
      <h2>{_('set.theme')}</h2>
      <div className="tpick" role="radiogroup" aria-label={_('set.themeLabel')}>{([...THEMES,'system'] as ThemePref[]).map(t=><button key={t} role="radio" aria-checked={theme===t} className={theme===t?'on':''} onClick={()=>setTheme(t)}><span className={'sw'+(t==='system'?' sys':'')} aria-hidden="true">{t==='system'?<><i style={{background:SWATCH.white[0]}}/><i style={{background:SWATCH.dark[0]}}/></>:SWATCH[t].map((c,i)=><i key={i} style={{background:c}}/>)}</span><span>{_(('theme.'+t) as 'theme.white')}</span></button>)}</div>
      <h2>{_('set.lang')}</h2>
      <div className="themes langsw" role="radiogroup" aria-label={_('set.langLabel')}>{(LANGS as Lang[]).map(l=><button key={l} role="radio" aria-checked={lang===l} lang={l} className={lang===l?'on':''} onClick={()=>setLang(l)}>{l==='en'?'English':'Español'}</button>)}</div>
      <ProgSettings prog={prog} set={setProg} retest={place} level={s.a.level} goal={s.a.goal}/>
      <h2>{_('set.data')}</h2>
      <button className="ghost" onClick={()=>setAskReset('progress')}>{_('set.reset')}</button>
      <button className="ghost" onClick={()=>up({stage:'quiz',step:0})}>{_('set.retake')}</button>
      <button className="ghost danger" onClick={()=>setAskReset('all')}>{_('set.resetAll')}</button>
      <div className="about"><b>{_('about.h')}</b><br/>{_('about.intro')}<br/><br/><b>Video demos</b> are short silent clips, cropped and shortened. Most are cut from official U.S. Army and U.S. Marine Corps demonstration videos (the Marine clips are Marine Corps Force Fitness videos listed on DVIDS), which as works of the U.S. Government are public domain (17 U.S.C. §105). Burpee and Squat Thrust come from Wikimedia Commons under CC BY-SA, and Flutter Kicks from an Army National Guard "Guard Your Health" video found on YouTube:<ul className="srcs">{Object.values(ARMY_SOURCES).map(s => <li key={s.url}>{s.org}: <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> ({s.channel})</li>)}</ul>The two CC BY-SA clips stay under CC BY-SA 4.0 / 3.0. Progression steps: Shrimp Squat is cut from "Basic single leg squat.webm" by RickyBennison (Wikimedia Commons, CC BY-SA 4.0, cropped and shortened; the clip stays under CC BY-SA 4.0). Photo pairs (One-Arm Push-Up, Inverted Row, Sliding Leg Curl, Nordic Curl) are from free-exercise-db, released into the public domain under the Unlicense. Steps with no free footage use Drill Plan's own drawings. The appearance of U.S. Department of Defense (DoD) visual information does not imply or constitute DoD endorsement. Drill Plan is not affiliated with the U.S. Army or the U.S. Marine Corps. {_('about.safety')}</div></>}
    <nav>{(['today','library','progress','settings'] as const).map(t=><button key={t} className={tab===t?'on':''} onClick={()=>setTab(t)}>{_(('nav.'+t) as Key)}</button>)}</nav>
  </main>}
  {info&&<Details ex={info} close={()=>setInfo(null)} back={playing?'back.workout':tab==='library'?'back.library':'back.plan'}/>}
  {askReset&&<Confirm title={_('confirm.title')} body={_(askReset==='all'?'reset.all.body':'reset.progress.body')} onCancel={()=>setAskReset(null)} onConfirm={()=>{
    if(askReset==='all'){ localStorage.removeItem(KEY); localStorage.removeItem(PROG_KEY); location.reload(); return; }
    up({done:{}}); setAskReset(null);
  }}/>}
  </>;
}


type Phase={item:Item;set:number;kind:'work'|'rest'};
const RATES:[Rating,Key,Key][]=[['easy','rate.easy','rate.easyD'],['right','rate.right','rate.rightD'],['hard','rate.hard','rate.hardD']];
function Player({day,close,info,prog}:{day:Day;close:(ok:boolean,res?:LadderResults,moveUp?:LadderId[])=>void;info:(e:Ex)=>void;prog:ProgState}){
  const {t:_,ex:exT,step:stepT,ladderName,dayTitle,upper}=useI18n();
  const phases=useMemo(()=>{const p:Phase[]=[];day.items.forEach(item=>{for(let k=1;k<=item.sets;k++){p.push({item,set:k,kind:'work'});p.push({item,set:k,kind:'rest'});}});return p;},[day]);
  const [i,setI]=useState(0); const ph=phases[i];
  const dur=ph?(ph.kind==='rest'?ph.item.rest:ph.item.secs??0):0;
  // The countdown is keyed to its phase so a stale 0 from the previous phase never skips the next one.
  const [tick,setTick]=useState({i:0,t:dur}); const t=tick.i===i?tick.t:dur; const [run,setRun]=useState(true);
  const [res,setRes]=useState<LadderResults>({});
  const [count,setCount]=useState(0);
  const [ask,setAsk]=useState<LadderId|null>(null);
  const [mv,setMv]=useState<LadderId[]>([]);
  const [note,setNote]=useState('');
  const lad=ph?.kind==='work'?ph.item.ladder:undefined;
  useEffect(()=>{ if(ph?.kind==='work') setCount(ph.item.reps??ph.item.secs??0);},[i,ph]);
  /** Leave a work phase: ladder sets log the reps (or seconds held); after the last set ask for a rating. */
  const complete=()=>{
    setNote('');
    if(ph?.kind==='work'&&lad){
      const v=ph.item.reps!=null?count:Math.max(0,dur-t);
      // A hold ended within 3 s (Done tapped right away) is not counted, so it can't register as a miss.
      const ignore=ph.item.secs!=null&&v<3;
      const cur=res[lad]?.reps??[]; const reps=ignore?cur:[...cur.slice(0,ph.set-1),v];
      const nres={...res,[lad]:{...res[lad],reps}}; setRes(nres);
      if(ignore) setNote(_('pl.skipped',{n:ph.set}));
      if(ph.set===ph.item.sets&&reps.length){ setAsk(lad); return; }
    }
    setI(x=>x+1);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{ if(!run||!ph||!dur||ask) return; if(t<=0){complete();return;} const h=setTimeout(()=>setTick({i,t:t-1}),1000); return()=>clearTimeout(h);},[t,i,run,ph,dur,ask]);
  if(!ph){
    const rows=day.items.filter(it=>it.ladder&&res[it.ladder]?.reps.length);
    return <main className="card center"><h1>{_('fin.h')}</h1><p>{_('fin.sub',{title:dayTitle(day),w:day.week,d:day.day})}</p>
      {rows.length>0&&<div className="summary">{rows.map(it=>{const l=it.ladder!; const r=res[l]!; const steps=stepsOf(l,prog.advancedHinge); const lp=prog.ladders[l]; const nxt=lp&&steps[lp.stepIndex+1];
        return <div key={l} className="mini"><b>{ladderName(l)}: {exT(it.ex).name}</b><span className="muted"> {r.reps.join(' / ')}{it.secs?' s':''} · {_(RATES.find(x=>x[0]===r.rating)?.[1]??'rate.right')}</span>
          {r.rating==='easy'&&nxt&&<label className="mvup"><input type="checkbox" checked={mv.includes(l)} onChange={e=>setMv(e.target.checked?[...mv,l]:mv.filter(x=>x!==l))}/> <span>{_('fin.move',{name:'\u0000'}).split('\u0000').flatMap((part,n)=>n?[<b key="b">{stepT(nxt).name}</b>,part]:[part])}</span></label>}</div>;})}</div>}
      <button className="cta" onClick={()=>close(true,res,mv)}>{_('fin.log')}</button></main>;
  }
  const ex=ph.item.ex; const exTx=exT(ex); const nextEx=phases.slice(i+1).find(p=>p.kind==='work');
  const step=lad?prog.ladders[lad]:undefined; const nSteps=lad?stepsOf(lad,prog.advancedHinge).length:0;
  if(ask){ const it=day.items.find(x=>x.ladder===ask)!; return <main className="card player rate">
    <div className="row"><button className="link" onClick={()=>setAsk(null)}>{_('back')}</button><span /></div>
    <small className="muted">{_('rate.hdr',{name:upper(ladderName(ask))})}</small><h1>{_('rate.q',{name:exT(it.ex).name})}</h1>
    <p className="muted">{_('rate.logged',{reps:res[ask]?.reps.join(' / ')??'',u:it.secs?' s':''})}</p>
    <div className="opts">{RATES.map(([k,l,d])=><button key={k} className="opt" onClick={()=>{setRes({...res,[ask]:{...res[ask]!,rating:k}});setAsk(null);setI(x=>x+1);}}><b>{_(l)}</b><span className="muted">{_(d)}</span></button>)}</div>
  </main>; }
  return <main className={'card player '+ph.kind}>
    <div className="row"><button className="link" onClick={()=>close(false)}>{_('pl.quit')}</button><span className="muted">{Math.round(i/phases.length*100)}%</span></div>
    <div className="progress"><div style={{width:`${i/phases.length*100}%`}}/></div>
    <small className="muted">{ph.kind==='rest'?_('pl.rest'):_('pl.set',{n:ph.set,m:ph.item.sets})} · {upper(exTx.source)}</small>
    <h1>{ph.kind==='rest'?_('pl.recover'):exTx.name}</h1>
    {lad&&step&&ph.kind==='work'&&<div className="rung"><span>{_('pl.step',{a:step.stepIndex+1,b:nSteps})}</span><div className="progress"><div style={{width:`${(step.stepIndex+1)/nSteps*100}%`}}/></div><span className="muted">{_('pl.rungInfo',{lo:ph.item.lo??'',hi:ph.item.hi??'',u:ph.item.secs?' s':'',side:ph.item.perSide?_('side.per'):'',n:step.streakTop})}</span></div>}
    {(()=>{const shown=ph.kind==='rest'?nextEx?.item.ex:ex; return shown&&<><Demo key={shown.id} id={shown.id} name={exT(shown).name}/>{ph.kind==='rest'&&<p className="demo-label">{_('pl.upnext',{name:exT(shown).name})}</p>}</>;})()}
    {lad&&ph.kind==='work'&&ph.item.reps!=null?<div className="replog" aria-label={_('pl.repsDone')}>
      <button className="ghost" aria-label={_('pl.less')} onClick={()=>setCount(Math.max(0,count-1))}>−</button>
      <div className="ring"><b>{count}</b><small>{_('pl.repsTarget',{u:_(ph.item.perSide?'pl.repsSide':'pl.reps'),n:ph.item.reps})}</small></div>
      <button className="ghost" aria-label={_('pl.more')} onClick={()=>setCount(count+1)}>+</button></div>
    :<div className="ring">{ph.kind==='work'&&ph.item.reps?<><b>{ph.item.reps}</b><small>{_('pl.reps')}</small></>:<><b>{t}</b><small>{_('pl.sec')}</small></>}</div>}
    {note&&<p className="note" role="status">{note}</p>}
    {ph.kind==='work'&&<p className="how">{exTx.how}</p>}
    {ph.kind==='rest'&&nextEx&&<p className="muted">{_('pl.next')} <b>{exT(nextEx.item.ex).name}</b></p>}
    <div className="actionbar playerbar"><div className="ctrls">
      <button className="ghost" disabled={!i} onClick={()=>setI(i-1)}>{_('pl.prev')}</button>
      {dur>0&&<button className="ghost" onClick={()=>setRun(!run)}>{_(run?'pl.pause':'pl.resume')}</button>}
      <button className="cta" onClick={complete}>{ph.kind==='work'&&ph.item.reps?_(lad?'pl.logset':'pl.done'):_(lad&&ph.kind==='work'?'pl.done':'pl.skip')}</button></div></div>
    <ul className="list small">{day.items.map((it,n)=><li key={n} className={it===ph.item?'cur':''}><button className="rowbtn" onClick={()=>info(it.ex)}><b>{exT(it.ex).name}</b></button><span className="muted">{it.sets}×{it.reps?it.reps:_('item.secs',{n:it.secs??0})}</span></li>)}</ul>
  </main>;
}

function Details({ex,close,back}:{ex:Ex;close:()=>void;back:Key}){
  const {t:_,ex:exT,cat,upper}=useI18n(); const x=exT(ex);
  return <div className="sheet" role="dialog" aria-modal="true" aria-label={_('det.aria',{name:x.name})}>
    <div className="row"><button className="link" onClick={close} autoFocus>‹ {_(back)}</button><span className={'pill '+ex.cat}>{cat(ex.cat)}</span></div>
    <small className="muted kicker">{_('det.kicker')}</small><h1>{x.name}</h1>
    <small className="muted">{upper(x.source)}</small>
    <Demo key={ex.id} id={ex.id} name={x.name}/>
    <p className="how">{x.how}</p>
    {ex.cat==='strength'?null:<p className="muted">{_('det.works',{focus:ex.focus.map(f=>_(('focus.'+f) as Key).toLowerCase()).join(', '),l:ex.level})}</p>}
    <button className="cta sticky sheetback" onClick={close}>{_(back)}</button>
  </div>;
}
