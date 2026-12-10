import { LIB, Ex, resolveId } from './data';
import { LADDERS, LadderId, stepsOf } from './ladders';
import { ProgState, laddersForDay, range, restFor } from './progression';
export interface Answers { goal:string; age:string; level:string; place:string; days:number|null; minutes:number|null; focus:string[]; units:'metric'|'imperial'; height:number|null; weight:number|null; target:number|null; }
export interface Item { ex: Ex; sets:number; reps?:number; secs?:number; rest:number; ladder?:LadderId; lo?:number; hi?:number; perSide?:boolean; }
export interface Day { week:number; day:number; title:string; items:Item[]; /** ladders in a progression day (title is built from them when localized) */ ladders?:LadderId[];
  /** Lighter week (week 4 of every cycle): fewer sets and reps; ladder results are logged but don't move steps. */ deload?:boolean; }
const lvl = (a:Answers) => a.level==='beginner'?1:a.level==='intermediate'?2:3;
const timed = new Set(['plank','mountainclimber','flutter','bearcrawl','jacks','swimmer']);
/** Drills with jumps or hops: left out for 50+ and for small rooms. */
export const JUMPS = new Set(['highjumper','powerjump','burpee','jacks']);
/** Drills that travel across the floor: left out for small rooms. */
export const TRAVEL = new Set(['bearcrawl']);
/** Drill ids the plan avoids for these answers (age 50+: no jumps; small room / barracks: no jumps, no crawling). */
export function avoidFor(a:Pick<Answers,'age'|'place'>): Set<string> {
  const out=new Set<string>();
  if(a.age==='50+'||a.place==='barracks') JUMPS.forEach(x=>out.add(x));
  if(a.place==='barracks') TRAVEL.forEach(x=>out.add(x));
  return out;
}
/** Extra rest (seconds) between main sets for 50+. */
export const extraRest = (a:Pick<Answers,'age'>) => a.age==='50+'?15:0;
function rng(seed:number){ return ()=>{ seed=(seed*9301+49297)%233280; return seed/233280; }; }
/** Schedule used when the quiz's days/minutes were never answered (same as "Skip, use defaults"). */
export const SCHEDULE_DEFAULTS = { days: 3, minutes: 20 };
export const withScheduleDefaults = (a: Answers): Answers & { days: number; minutes: number } => ({ ...a, days: a.days ?? SCHEDULE_DEFAULTS.days, minutes: a.minutes ?? SCHEDULE_DEFAULTS.minutes });

/** Volume by week inside a cycle: build for three weeks, then a lighter (deload) week 4. */
export const WEEK_FACTOR = [1, 1.15, 1.3, 0.85];
export const isDeloadWeek = (w:number) => w===4;
/** Each new cycle starts 10% harder than the last (capped after 5 cycles). */
export const cycleFactor = (cycle=1) => 1+(Math.max(1,Math.min(6,cycle))-1)*0.1;
/** Sets per main drill: never fewer than 2 (a 15-minute beginner session used to get 1). */
export function setsFor(L:number, minutes:number, week:number, cycle=1): number {
  const base=1+L-(minutes<20?1:0)+(week===3?1:0)+(cycle>1?1:0);
  const s=isDeloadWeek(week)?base-1:base;
  return Math.max(2,Math.min(5,s));
}

/** Focus areas trained by a ladder (used to pick a matching warm-up). */
const LADDER_FOCUS: Record<LadderId,string[]> = { push:['chest','arms'], pull:['back'], bar:['back','arms'], squat:['legs'], hinge:['legs'], core:['core'] };

/**
 * Warm-up for one session: 4 of the 10 Preparation Drill exercises.
 * Two match what the session trains (e.g. Push-Up before a push day), two rotate through the rest,
 * so every Prep Drill exercise turns up over the plan. Shown in the field-manual order.
 */
