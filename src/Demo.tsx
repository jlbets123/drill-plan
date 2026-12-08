import { useMemo, useState } from 'react';
import { PHOTO_DEMOS, SVG_DEMOS } from './demos';
import { DemoDef, G, VB, pathsOf, sampleLoop } from './rig';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const url = (f: string) => `${import.meta.env.BASE_URL}demos/${f}`;
const hasPhoto = (id: string) => id in PHOTO_DEMOS;

function Figure({ def, play, name }: { def: DemoDef; play: boolean; name: string }) {
  const loop = useMemo(() => (play ? sampleLoop(def) : null), [def, play]);
  const still = useMemo(() => pathsOf(def.frames[def.still]), [def]);
  const p = loop ? null : still;
  const first = loop ? Object.fromEntries(Object.entries(loop).map(([k, v]) => [k, v.split(';')[0]])) as unknown as typeof still : still;
  const an = (attr: string, v: string) => <animate attributeName={attr} dur={`${def.dur}s`} repeatCount="indefinite" values={v} />;
  const cur = p ?? first;
  return <svg className="fig" viewBox={VB} role="img" aria-label={`${name} animated demonstration`} preserveAspectRatio="xMidYMid meet">
    {def.view&&<text className="fig-view" x="-12" y="-16">{def.view}</text>}
    <line className="fig-ground" x1="-6" x2="246" y1={G + 3} y2={G + 3} />
    <path className="fig-far" d={cur.arm2}>{loop && an('d', loop.arm2)}</path>
    <path className="fig-far" d={cur.leg2}>{loop && an('d', loop.leg2)}</path>
    <path className="fig-torso" d={cur.torso}>{loop && an('d', loop.torso)}</path>
    <circle className="fig-head" r="9" cx={cur.cx} cy={cur.cy}>{loop && an('cx', loop.cx)}{loop && an('cy', loop.cy)}</circle>
    <path className="fig-near" d={cur.arm}>{loop && an('d', loop.arm)}</path>
    <path className="fig-near" d={cur.leg}>{loop && an('d', loop.leg)}</path>
  </svg>;
}

function Photos({ id, play, name }: { id: string; play: boolean; name: string }) {
  return <div className={'xf' + (play ? ' play' : '')}>
    <img src={url(`${id}-0.webp`)} width="480" height="320" loading="lazy" decoding="async" alt={`${name}: start position`} />
    <img src={url(`${id}-1.webp`)} width="480" height="320" loading="lazy" decoding="async" alt={`${name}: end position`} />
  </div>;
}

/** Looping demo for one drill. `thumb` renders a small static frame (no controls, no animation). */
export function Demo({ id, name, thumb }: { id: string; name: string; thumb?: boolean }) {
  const [play, setPlay] = useState(() => !reduced());
  const photo = hasPhoto(id), def = SVG_DEMOS[id];
  if (!photo && !def) return null;
  const on = play && !thumb;
  return <div className={'demo' + (thumb ? ' thumb' : '')}>
    {photo ? <Photos id={id} play={on} name={name} /> : <Figure def={def} play={on} name={name} />}
    {!thumb && <button className="playbtn" onClick={() => setPlay(!play)} aria-label={play ? `Pause ${name} demo` : `Play ${name} demo`}>{play ? '❚❚' : '▶ Play demo'}</button>}
    {!thumb && photo && <span className="credit">Photos: free-exercise-db (public domain)</span>}
  </div>;
}
