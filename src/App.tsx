import { ARMY_SOURCES } from './demos';
import { useEffect, useMemo, useState } from 'react';
import { Answers, Day, Item, bmi, generate } from './plan';
import { Ex, LIB, LEGACY_IDS } from './data';
import { Demo } from './Demo';
import { ThemePref, useTheme } from './theme';

type Stage = 'quiz'|'results'|'app';
interface State { stage:Stage; step:number; a:Answers; done:Record<string,string>; }
const skipDefaults:Partial<Answers>={goal:'fit',gender:'male',age:'30-39',body:'average',level:'intermediate',place:'home',days:3,minutes:20,focus:['core','chest','legs']};
const def:Answers={goal:'',gender:'',age:'',body:'',level:'',place:'',days:3,minutes:20,focus:[],units:'imperial',height:70,weight:185,target:175};
const KEY='drillplan.v2';
const load=():State=>{ try{ const s=localStorage.getItem(KEY); if(s) return JSON.parse(s,(_k,v)=>typeof v==='string'&&Object.prototype.hasOwnProperty.call(LEGACY_IDS,v)?LEGACY_IDS[v]:v);}catch{/* ignore */} return {stage:'quiz',step:0,a:def,done:{}}; };
const key=(d:Day)=>`w${d.week}d${d.day}`;

const Q:{k:keyof Answers;t:string;sub?:string;opts?:[string,string,string?][];multi?:boolean}[]=[
 {k:'goal',t:'What is your main objective?',opts:[['build','Build muscle','💪'],['lose','Lose fat','🔥'],['fit','Pass a PT test / get fit','🎖️']]},
 {k:'gender',t:'Your gender',opts:[['male','Male','♂'],['female','Female','♀']]},
 {k:'age',t:'Your age range',opts:[['18-29','18–29'],['30-39','30–39'],['40-49','40–49'],['50+','50+']]},
 {k:'body',t:'How would you describe your build?',opts:[['slim','Slim'],['average','Average'],['heavy','Heavy'],['athletic','Athletic']]},
 {k:'level',t:'Current fitness level',sub:'Be honest — we scale the drills to you.',opts:[['beginner','Recruit','Fewer than 10 push-ups'],['intermediate','Soldier','10–30 push-ups'],['advanced','Ranger','30+ push-ups']]},
 {k:'place',t:'Where will you train?',sub:'Every drill is bodyweight only — no equipment.',opts:[['home','At home'],['barracks','Small room / barracks'],['outdoors','Outdoors / field']]},
 {k:'days',t:'Training days per week',opts:[['2','2 days'],['3','3 days'],['4','4 days'],['5','5 days']]},
 {k:'minutes',t:'Minutes per session',opts:[['15','15 min'],['20','20 min'],['30','30 min'],['45','45 min']]},
 {k:'focus',t:'Focus areas',sub:'Pick any.',multi:true,opts:[['chest','Chest'],['arms','Arms'],['back','Back'],['core','Core'],['legs','Legs'],['cardio','Endurance']]},
 {k:'height',t:'Your measurements'},
];

export default function App(){
  const [s,setS]=useState<State>(load);
  useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(s));},[s]);
  const plan=useMemo(()=>generate(s.a),[s.a]);
  const up=(p:Partial<State>)=>setS(x=>({...x,...p}));
  return <div className="shell">
    <header><span className="logo">★ DRILL PLAN</span></header>
    {s.stage==='quiz'&&<Quiz s={s} up={up}/>}
    {s.stage==='results'&&<Results a={s.a} plan={plan} next={()=>up({stage:'app'})}/>}
    {s.stage==='app'&&<AppArea s={s} plan={plan} up={up}/>}
  </div>;
}