export function warmup(pool:Ex[], focus:string[], session:number, n=4): Ex[] {
  if(pool.length<=n) return pool;
  const off=(session*3)%pool.length;
  const rot=(k:number)=>(k-off+pool.length)%pool.length;
  const order=pool.map((e,k)=>({e,r:rot(k)})).sort((x,y)=>x.r-y.r).map(x=>x.e);
  const match=order.filter(e=>e.focus.some(f=>focus.includes(f))).slice(0,Math.min(2,n));
  const rest=order.filter(e=>!match.includes(e)).slice(0,n-match.length);
  const pick=new Set([...match,...rest]);
  return pool.filter(e=>pick.has(e));
}
const prepItem=(e:Ex):Item=>({ex:e,sets:1,reps:10,rest:10});

export function generate(a:Answers, cycle=1): Day[] {
  const { days: dpw, minutes: mins } = withScheduleDefaults(a);
  const L=lvl(a), r=rng(dpw*31+mins+L*7+a.focus.length+(cycle-1)*13);
  const avoid=avoidFor(a);
  const pool=(c:string)=>LIB.filter(e=>e.cat===c&&e.level<=L&&!avoid.has(e.id));
  const prep=pool('prep'), rec=pool('recovery');
  const titles=['Strength Circuit','Conditioning Drill','Core & Stability','Endurance Ladder'];
  const days:Day[]=[]; const cf=cycleFactor(cycle);
  for(let w=1;w<=4;w++) for(let d=1;d<=dpw;d++){
    const kind=(d-1)%3; const main=[...pool('conditioning'),...pool('core'),...(kind===2?pool('stability'):[])]
      .map(e=>({e,s:r()+(e.focus.some(f=>a.focus.includes(f))?0.6:0)+(a.goal==='lose'&&e.focus.includes('cardio')?0.4:0)}))
      .sort((x,y)=>y.s-x.s).map(x=>x.e);
    const seen=new Set<string>(); const uniq=(e:Ex)=>{ const id=resolveId(e.id); if(seen.has(id)) return false; seen.add(id); return true; };
    const n=Math.max(3,Math.min(8,Math.round(mins/6)));
    const prog=WEEK_FACTOR[w-1]*cf; const sets=setsFor(L,mins,w,cycle); const xr=extraRest(a);
    const mk=(ex:Ex,s:number):Item=> timed.has(ex.id)?{ex,sets:s,secs:Math.round((20+L*10)*prog),rest:(a.goal==='lose'?20:30)+xr}:{ex,sets:s,reps:Math.round((6+L*3)*prog),rest:(a.goal==='build'?60:40)+xr};
    const uniqMain=main.filter(uniq); let picked=uniqMain.slice(0,n); let s=sets;
    const build=()=>{ const focus=[...new Set(picked.flatMap(e=>e.focus))];
      return [...warmup(prep,focus,(w-1)*dpw+d-1).map(prepItem), ...picked.map(e=>mk(e,s)), ...rec.map(e=>({ex:e,sets:1,secs:30,rest:5}))]; };
    // Fit the chosen minutes (2 min slack): fewer drills first (never under 3), then fewer sets (never under 2).
    let items=build();
    while(estimateMin({items})>mins+FIT_SLACK){ if(picked.length>3) picked=picked.slice(0,-1); else if(s>2) s--; else break; items=build(); }
    // Too short (e.g. a beginner picking 20 min got ~12): add drills (up to 10), then sets (up to 5), without passing the chosen length + slack. Deload weeks stay light on purpose.
    if(!isDeloadWeek(w)) while(estimateMin({items})<mins-FIT_SLACK){
      const pk=picked, ss=s;
      if(picked.length<Math.min(uniqMain.length,10)) picked=uniqMain.slice(0,picked.length+1); else if(s<5) s++; else break;
      const t=build(); if(estimateMin({items:t})>mins+FIT_SLACK){ picked=pk; s=ss; break; } items=t;
    }
    days.push({week:w,day:d,title:titles[kind+(w===4&&kind===0?3:0)]||titles[kind],...(isDeloadWeek(w)?{deload:true}:{}),items});
  }
  return days;
}

/** Minutes a session may run over the chosen length before it is trimmed. */
export const FIT_SLACK = 2;

