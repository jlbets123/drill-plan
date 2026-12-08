// Tiny 2-D stick-figure rig used to render the original (self-made) exercise demo animations.
// Poses are described with joint angles or inverse-kinematics targets, interpolated between
// keyframes, and emitted as SMIL <animate> value lists (no runtime requests, no libraries).
export type Pt = [number, number];
export interface Limb { k: 'a' | 't'; v: number[]; b: 1 | -1 }
export interface Spec { hip: Pt; torso: number; head: number; ts: number; arm: Limb; arm2: Limb; leg: Limb; leg2: Limb }
export interface Joints { hip: Pt; neck: Pt; head: Pt; arm: Pt[]; arm2: Pt[]; leg: Pt[]; leg2: Pt[] }
export type Frame = Spec | Joints;
export type Prop = { k: 'line'; x1: number; y1: number; x2: number; y2: number } | { k: 'rect'; x: number; y: number; w: number; h: number };
export interface DemoDef { frames: Frame[]; dur: number; still: number; view?: string; props?: Prop[] }

export const VB = "-20 -32 280 196", G = 150;
export const SEG = { torso: 46, ua: 24, fa: 22, th: 32, sh: 30, ft: 9, head: 9 };
const D = Math.PI / 180;

export const A = (a1: number, a2: number): Limb => ({ k: 'a', v: [a1, a2], b: 1 });
export const AT = (x: number, y: number, b: 1 | -1 = 1): Limb => ({ k: 't', v: [x, y], b });
export const Lg = (a1: number, a2: number, a3 = 0): Limb => ({ k: 'a', v: [a1, a2, a3], b: 1 });
export const LT = (x: number, y: number, b: 1 | -1 = -1, ft = 0): Limb => ({ k: 't', v: [x, y, ft], b });

const add = (p: Pt, a: number, l: number): Pt => [p[0] + Math.cos(a * D) * l, p[1] + Math.sin(a * D) * l];

function ik(root: Pt, t: Pt, l1: number, l2: number, b: 1 | -1): [number, number] {
  const dx = t[0] - root[0], dy = t[1] - root[1];
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const base = Math.atan2(dy, dx);
  const A1 = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const a1 = base + b * A1;
  const mid: Pt = [root[0] + Math.cos(a1) * l1, root[1] + Math.sin(a1) * l1];
  const a2 = Math.atan2(t[1] - mid[1], t[0] - mid[0]);
  return [a1 / D, a2 / D];
}

const necks = (s: Spec): Pt => add(s.hip, s.torso, SEG.torso * s.ts);
function anglesOf(s: Spec, which: 'arm' | 'arm2' | 'leg' | 'leg2'): number[] {
  const l = s[which];
  if (l.k === 'a') return l.v;
  const isArm = which.startsWith('arm');
  const root = isArm ? necks(s) : s.hip;
  const [a1, a2] = ik(root, [l.v[0], l.v[1]], isArm ? SEG.ua : SEG.th, isArm ? SEG.fa : SEG.sh, l.b);
  return isArm ? [a1, a2] : [a1, a2, l.v[2]];
}

export const isSpec = (f: Frame): f is Spec => 'torso' in f;

export function joints(f: Frame): Joints {
  if (!isSpec(f)) return f;
  const neck = necks(f);
  const head = add(neck, f.head, SEG.head + 3);
  const arm = (w: 'arm' | 'arm2'): Pt[] => { const [a1, a2] = anglesOf(f, w); const e = add(neck, a1, SEG.ua); return [neck, e, add(e, a2, SEG.fa)]; };
  const leg = (w: 'leg' | 'leg2'): Pt[] => { const [a1, a2, a3] = anglesOf(f, w); const k = add(f.hip, a1, SEG.th); const an = add(k, a2, SEG.sh); return [f.hip, k, an, add(an, a3, SEG.ft)]; };
  return { hip: f.hip, neck, head, arm: arm('arm'), arm2: arm('arm2'), leg: leg('leg'), leg2: leg('leg2') };
}

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerpA = (a: number[], b: number[], u: number) => a.map((x, i) => lerp(x, b[i], u));
function lerpLimb(a: Spec, b: Spec, w: 'arm' | 'arm2' | 'leg' | 'leg2', u: number): Limb {
  const la = a[w], lb = b[w];
  if (la.k === lb.k && (la.k === 'a' || la.b === lb.b)) return { k: la.k, b: la.b, v: lerpA(la.v, lb.v, u) };
  return { k: 'a', b: 1, v: lerpA(anglesOf(a, w), anglesOf(b, w), u) };
}
function lerpFrame(a: Frame, b: Frame, u: number): Frame {
  if (isSpec(a) && isSpec(b)) {
    return { hip: [lerp(a.hip[0], b.hip[0], u), lerp(a.hip[1], b.hip[1], u)], torso: lerp(a.torso, b.torso, u), head: lerp(a.head, b.head, u), ts: lerp(a.ts, b.ts, u),
      arm: lerpLimb(a, b, 'arm', u), arm2: lerpLimb(a, b, 'arm2', u), leg: lerpLimb(a, b, 'leg', u), leg2: lerpLimb(a, b, 'leg2', u) };
  }
  const ja = joints(a), jb = joints(b);
  const lp = (p: Pt, q: Pt): Pt => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
  const lps = (p: Pt[], q: Pt[]) => p.map((x, i) => lp(x, q[i]));
  return { hip: lp(ja.hip, jb.hip), neck: lp(ja.neck, jb.neck), head: lp(ja.head, jb.head), arm: lps(ja.arm, jb.arm), arm2: lps(ja.arm2, jb.arm2), leg: lps(ja.leg, jb.leg), leg2: lps(ja.leg2, jb.leg2) };
}

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
const path = (p: Pt[]) => 'M' + p.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L');
export interface Paths { torso: string; arm: string; arm2: string; leg: string; leg2: string; cx: string; cy: string }
export function pathsOf(f: Frame): Paths {
  const j = joints(f);
  return { torso: path([j.hip, j.neck]), arm: path(j.arm), arm2: path(j.arm2), leg: path(j.leg), leg2: path(j.leg2), cx: f1(j.head[0]), cy: f1(j.head[1]) };
}

const ease = (t: number) => t * t * (3 - 2 * t);
export function sampleLoop(d: DemoDef): Record<keyof Paths, string> {
  const F = d.frames.length, N = Math.max(40, F * 12);
  const out: Record<keyof Paths, string[]> = { torso: [], arm: [], arm2: [], leg: [], leg2: [], cx: [], cy: [] };
  for (let i = 0; i <= N; i++) {
    const g = (i / N) * F, k = Math.min(Math.floor(g), F - 1), u = ease(g - k);
    const p = pathsOf(lerpFrame(d.frames[k], d.frames[(k + 1) % F], u));
    (Object.keys(out) as (keyof Paths)[]).forEach(key => out[key].push(p[key]));
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.join(';')])) as Record<keyof Paths, string>;
}

export const raw = (o: Joints): Joints => o;