function Quiz({s,up}:{s:State;up:(p:Partial<State>)=>void}){
  const q=Q[s.step]; const a=s.a;
  const set=(p:Partial<Answers>)=>up({a:{...a,...p}});
  const next=()=> s.step<Q.length-1?up({step:s.step+1}):up({stage:'results'});
  const val=a[q.k];
  return <main className="card">
    <div className="progress"><div style={{width:`${(s.step+1)/Q.length*100}%`}}/></div>
    <div className="row muted"><button className="link" disabled={!s.step} onClick={()=>up({step:s.step-1})}>‹ Back</button><span>{s.step+1}/{Q.length}</span><button className="link" onClick={()=>up({a:{...def,...skipDefaults},stage:'app'})}>Skip, use defaults ›</button></div>
    <h1>{q.t}</h1>{q.sub&&<p className="muted">{q.sub}</p>}
    {q.opts&&<div className="opts">{q.opts.map(([v,l,e])=>{
      const on=q.multi?a.focus.includes(v):String(val)===v;
      return <button key={v} className={'opt'+(on?' on':'')} onClick={()=>{
        if(q.multi) set({focus:on?a.focus.filter(f=>f!==v):[...a.focus,v]});
        else { set({[q.k]:typeof def[q.k]==='number'?Number(v):v} as Partial<Answers>); setTimeout(()=>up({step:s.step+1}),150); }
      }}><b>{l}</b>{e&&<span className="muted">{e}</span>}</button>;})}</div>}
    {q.multi&&<button className="cta" disabled={!a.focus.length} onClick={next}>Continue</button>}
    {q.k==='height'&&<div className="meas">
      <div className="toggle">{(['imperial','metric'] as const).map(u=><button key={u} className={a.units===u?'on':''} onClick={()=>{
        if(u===a.units) return; const m=u==='metric';
        set({units:u,height:Math.round(m?a.height*2.54:a.height/2.54),weight:Math.round(m?a.weight*0.4536:a.weight/0.4536),target:Math.round(m?a.target*0.4536:a.target/0.4536)});}}>{u==='imperial'?'ft / lb':'cm / kg'}</button>)}</div>
      {([['height',a.units==='metric'?'Height (cm)':'Height (inches)'],['weight',a.units==='metric'?'Weight (kg)':'Weight (lb)'],['target',a.units==='metric'?'Target weight (kg)':'Target weight (lb)']] as const).map(([k,l])=>
        <label key={k}>{l}<input type="number" value={a[k]} onChange={e=>set({[k]:Number(e.target.value)})}/></label>)}
      <button className="cta" onClick={next}>Build my plan</button></div>}
  </main>;
}

function Results({a,plan,next}:{a:Answers;plan:Day[];next:()=>void}){
  const b=bmi(a); const cat=b<18.5?'Underweight':b<25?'Healthy':b<30?'Overweight':'Obese';
  const u=a.units==='metric'?'kg':'lb'; const diff=a.target-a.weight;
  const weeks=Math.max(4,Math.round(Math.abs(diff)/(a.units==='metric'?0.5:1.1)));
  const pts=Array.from({length:7},(_,i)=>a.weight+diff*(1-Math.pow(1-i/6,1.6)));
  const lo=Math.min(...pts)-2,hi=Math.max(...pts)+2;
  const P=pts.map((v,i)=>[20+i*43,110-((v-lo)/(hi-lo||1))*90]);
  const end=new Date(Date.now()+weeks*7*864e5).toLocaleDateString(undefined,{month:'short',day:'numeric'});
  return <main className="card">
    <h1>Your Drill Plan is ready</h1>
    <div className="stats"><div><small>BMI</small><b>{b.toFixed(1)}</b><span className="muted">{cat}</span></div><div><small>Level</small><b>{a.level}</b></div><div><small>Schedule</small><b>{a.days}×{a.minutes}′</b></div></div>
    <p>Goal: <b>{a.goal==='build'?'build muscle':a.goal==='lose'?'lose fat':'get mission-fit'}</b> — reach <b>{a.target} {u}</b> by about <b>{end}</b>.</p>
    <svg viewBox="0 0 300 130" className="chart"><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" className="chart-grad" stopOpacity=".5"/><stop offset="1" className="chart-grad" stopOpacity="0"/></linearGradient></defs>
      <path d={`M${P.map(p=>p.join(',')).join(' L')} L278,120 L20,120Z`} fill="url(#g)"/>
      <polyline points={P.map(p=>p.join(',')).join(' ')} fill="none" className="chart-line" strokeWidth="3"/>
      <circle cx={P[0][0]} cy={P[0][1]} r="5" className="chart-start"/><circle cx={P[6][0]} cy={P[6][1]} r="6" className="chart-end"/>
      <text x="20" y="128" className="ax">Now · {a.weight}{u}</text><text x="280" y="128" textAnchor="end" className="ax">{end} · {a.target}{u}</text></svg>
    <h2>4-week program preview</h2>
    {[1,2,3,4].map(w=><details key={w} open={w===1}><summary>Week {w}</summary>{plan.filter(d=>d.week===w).map(d=><div key={d.day} className="mini"><b>Day {d.day}: {d.title}</b><span className="muted"> {d.items.filter(i=>i.ex.cat!=='prep'&&i.ex.cat!=='recovery').map(i=>i.ex.name).join(' · ')}</span></div>)}</details>)}
    <button className="cta sticky" onClick={next}>Start training</button>
  </main>;
}

