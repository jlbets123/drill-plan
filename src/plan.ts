import { LIB, Ex, resolveId } from './data';
export interface Answers { goal:string; gender:string; age:string; body:string; level:string; place:string; days:number; minutes:number; focus:string[]; units:'metric'|'imperial'; height:number; weight:number; target:number; }
export interface Item { ex: Ex; sets:number; reps?:number; secs?:number; rest:number; }
export interface Day { week:number; day:number; title:string; items:Item[]; }
const lvl = (a:Answers) => a.level==='beginner'?1:a.level==='intermediate'?2:3;
const timed = new Set(['plank','mountainclimber','flutter','bearcrawl','jacks','swimmer']);
function rng(seed:number){ return ()=>{ seed=(seed*9301+49297)%233280; return seed/233280; }; }
export function bmi(a:Answers){ const kg=a.units==='metric'?a.weight:a.weight*0.4536; const m=(a.units==='metric'?a.height:a.height*2.54)/100; return kg/(m*m); }
export function generate(a:Answers): Day[] {
  const L=lvl(a), r=rng(a.days*31+a.minutes+L*7+a.focus.length);
  const pool=(c:string)=>LIB.filter(e=>e.cat===c&&e.level<=L);
  const prep=pool('prep'), rec=pool('recovery');
  const titles=['Strength Circuit','Conditioning Drill','Core & Stability','Endurance Ladder'];
  const days:Day[]=[];
  for(let w=1;w<=4;w++) for(let d=1;d<=a.days;d++){
    const kind=(d-1)%3; const main=[...pool('conditioning'),...pool('core'),...(kind===2?pool('stability'):[])]
      .map(e=>({e,s:r()+(e.focus.some(f=>a.focus.includes(f))?0.6:0)+(a.goal==='lose'&&e.focus.includes('cardio')?0.4:0)}))
      .sort((x,y)=>y.s-x.s).map(x=>x.e);
    const seen=new Set<string>(); const uniq=(e:Ex)=>{ const id=resolveId(e.id); if(seen.has(id)) return false; seen.add(id); return true; };
    const n=Math.max(3,Math.min(8,Math.round(a.minutes/6)));
    const prog=1+(w-1)*0.15; const sets=Math.min(5,1+L+(w>2?1:0)-(a.minutes<20?1:0));
    const mk=(ex:Ex,s:number):Item=> timed.has(ex.id)?{ex,sets:s,secs:Math.round((20+L*10)*prog),rest:a.goal==='lose'?20:30}:{ex,sets:s,reps:Math.round((6+L*3)*prog),rest:a.goal==='build'?60:40};
    days.push({week:w,day:d,title:titles[kind+(w===4&&kind===0?3:0)]||titles[kind],items:[
      ...prep.slice(0,4).map(e=>({ex:e,sets:1,reps:10,rest:10})),
      ...main.filter(uniq).slice(0,n).map(e=>mk(e,sets)),
      ...rec.map(e=>({ex:e,sets:1,secs:30,rest:5}))]});
  }
  return days;
}