/** Rough session length in minutes: work (3 s per rep, per side counted twice) plus rests, plus ~10 s to set up each drill. No rest after the last set. */
export function estimateMin(d:Pick<Day,'items'>): number {
  let s=0; const sets=d.items.reduce((n,it)=>n+it.sets,0); let k=0;
  for(const it of d.items){ const work=it.secs??(it.reps??0)*(it.perSide?2:1)*3; for(let j=0;j<it.sets;j++){ k++; s+=work+(k<sets?it.rest:0); } s+=10; }
  return Math.max(1,Math.round(s/60));
}

/** Progression mode: Prep Drill warm-up matched to the ladders, ladder work, conditioning and Recovery Drill. */
export function progDay(base: Day, p: ProgState, a: Answers): Day {
  const { days: dpw, minutes: mins } = withScheduleDefaults(a);
  const avoid=avoidFor(a);
  const recAll = base.items.filter(i => i.ex.cat === 'recovery');
  const condAll = base.items.filter(i => i.ex.cat === 'conditioning');
  const all = laddersForDay(p, dpw, base.day).filter(l => p.ladders[l]);
  const prepPool = LIB.filter(e => e.cat === 'prep' && !avoid.has(e.id));
  const session = (base.week - 1) * dpw + base.day - 1;
  // 3 working sets; 4 when building muscle with 30+ minutes; 2 with under 20 minutes or in a deload week.
  let sets = base.deload || mins < 20 ? 2 : a.goal === 'build' && mins >= 30 ? 4 : 3;
  let nCond = mins >= 30 ? 2 : 1, nPrep = 4, nRec = recAll.length, nLad = all.length;
  // Ladders kept when a session has to drop some: rotate by session so every ladder still gets trained over the week.
  const pickLadders = (): LadderId[] => { if (nLad >= all.length) return all; const off = (session * nLad) % all.length;
    const keep = new Set(Array.from({ length: nLad }, (_, k) => all[(off + k) % all.length])); return all.filter(l => keep.has(l)); };
  const make = (): Item[] => { const ls = pickLadders();
    const prep = warmup(prepPool, [...new Set(ls.flatMap(l => LADDER_FOCUS[l]))], session, nPrep).map(prepItem);
    return [...prep, ...ladderItems(ls, sets), ...condAll.slice(0, nCond), ...recAll.slice(0, nRec)]; };
  const ladderItems = (ls: LadderId[], sets: number): Item[] => ls.map(l => {
    const lp = p.ladders[l]!; const steps = stepsOf(l, p.advancedHinge); const st = steps[Math.min(lp.stepIndex, steps.length - 1)];
    const [lo, hi] = range(a.goal, st.unit);
    const ex: Ex = { id: st.id, name: st.name, cat: 'strength', source: `${LADDERS[l].name} ladder · step ${lp.stepIndex + 1}/${steps.length}`, focus: [], level: 2,
      how: st.how + (lp.tempo ? ' Bridge sessions: take 3 seconds to lower and pause 2 seconds at the hardest point.' : ''),
      prog: { ladder: l, i: lp.stepIndex + 1, n: steps.length, tempo: !!lp.tempo } };
    return { ex, sets, ...(st.unit === 'secs' ? { secs: lp.target } : { reps: lp.target }), rest: restFor(a.goal) + extraRest(a), ladder: l, lo, hi, perSide: st.perSide };
  });
  // Fit the chosen minutes: drop conditioning, then a set (never under 2), then shorten warm-up and cool-down, then rotate ladders (never under 2).
  let items = make();
  while (estimateMin({ items }) > mins + FIT_SLACK) {
    if (nCond > 0) nCond--; else if (sets > 2) sets--; else if (nPrep > 2) nPrep = 2; else if (nRec > 2) nRec = 2; else if (nLad > 2) nLad--; else break;
    items = make();
  }
  const ls = pickLadders();
  return { ...base, ladders: ls, title: `Progression: ${ls.map(l => LADDERS[l].name).join(' · ')}`, items };
}
