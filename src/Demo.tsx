import { useEffect, useMemo, useRef, useState } from 'react';
import { creditOrg, creditTitle } from './content';
import { ARMY_SOURCES, PHOTO_DEMOS, SVG_DEMOS, VIDEO_DEMOS } from './demos';
import { DemoDef, G, VB, pathsOf, sampleLoop } from './rig';
import { STEP_BY_ID } from './ladders';
import { exById } from './data';
import { useI18n } from './useI18n';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const url = (f: string) => `${import.meta.env.BASE_URL}demos/${f}`;
const hasPhoto = (id: string) => id in PHOTO_DEMOS;

function Figure({ def, play, name }: { def: DemoDef; play: boolean; name: string }) {
  const { t, view } = useI18n();
  const loop = useMemo(() => (play ? sampleLoop(def) : null), [def, play]);
  const still = useMemo(() => pathsOf(def.frames[def.still]), [def]);
  const p = loop ? null : still;
  const first = loop ? Object.fromEntries(Object.entries(loop).map(([k, v]) => [k, v.split(';')[0]])) as unknown as typeof still : still;
  const an = (attr: string, v: string) => <animate attributeName={attr} dur={`${def.dur}s`} repeatCount="indefinite" values={v} />;
  const cur = p ?? first;
  return <svg className="fig" viewBox={VB} role="img" aria-label={t('demo.fig', { name })} preserveAspectRatio="xMidYMid meet">
    {def.view&&<text className="fig-view" x="-12" y="-16">{view(def.view)}</text>}
    <line className="fig-ground" x1="-6" x2="246" y1={G + 3} y2={G + 3} />
    {def.props?.map((q, n) => q.k === 'line' ? <line key={n} className="fig-prop" x1={q.x1} y1={q.y1} x2={q.x2} y2={q.y2} /> : <rect key={n} className="fig-prop" x={q.x} y={q.y} width={q.w} height={q.h} rx="2" />)}
    <path className="fig-far" d={cur.arm2}>{loop && an('d', loop.arm2)}</path>
    <path className="fig-far" d={cur.leg2}>{loop && an('d', loop.leg2)}</path>
    <path className="fig-torso" d={cur.torso}>{loop && an('d', loop.torso)}</path>
    <circle className="fig-head" r="9" cx={cur.cx} cy={cur.cy}>{loop && an('cx', loop.cx)}{loop && an('cy', loop.cy)}</circle>
    <path className="fig-near" d={cur.arm}>{loop && an('d', loop.arm)}</path>
    <path className="fig-near" d={cur.leg}>{loop && an('d', loop.leg)}</path>
  </svg>;
}

function Photos({ id, play, name }: { id: string; play: boolean; name: string }) {
  const { t } = useI18n();
  return <div className={'xf' + (play ? ' play' : '')}>
    <img src={url(`${id}-0.webp`)} width="480" height="320" loading="lazy" decoding="async" alt={t('demo.start', { name })} />
    <img src={url(`${id}-1.webp`)} width="480" height="320" loading="lazy" decoding="async" alt={t('demo.end', { name })} />
  </div>;
}

function Clip({ id, play, name }: { id: string; play: boolean; name: string }) {
  const { t } = useI18n();
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => { // lazy: only attach sources once the clip is (nearly) on screen
    const el = ref.current; if (!el) return;
    if (typeof IntersectionObserver !== 'function') { setNear(true); return; }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(el); return () => io.disconnect();
  }, []);
  useEffect(() => {
    const v = ref.current; if (!v || !near) return;
    if (play) { v.play().catch(() => { /* autoplay blocked: poster stays */ }); } else { v.pause(); }
  }, [play, near]);
  return <video ref={ref} className="clip" muted loop playsInline preload="none" autoPlay={play} poster={url2(`clips/${id}.webp`)} aria-label={t('demo.clip', { name })} width={480} height={270}>
    {near && <source src={url2(`clips/${id}.webm`)} type="video/webm" />}
    {near && <source src={url2(`clips/${id}.mp4`)} type="video/mp4" />}
  </video>;
}
const url2 = (f: string) => `${import.meta.env.BASE_URL}${f}`;

/** Looping demo for one drill. `thumb` renders a small static frame (no controls, no animation). */
export function Demo({ id: askId, name, thumb }: { id: string; name: string; thumb?: boolean }) {
  const { t, nameOf, lang } = useI18n();
  const [play, setPlay] = useState(() => !reduced());
  // Ladder steps point at their own clip/photo, or at a related base drill (approx).
  const step = STEP_BY_ID[askId]; const id = step ? step.demo : askId;
  const approx = step?.approx ? (exById(id) ? nameOf(id) : nameOf(Object.keys(STEP_BY_ID).find(k => STEP_BY_ID[k].demo === id && !STEP_BY_ID[k].approx) ?? '')) : '';
  if (step && !id) return thumb ? null : <p className="demo-none muted">{t('demo.soon')}</p>;
  const video = VIDEO_DEMOS[id], photo = !video && hasPhoto(id), def = SVG_DEMOS[id];
  if (!video && !photo && !def) return null;
  const on = play && !thumb;
  const label = play ? '\u275a\u275a' : t('demo.play');
  const aria = play ? t('demo.pauseAria', { name }) : t('demo.playAria', { name });
  const toggle = () => setPlay(!play);
  // Reduced motion starts paused on the poster: offer a centered "Play demo" there, only while paused.
  const overlay = !thumb && !play && reduced();
  return <div className={'demowrap' + (thumb ? ' thumb' : '')}>
    <div className={'demo' + (thumb ? ' thumb' : '')}>
      {video ? (thumb ? <img className="poster" src={url2(`clips/${id}.webp`)} width="480" height="270" loading="lazy" decoding="async" alt="" />
        : <Clip id={id} play={on} name={name} />)
        : photo ? <Photos id={id} play={on} name={name} /> : <Figure def={def} play={on} name={name} />}
      {overlay && <button className="playbtn overlay" onClick={toggle} aria-label={aria}>{label}</button>}
    </div>
    {!thumb && approx && <p className="demo-approx">{t('demo.approx', { x: approx ? ` (${approx})` : '' })}</p>}
    {!thumb && <div className="democap">
      {photo && <span className="credit">{t('demo.photos')}</span>}
      {!video && !photo && <span className="credit">{t('demo.drawing')}</span>}
      {video && <span className="credit">{t('demo.src', { org: creditOrg(ARMY_SOURCES[video].org, lang), title: creditTitle(ARMY_SOURCES[video].title) })}</span>}
      <button className="playbtn" onClick={toggle} aria-label={aria}>{label}</button>
    </div>}
  </div>;
}
