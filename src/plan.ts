import { LIB, Ex, resolveId } from './data';
import { LADDERS, LadderId, stepsOf } from './ladders';
import { ProgState, laddersForDay, range, restFor } from './progression';
export interface Answers { goal:string; gender:string; age:string; body:string; level:string; place:string; days:number|null; minutes:number|null; focus:string[]; units:'metric'|'imperial'; height:number|null; weight:number|null; target:number|null; }
export interface Item { ex: Ex; sets:number; reps?:number; secs?:number; rest:number; ladder?:LadderId; lo?:number; hi?:number; perSide?:boolean; }
export interface Day { week:number; day:number; title:string; items:Item[]; /** ladders in a progression day (title is built from them when localized) */ ladders?:LadderId[]; }
const lvl = (a:Answers) => a.level==='beginner'?1:a.level==='intermediate'?2:3;
const timed = new Set(['plank','mountainclimber','flutter','bearcrawl','jacks','swimmer']);
function rng(seed:number){ return ()=>{ seed=(seed*9301+49297)%233280; return seed/233280; }; }
/** Schedule used when the quiz's days/minutes were never answered (same as "Skip, use defaults"). */
export const SCHEDULE_DEFAULTS = { days: 3, minutes: 20 };
export const withScheduleDefaults = (a: Answers): Answers & { days: number; minutes: number } => ({ ...a, days: a.days ?? SCHEDULE_DEFAULTS.days, minutes: a.minutes ?? SCHEDULE_DEFAULTS.minutes });

export function generate(a:Answers): Day[] {
  const { days: dpw, minutes: mins } = withScheduleDefaults(a);
  const L=lvl(a), r=rng(dpw*31+mins+L*7+a.focus.length);
  const pool=(c:string)=>LIB.filter(e=>e.cat===c&&e.level<=L);
  const prep=pool('prep'), rec=pool('recovery');
  const titles=['Strength Circuit','Conditioning Drill','Core & Stability','Endurance Ladder'];
  const days:Day[]=[];
  for(let w=1;w<=4;w++) for(let d=1;d<=dpw;d++){
    const kind=(d-1)%3; const main=[...pool('conditioning'),...pool('core'),...(kind===2?pool('stability'):[])]
      .map(e=>({e,s:r()+(e.focus.some(f=>a.focus.includes(f))?0.6:0)+(a.goal==='lose'&&e.focus.includes('cardio')?0.4:0)}))
      .sort((x,y)=>y.s-x.s).map(x=>x.e);
    const seen=new Set<string>(); const uniq=(e:Ex)=>{ const id=resolveId(e.id); if(seen.has(id)) return false; seen.add(id); return true; };
    const n=Math.max(3,Math.min(8,Math.round(mins/6)));
    const prog=1+(w-1)*0.15; const sets=Math.min(5,1+L+(w>2?1:0)-(mins<20?1:0));
    const mk=(ex:Ex,s:number):Item=> timed.has(ex.id)?{ex,sets:s,secs:Math.round((20+L*10)*prog),rest:a.goal==='lose'?20:30}:{ex,sets:s,reps:Math.round((6+L*3)*prog),rest:a.goal==='build'?60:40};
    days.push({week:w,day:d,title:titles[kind+(w===4&&kind===0?3:0)]||titles[kind],items:[
      ...prep.slice(0,4).map(e=>({ex:e,sets:1,reps:10,rest:10})),
      ...main.filter(uniq).slice(0,n).map(e=>mk(e,sets)),
      ...rec.map(e=>({ex:e,sets:1,secs:30,rest:5}))]});
  }
  return days;
}

/** Progression mode: keep the Prep Drill warm-up, conditioning and Recovery Drill; the main block becomes ladder work. */
export function progDay(base: Day, p: ProgState, a: Answers): Day {
  const { days: dpw, minutes: mins } = withScheduleDefaults(a);
  const prep = base.items.filter(i => i.ex.cat === 'prep');
  const rec = base.items.filter(i => i.ex.cat === 'recovery');
  const cond = base.items.filter(i => i.ex.cat === 'conditioning').slice(0, mins >= 30 ? 2 : 1);
  const ls = laddersForDay(p, dpw, base.day).filter(l => p.ladders[l]);
  const lad: Item[] = ls.map(l => {
    const lp = p.ladders[l]!; const steps = stepsOf(l, p.advancedHinge); const st = steps[Math.min(lp.stepIndex, steps.length - 1)];
    const [lo, hi] = range(a.goal, st.unit);
    const ex: Ex = { id: st.id, name: st.name, cat: 'strength', source: `${LADDERS[l].name} ladder · step ${lp.stepIndex + 1}/${steps.length}`, focus: [], level: 2,
      how: st.how + (lp.tempo ? ' Bridge sessions: take 3 seconds to lower and pause 2 seconds at the hardest point.' : ''),
      prog: { ladder: l, i: lp.stepIndex + 1, n: steps.length, tempo: !!lp.tempo } };
    return { ex, sets: 3, ...(st.unit === 'secs' ? { secs: lp.target } : { reps: lp.target }), rest: restFor(a.goal), ladder: l, lo, hi, perSide: st.perSide };
  });
  return { ...base, ladders: ls, title: `Progression: ${ls.map(l => LADDERS[l].name).join(' · ')}`, items: [...prep, ...lad, ...cond, ...rec] };
}