function AppArea({s,plan,up}:{s:State;plan:Day[];up:(p:Partial<State>)=>void}){
  const [tab,setTab]=useState<'today'|'library'|'progress'|'settings'>('today');
  const [info,setInfo]=useState<Ex|null>(null);
  const [theme,setTheme]=useTheme();
  const [playing,setPlaying]=useState<Day|null>(null);
  const today=plan.find(d=>!s.done[key(d)]);
  if(playing) return <Player day={playing} info={setInfo} close={(ok)=>{ if(ok) up({done:{...s.done,[key(playing)]:new Date().toISOString()}}); setPlaying(null); }}/>;
  return <main className="card app">
    {info&&<Details ex={info} close={()=>setInfo(null)}/>}
    {tab==='today'&&(today?<>
      <small className="muted">WEEK {today.week} · DAY {today.day}</small><h1>{today.title}</h1>
      <p className="muted">{today.items.length} drills · ~{s.a.minutes} min · no equipment</p>
      <button className="cta" onClick={()=>setPlaying(today)}>Start workout</button>
      <ol className="list">{today.items.map((i,n)=><li key={n}><button className="rowbtn" onClick={()=>setInfo(i.ex)} aria-label={`${i.ex.name}: show demo`}><span className={'pill '+i.ex.cat}>{i.ex.cat}</span><b>{i.ex.name}</b><span className="muted">{i.sets}× {i.reps?`${i.reps} reps`:`${i.secs}s`} ›</span></button></li>)}</ol>
      <p className="tiny muted">Tap a drill to see how it's done.</p>
    </>:<><h1>Program complete 🎖️</h1><p>All {plan.length} sessions done. Reset in settings to start a new cycle.</p></>)}
    {tab==='library'&&<><h1>Drill library</h1><p className="muted">{LIB.length} bodyweight drills. Tap one for a looping demo.</p>
      <ul className="list">{LIB.map(e=><li key={e.id}><button className="rowbtn libitem" onClick={()=>setInfo(e)}><Demo id={e.id} name={e.name} thumb/><span className="t"><b>{e.name}</b><small>{e.source}</small></span><span className="muted">›</span></button></li>)}</ul></>}
    {tab==='progress'&&<><h1>Progress</h1><p>{Object.keys(s.done).length} / {plan.length} sessions completed</p>
      <div className="progress"><div style={{width:`${Object.keys(s.done).length/plan.length*100}%`}}/></div>
      <div className="cal">{plan.map(d=><div key={key(d)} className={'cell'+(s.done[key(d)]?' done':'')+(d===today?' next':'')}><small>W{d.week}</small>D{d.day}</div>)}</div>
      {Object.entries(s.done).map(([k,t])=><div key={k} className="mini">✓ {k.toUpperCase()} — {new Date(t).toLocaleString()}</div>)}</>}
    {tab==='settings'&&<><h1>Settings</h1>
      <h2>Theme</h2>
      <div className="themes" role="radiogroup" aria-label="Theme">{(['light','dark','system'] as ThemePref[]).map(t=><button key={t} role="radio" aria-checked={theme===t} className={theme===t?'on':''} onClick={()=>setTheme(t)}>{t==='light'?'☀ Light':t==='dark'?'☾ Dark':'◐ System'}</button>)}</div>
      <h2>Data</h2>
      <button className="ghost" onClick={()=>up({done:{}})}>Reset progress</button>
      <button className="ghost" onClick={()=>up({stage:'quiz',step:0})}>Retake quiz</button>
      <button className="ghost danger" onClick={()=>{localStorage.removeItem(KEY);location.reload();}}>Reset everything</button>
      <div className="about"><b>About &amp; credits</b><br/>Drill Plan is a free, open-source bodyweight military PT app. Your progress stays on this device. Drills follow the public-domain US Army physical readiness field manuals.<br/><br/><b>Video demos</b> are short silent clips, cropped and shortened. Most are cut from official U.S. Army and U.S. Marine Corps demonstration videos (the Marine clips are Marine Corps Force Fitness videos listed on DVIDS), which as works of the U.S. Government are public domain (17 U.S.C. §105). Burpee and Squat Thrust come from Wikimedia Commons under CC BY-SA, and Flutter Kicks from an Army National Guard "Guard Your Health" video found on YouTube:<ul className="srcs">{Object.values(ARMY_SOURCES).map(s => <li key={s.url}>{s.org}: <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> ({s.channel})</li>)}</ul>The two CC BY-SA clips stay under CC BY-SA 4.0 / 3.0. The appearance of U.S. Department of Defense (DoD) visual information does not imply or constitute DoD endorsement. Drill Plan is not affiliated with the U.S. Army or the U.S. Marine Corps. Demos are illustrations only; stop if something hurts.</div></>}
    <nav>{(['today','library','progress','settings'] as const).map(t=><button key={t} className={tab===t?'on':''} onClick={()=>setTab(t)}>{t}</button>)}</nav>
  </main>;
}

type Phase={item:Item;set:number;kind:'work'|'rest'};
function Player({day,close,info}:{day:Day;close:(ok:boolean)=>void;info:(e:Ex)=>void}){
  const phases=useMemo(()=>{const p:Phase[]=[];day.items.forEach(item=>{for(let k=1;k<=item.sets;k++){p.push({item,set:k,kind:'work'});p.push({item,set:k,kind:'rest'});}});return p;},[day]);
  const [i,setI]=useState(0); const ph=phases[i];
  const dur=ph?(ph.kind==='rest'?ph.item.rest:ph.item.secs??0):0;
  const [t,setT]=useState(dur); const [run,setRun]=useState(true);
  useEffect(()=>{setT(dur);},[i,dur]);
  useEffect(()=>{ if(!run||!ph||!dur) return; if(t<=0){setI(x=>x+1);return;} const h=setTimeout(()=>setT(x=>x-1),1000); return()=>clearTimeout(h);},[t,run,ph,dur]);
  if(!ph) return <main className="card center"><h1>Mission complete ✓</h1><p>{day.title} — week {day.week}, day {day.day}</p><button className="cta" onClick={()=>close(true)}>Log workout</button></main>;
  const ex=ph.item.ex; const nextEx=phases.slice(i+1).find(p=>p.kind==='work');
  return <main className={'card player '+ph.kind}>
    <div className="row"><button className="link" onClick={()=>close(false)}>✕ Quit</button><span className="muted">{Math.round(i/phases.length*100)}%</span></div>
    <div className="progress"><div style={{width:`${i/phases.length*100}%`}}/></div>
    <small className="muted">{ph.kind==='rest'?'REST':`SET ${ph.set}/${ph.item.sets}`} · {ex.source}</small>
    <h1>{ph.kind==='rest'?'Recover':ex.name}</h1>
    {(()=>{const shown=ph.kind==='rest'?nextEx?.item.ex:ex; return shown&&<><Demo key={shown.id} id={shown.id} name={shown.name}/>{ph.kind==='rest'&&<p className="demo-label">Up next: {shown.name}</p>}</>;})()}
    <div className="ring">{ph.kind==='work'&&ph.item.reps?<><b>{ph.item.reps}</b><small>reps</small></>:<><b>{t}</b><small>sec</small></>}</div>
    {ph.kind==='work'&&<p className="how">{ex.how}</p>}
    {ph.kind==='rest'&&nextEx&&<p className="muted">Next: <b>{nextEx.item.ex.name}</b></p>}
    <div className="ctrls">
      <button className="ghost" disabled={!i} onClick={()=>setI(i-1)}>‹ Prev</button>
      {dur>0&&<button className="ghost" onClick={()=>setRun(!run)}>{run?'Pause':'Resume'}</button>}
      <button className="cta" onClick={()=>setI(i+1)}>{ph.kind==='work'&&ph.item.reps?'Done':'Skip ›'}</button></div>
    <ul className="list small">{day.items.map((it,n)=><li key={n} className={it===ph.item?'cur':''}><button className="rowbtn" onClick={()=>info(it.ex)}><b>{it.ex.name}</b></button><span className="muted">{it.sets}×{it.reps?it.reps:it.secs+'s'}</span></li>)}</ul>
  </main>;
}

function Details({ex,close}:{ex:Ex;close:()=>void}){
  return <div className="sheet" role="dialog" aria-modal="true" aria-label={ex.name}>
    <div className="row"><button className="link" onClick={close} autoFocus>‹ Back</button><span className={'pill '+ex.cat}>{ex.cat}</span></div>
    <small className="muted">{ex.source.toUpperCase()}</small><h1>{ex.name}</h1>
    <Demo key={ex.id} id={ex.id} name={ex.name}/>
    <p className="how">{ex.how}</p>
    <p className="muted">Works: {ex.focus.join(', ')} · level {ex.level}/3 · no equipment</p>
  </div>;
}
