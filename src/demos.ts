// Original stick-figure demo definitions for drills that have no suitable public-domain photos,
// plus the list of drills that use photos from free-exercise-db (public domain / Unlicense).
import { LADDER_SVGS } from './drawings';
import { A, AT, DemoDef, Frame, G, Joints, Lg, LT, Pt, Spec, SEG } from './rig';

/** Drills shown with the two start/end photos from github.com/yuhonas/free-exercise-db. */
export const PHOTO_DEMOS: Record<string, { src: string; note: string }> = {
  push_onearm: { src: 'Single-Arm_Push-Up', note: 'free-exercise-db' },
  pull_invstraight: { src: 'Inverted_Row', note: 'free-exercise-db' },
  hg_nordic: { src: 'Natural_Glute_Ham_Raise', note: 'free-exercise-db' },
  hg_slide: { src: 'Platform_Hamstring_Slides', note: 'free-exercise-db' },
};


/** Official US Army demonstration footage (US government works, public domain, 17 U.S.C. 105). */
export const ARMY_SOURCES: Record<string, { org: string; title: string; channel: string; url: string }> = {
  PD: { org: 'U.S. Army', title: 'Preparation Drill', channel: 'US Army Physical Fitness School', url: 'https://www.youtube.com/watch?v=s6HlWmhyHy4' },
  CD1: { org: 'U.S. Army', title: 'Conditioning Drill 1', channel: 'US Army Physical Fitness School', url: 'https://www.youtube.com/watch?v=znURygmJ3eQ' },
  CD2: { org: 'U.S. Army', title: 'Conditioning Drill 2', channel: 'US Army Physical Fitness School', url: 'https://www.youtube.com/watch?v=mHMcNbZ5eRU' },
  SSD: { org: 'U.S. Army', title: 'Shoulder Stability Drill', channel: 'US Army Physical Fitness School', url: 'https://www.youtube.com/watch?v=23H5aUgsTGg' },
  RD: { org: 'U.S. Army', title: 'Recovery Drill', channel: 'US Army Physical Fitness School', url: 'https://www.youtube.com/watch?v=Fm9-lRXBxGY' },
  LLR: { org: 'U.S. Army', title: 'Hip Stability Drill Exercise 1 - Lateral Leg Raise', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=OqoMSPjQxps' },
  HRP: { org: 'U.S. Army', title: 'Hand Release Push Up', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=A9mr_x879Ug' },
  PL: { org: 'U.S. Army', title: 'Plank Final', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=d6Yxa7RJvTo' },
  SQ: { org: 'U.S. Army', title: 'Squat Final', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=LDd-6y5wF84' },
  PUSU: { org: 'U.S. Army', title: 'Pushup Situp Drill Exercise 1 - Pushup Situp Drill', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=UxMhMqxum9E' },
  GYH: { org: 'Army National Guard', title: 'Guard Soldier Demonstrates How to Do Flutter Kicks the Right Way', channel: 'YouTube channel "Guard Your Health" (Army National Guard Chief Surgeon\'s Office program); source as found', url: 'https://www.youtube.com/watch?v=ivepRnKgEGk' },
  WBP: { org: 'Wikimedia Commons, CC BY-SA 4.0', title: '"CrossFit Burpee.webm" by Taco fleur (clip cropped and shortened)', channel: 'free license, attribution and share-alike', url: 'https://commons.wikimedia.org/wiki/File:CrossFit_Burpee.webm' },
  WST: { org: 'Wikimedia Commons, CC BY-SA 3.0', title: '"Burpee How To.webm" by Gyglim (squat-thrust portion, cropped and shortened)', channel: 'free license, attribution and share-alike', url: 'https://commons.wikimedia.org/wiki/File:Burpee_How_To.webm' },
  FH: { org: 'U.S. Army', title: 'Quadruped Fire Hydrant', channel: 'U.S. Army Holistic Health and Fitness (P3T)', url: 'https://www.youtube.com/watch?v=kLhQwr3bz2Q' },
  MC8: { org: 'U.S. Marine Corps', title: 'Eight Count Body Builders (Marine Corps Force Fitness)', channel: 'DVIDS video 558562, VIRIN 171016-M-JT909-005', url: 'https://www.dvidshub.net/video/558562/eight-count-body-builders' },
  MCSSH: { org: 'U.S. Marine Corps', title: 'Side Straddle Hops (Marine Corps Force Fitness)', channel: 'DVIDS video 551825, VIRIN 170915-M-JT909-003', url: 'https://www.dvidshub.net/video/551825/side-straddle-hops' },
  MCBC: { org: 'U.S. Marine Corps', title: 'Bear Crawl (Marine Corps Force Fitness)', channel: 'DVIDS video 551361, VIRIN 170914-M-JT909-002', url: 'https://www.dvidshub.net/video/551361/bear-crawl' },
  MCHA: { org: 'U.S. Marine Corps', title: 'Hip Adduction (Marine Corps Force Fitness)', channel: 'DVIDS video 551395, VIRIN 170914-M-JT909-013', url: 'https://www.dvidshub.net/video/551395/hip-adduction' },
  H2FIP: { org: 'U.S. Army', title: 'Incline Push-Up (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=1WaXnLXOAMQ' },
  H2FAP: { org: 'U.S. Army', title: 'Archer Push-Up (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=8Lp075Q3BGg' },
  FMFI: { org: 'U.S. Marine Corps, 2nd Marine Division', title: 'Follow Me Fitness: Incline Base Push-Up', channel: 'DVIDS, video by Cpl. David Delgadillo', url: 'https://www.dvidshub.net/video/590930/follow-me-fitness-incline-base-push-up' },
  FMFC: { org: 'U.S. Marine Corps, 2nd Marine Division', title: 'Follow Me Fitness: Close Base Push-Up', channel: 'DVIDS, video by Cpl. David Delgadillo', url: 'https://www.dvidshub.net/video/592104/follow-me-fitness-close-base-push-up' },
  FMFD: { org: 'U.S. Marine Corps, 2nd Marine Division', title: 'Follow Me Fitness: Decline Base Push-Up', channel: 'DVIDS, video by Cpl. David Delgadillo', url: 'https://www.dvidshub.net/video/590985/follow-me-fitness-decline-base-push-up' },
  H2FBX: { org: 'U.S. Army', title: 'Squat To Bench Or Box (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=qCj5QXqIW1A' },
  H2FSL: { org: 'U.S. Army', title: 'Stationary Lunge (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=118TIpkD7lA' },
  H2FBSS: { org: 'U.S. Army', title: 'Bulgarian Split Squat (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=veNXXP1wBh4' },
  H2FSLS: { org: 'U.S. Army', title: 'Single-Leg Squat (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=PGQJCU7hE00' },
  H2FGB: { org: 'U.S. Army', title: 'Glute Bridge (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=gThMvfSe4Wo' },
  H2FGBM: { org: 'U.S. Army', title: 'Glute Bridge March (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=ZOWNWH8szDI' },
  H2FSLGB: { org: 'U.S. Army', title: 'Single Leg Glute Bridge (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=J4UDIYTMpb4' },
  H2FPST: { org: 'U.S. Army', title: 'Plank With Shoulder Tap (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=syOy4Mk2aIc' },
  H2FIR: { org: 'U.S. Army', title: 'Inverted Row (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=VPdINUnKkv4' },
  H2FSCAP: { org: 'U.S. Army', title: 'Scap Pull-Up (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=yA8ZiO3Jnhw' },
  H2FFAH: { org: 'U.S. Army', title: 'Flexed Arm Hang (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=zQALZRyK2P8' },
  H2FNEG: { org: 'U.S. Army', title: 'Negative Chin-Up Or Pull-Up (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=VV9DQW0Ki_w' },
  H2FPU: { org: 'U.S. Army', title: 'Pull-Up (H2F)', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=NbMc6QyJNnE' },
  CD3: { org: 'U.S. Army', title: 'Conditioning Drill 3: Single-Leg Deadlift', channel: 'U.S. Army Holistic Health and Fitness', url: 'https://www.youtube.com/watch?v=cjhgoa1EDTc' },
  CMSHRIMP: { org: 'Wikimedia Commons, CC BY-SA 4.0', title: 'Basic single leg squat (RickyBennison)', channel: 'Wikimedia Commons, "Basic single leg squat.webm" by RickyBennison, CC BY-SA 4.0, cropped and shortened', url: 'https://commons.wikimedia.org/wiki/File:Basic_single_leg_squat.webm' },
};
/** Drill id -> source key, for drills with a self-hosted clip in public/clips/<id>.{webm,mp4,webp}. */
export const VIDEO_DEMOS: Record<string, string> = {
  sq_box: 'H2FBX', sq_split: 'H2FSL', sq_bulgarian: 'H2FBSS', sq_apistol: 'H2FSLS', sq_shrimp: 'CMSHRIMP', hg_bridge: 'H2FGB', hg_march: 'H2FGBM', hg_slbridge: 'H2FSLGB', hg_sldl: 'CD3',
  core_tap: 'H2FPST', pull_invbent: 'H2FIR', bar_hang: 'H2FSCAP', bar_scap: 'H2FSCAP', bar_top: 'H2FFAH', bar_neg: 'H2FNEG', bar_pullup: 'H2FPU',
  push_wall: 'H2FIP', push_incline: 'FMFI', push_close: 'FMFC', push_decline: 'FMFD', push_archer: 'H2FAP',
  airsquat: 'SQ',
  bendreach: 'PD',
  bentleg: 'PD',
  childpose: 'RD',
  fwdlunge: 'PD',
  highjumper: 'PD',
  hrpu: 'HRP',
  ishoulder: 'SSD',
  lateralleg: 'LLR',
  lsetup: 'CD1',
  mountainclimber: 'CD1',
  overhead: 'RD',
  plank: 'PL',
  powerjump: 'CD1',
  pronerow: 'PD',
  pushup: 'PD',
  rearlunge: 'PD',
  rower: 'PD',
  singlelegpush: 'CD1',
  situp: 'PUSU',
  squatbender: 'PD',
  swimmer: 'CD2',
  tpushup: 'CD2',
  tshoulder: 'SSD',
  turnjump: 'CD2',
  vup: 'CD1',
  windmill: 'PD',
  yshoulder: 'SSD',
  firehydrant: 'FH',
  flutter: 'GYH',
  burpee: 'WBP',
  squatthrust: 'WST',
  '8count': 'MC8',
  jacks: 'MCSSH',
  bearcrawl: 'MCBC',
  medialleg: 'MCHA',
};

const base = (o: Partial<Spec> = {}): Spec => ({ hip: [120, 88], torso: -90, head: -90, ts: 1, arm: A(90, 90), arm2: A(90, 90), leg: LT(120, G, -1, 0), leg2: LT(120, G, -1, 0), ...o });
const LY = G - 2;
const R = (...f: Frame[]) => f;

// ---------- reusable poses ----------
const stand = (o: Partial<Spec> = {}) => base(o);
const hipsHands = { arm: A(125, 40), arm2: A(125, 40) };
const onHips = (o: Partial<Spec> = {}) => base({ ...hipsHands, ...o });
// squat with hands on the ground (burpee/squat-thrust family)
const squatHands = (): Spec => base({ hip: [100, 122], torso: -30, head: -40, arm: AT(148, G - 3, 1), arm2: AT(148, G - 3, 1), leg: LT(128, G, -1, 0), leg2: LT(128, G, -1, 0) });
// front leaning rest (push-up position); neckY = height of the shoulders
const FX = 40, HX = 146;
const plank = (neckY = G - 46, o: Partial<Spec> = {}): Spec => {
  const B = SEG.th + SEG.sh + SEG.torso, ay = G - 9;
  const ang = Math.asin((neckY - ay) / B) / (Math.PI / 180), r = ang * Math.PI / 180;
  const hip: Pt = [FX + (SEG.th + SEG.sh) * Math.cos(r), ay + (SEG.th + SEG.sh) * Math.sin(r)];
  const nx = FX + B * Math.cos(r);
  const hy = neckY > G - 30 ? G - 3 : G - 3;
  return base({ hip, torso: ang, head: ang - 8, arm: AT(nx, hy, 1), arm2: AT(nx, hy, 1), leg: LT(FX, ay, -1, 90), leg2: LT(FX, ay, -1, 90), ...o });
};
const jump = (): Spec => base({ hip: [120, 72], torso: -90, arm: A(-90, -90), arm2: A(-80, -80), leg: LT(118, G - 26, -1, 70), leg2: LT(124, G - 24, -1, 80) });
// lying poses (head on the left, feet on the right)
const supine = (o: Partial<Spec> = {}): Spec => base({ hip: [150, LY], torso: 180, head: 212, arm: A(0, 0), arm2: A(0, 0), leg: Lg(0, 0, -75), leg2: Lg(0, 0, -75), ...o });
// face down, head on the right
const prone = (o: Partial<Spec> = {}): Spec => base({ hip: [70, LY], torso: 0, head: -30, arm: A(0, 0), arm2: A(0, 0), leg: Lg(180, 180, 180), leg2: Lg(180, 180, 180), ...o });
// front view, wide stance
const wide = (o: Partial<Spec> = {}): Spec => base({ hip: [120, 95], arm: A(0, 0), arm2: A(180, 180), leg: LT(150, G, -1, 0), leg2: LT(90, G, -1, 180), ...o });

const lunge = (back: 'near' | 'far', arms: Partial<Spec> = {}): Spec => {
  const front = LT(148, G, -1, 0), rear = LT(88, G - 6, -1, 70);
  return base({ hip: [118, 114], ...hipsHands, leg: back === 'near' ? rear : front, leg2: back === 'near' ? front : rear, ...arms });
};
const fwdlunge = (back: 'near' | 'far'): Spec => {
  const front = LT(150, G, -1, 0), rear = LT(90, G - 6, -1, 70);
  return base({ hip: [122, 114], ...hipsHands, leg: back === 'near' ? rear : front, leg2: back === 'near' ? front : rear });
};

const pushAng = (s: Spec) => s.torso;
const singleLeg = (side: 'near' | 'far', neckY: number): Spec => {
  const p = plank(neckY), a = pushAng(p) + 180 + 24;
  return side === 'near' ? { ...p, leg: Lg(a, a, 150) } : { ...p, leg2: Lg(a, a, 150) };
};

// front-view prone figure (looking at the head) for T-/Y-raises, built from raw joints
const headOn = (hx: number, hy: number, lift: number): Joints => {
  const neck: Pt = [120, G - 3], hip: Pt = [120, G - 14];
  const arm = (s: 1 | -1): Pt[] => [neck, [neck[0] + s * hx * 0.5, neck[1] - lift * 0.5 - hy * 0.5], [neck[0] + s * hx, neck[1] - lift - hy]];
  const leg = (s: 1 | -1): Pt[] => [[hip[0] + s * 8, hip[1]], [hip[0] + s * 8, hip[1]], [hip[0] + s * 8, hip[1]], [hip[0] + s * 8, hip[1]]];
  return { hip, neck, head: [120, G - 14], arm: arm(1), arm2: arm(-1), leg: leg(1), leg2: leg(-1) };
};

// Bent-Leg Body Twist: lying on the back (side view), hips/knees at 90 degrees. The knees swing toward / away
// from the camera, so the thighs foreshorten and drop toward the floor while the shins keep pointing at the feet.
const twist = (phi: number, toward: 1 | -1): Joints => {
  const y = G - 2, hip: Pt = [150, y], neck: Pt = [104, y], s = Math.sin(phi * Math.PI / 180), c = Math.cos(phi * Math.PI / 180);
  const leg = (dx: number, dy: number): Pt[] => {
    const knee: Pt = [150 + dx + 5 * s, y - 32 * c + toward * 6 * s + dy];
    const ank: Pt = [knee[0] + 30, knee[1] + 2], toe: Pt = [ank[0] + 8, ank[1] - 2];
    return [hip, knee, ank, toe];
  };
  return { hip, neck, head: [93, y - 6], arm: [neck, [neck[0] - 4, y + 1], [neck[0] - 9, y + 1]], arm2: [neck, [neck[0] + 8, y - 1], [neck[0] + 16, y - 3]], leg: leg(0, 0), leg2: leg(3, -3) };
};


export const SVG_DEMOS: Record<string, DemoDef> = {
  bendreach: { dur: 3.2, still: 1, frames: R(
    stand({ arm: A(-90, -90), arm2: A(-85, -85) }),
    stand({ hip: [100, 112], torso: -55, head: -60, arm: A(100, 112), arm2: A(95, 108), leg: LT(122, G, -1, 0), leg2: LT(122, G, -1, 0) })) },
  rearlunge: { dur: 4.4, still: 1, frames: R(onHips(), lunge('near'), onHips(), lunge('far')) },
  highjumper: { dur: 2.2, still: 1, frames: R(
    base({ hip: [104, 104], torso: -52, head: -60, arm: A(150, 160), arm2: A(145, 155), leg: LT(124, G, -1, 0), leg2: LT(124, G, -1, 0) }), jump()) },
  rower: { dur: 3.6, still: 1, frames: R(
    supine({ arm: A(180, 180), arm2: A(180, 180) }),
    supine({ hip: [140, G - 3], torso: 270, head: 270, arm: A(332, 338), arm2: A(335, 340), leg: Lg(-55, 77, 0), leg2: Lg(-52, 75, 0) })) },
  squatbender: { dur: 5, still: 3, frames: R(
    onHips(),
    base({ hip: [100, 112], torso: -62, head: -66, arm: A(0, 0), arm2: A(-3, -3), leg: LT(124, G, -1, 0), leg2: LT(124, G, -1, 0) }),
    onHips(),
    base({ hip: [104, 92], torso: -12, head: -20, arm: A(95, 95), arm2: A(88, 88), leg: LT(120, G, -1, 0), leg2: LT(120, G, -1, 0) })) },
  windmill: { view: 'Front view', dur: 5.2, still: 1, frames: R(
    wide(),
    wide({ torso: -190, head: -190, arm: AT(86, G - 6, 1), arm2: A(-62, -62) }),
    wide(),
    wide({ torso: 10, head: 10, arm2: AT(154, G - 6, -1), arm: A(-118, -118) })) },
  fwdlunge: { dur: 4.4, still: 1, frames: R(onHips(), fwdlunge('near'), onHips(), fwdlunge('far')) },
  pronerow: { dur: 3, still: 1, frames: R(
    prone({ torso: -2, head: -25, arm: A(-4, -4), arm2: A(-6, -6) }),
    prone({ torso: -8, head: -28, arm: A(196, -22), arm2: A(200, -18) })) },
  bentleg: { view: 'Knees swing to one side, then the other', dur: 4.8, still: 0, frames: R(twist(0, 1), twist(80, 1), twist(0, 1), twist(80, -1)) },
  powerjump: { dur: 2.6, still: 0, frames: R(squatHands(), jump()) },
  lsetup: { dur: 4.8, still: 1, frames: (() => {
    const lean = (o: Partial<Spec>): Spec => base({ hip: [128, G - 4], torso: -122, head: -125, arm: AT(104, G - 2, 1), arm2: AT(100, G - 2, 1), ...o });
    return R(
      lean({ leg: Lg(-28, -28, -90), leg2: Lg(-24, -24, -90) }),
      lean({ leg: Lg(-112, 8, 20), leg2: Lg(-116, 12, 20), torso: -130, head: -135 }),
      lean({ leg: Lg(-28, -28, -90), leg2: Lg(-24, -24, -90) }),
      lean({ leg: Lg(-120, 14, 20), leg2: Lg(-110, 6, 20), torso: -118, head: -120 }));
  })() },
  singlelegpush: { dur: 5, still: 1, frames: R(singleLeg('near', G - 46), singleLeg('near', G - 16), singleLeg('far', G - 46), singleLeg('far', G - 16)) },
  turnjump: { dur: 4.6, still: 1, frames: R(
    stand(),
    base({ hip: [120, 112], torso: -62, head: -62, arm: AT(152, G - 6, 1), arm2: A(-150, -170), leg: LT(150, G, -1, 0), leg2: LT(88, G - 6, -1, 70) }),
    stand(),
    base({ hip: [120, 112], torso: -62, head: -62, arm2: AT(152, G - 6, 1), arm: A(-150, -170), leg2: LT(150, G, -1, 0), leg: LT(88, G - 6, -1, 70) })) },
  tpushup: { dur: 8, still: 3, frames: R(
    stand(), squatHands(), plank(), plank(G - 16),
    plank(G - 16, { arm: AT(HX + 6, G - 20, 1), arm2: AT(HX + 20, G - 24, 1) }),
    plank(G - 16), plank(), squatHands(), stand()) },
  swimmer: { dur: 1.8, still: 0, frames: R(
    prone({ torso: -6, head: -34, arm: A(-24, -24), arm2: A(-2, -2), leg: Lg(180, 180, 180), leg2: Lg(196, 196, 196) }),
    prone({ torso: -6, head: -34, arm: A(-2, -2), arm2: A(-24, -24), leg: Lg(196, 196, 196), leg2: Lg(180, 180, 180) })) },
  lateralleg: { dur: 3, still: 1, frames: R(
    supine({ head: 212, arm: A(0, 0), arm2: A(180, 180), leg: Lg(0, 0, -20), leg2: Lg(0, 0, -20) }),
    supine({ head: 212, arm: A(0, 0), arm2: A(180, 180), leg: Lg(-38, -38, -60), leg2: Lg(0, 0, -20) })) },
  medialleg: { dur: 3, still: 1, frames: R(
    supine({ arm: A(0, 0), arm2: A(180, 180), leg: Lg(-62, 62, 0), leg2: Lg(0, 0, -20) }),
    supine({ arm: A(0, 0), arm2: A(180, 180), leg: Lg(-62, 62, 0), leg2: Lg(-18, -18, -40) })) },
  ishoulder: { dur: 3, still: 1, frames: R(
    prone({ torso: -1, head: -30, arm: A(-2, -2), arm2: A(-2, -2) }),
    prone({ torso: -8, head: -36, arm: A(-22, -22), arm2: A(-22, -22), leg: Lg(180, 180, 180), leg2: Lg(180, 180, 180) })) },
  tshoulder: { view: 'Seen from the head end', dur: 3, still: 1, frames: R(headOn(62, 0, 0), headOn(62, 0, 26)) },
  yshoulder: { view: 'Seen from the head end', dur: 3, still: 1, frames: R(headOn(40, 18, 0), headOn(40, 18, 26)) },
  '8count': { dur: 9, still: 5, frames: R(
    stand(), squatHands(), plank(), plank(G - 16), plank(),
    plank(G - 46, { leg: LT(FX - 8, G - 16, -1, 90), leg2: LT(FX + 8, G - 9, -1, 90) }), plank(), squatHands(), stand()) },
  hrpu: { dur: 6, still: 2, frames: R(
    plank(), plank(G - 16), plank(G - 16, { arm: AT(HX, G - 17, 1), arm2: AT(HX, G - 17, 1) }), plank(G - 16), plank()) },
  plank: { dur: 2.4, still: 0, frames: (() => {
    const f = (dy: number): Spec => { const p = plank(G - 27 + dy); return { ...p, arm: A(90, 0), arm2: A(90, 0) }; };
    return R(f(0), f(-1.6), f(0));
  })() },
  bearcrawl: { dur: 3.6, still: 0, frames: (() => {
    const b = (nh: number, fh: number, ff: number, bf: number, bh: number, lift = 0): Spec => base({ hip: [100, 108], torso: -4, head: -20,
      arm: AT(nh, G - 2 - lift * (nh > 150 ? 0 : 1), 1), arm2: AT(fh, G - 2, 1), leg: LT(ff, G - 6, -1, 70), leg2: LT(bf, G - 6 - bh, -1, 70) });
    return R(b(160, 134, 70, 94, 0), b(150, 142, 80, 86, 10), b(134, 160, 94, 70, 0), b(142, 150, 86, 80, 10));
  })() },
  jacks: { view: 'Front view', dur: 1.6, still: 1, frames: R(
    base({ hip: [120, 88], arm: A(72, 72), arm2: A(108, 108), leg: LT(125, G, -1, 0), leg2: LT(115, G, -1, 180) }),
    base({ hip: [120, 95], arm: A(-62, -62), arm2: A(-118, -118), leg: LT(150, G, -1, 0), leg2: LT(90, G, -1, 180) })) },
  childpose: { dur: 4.4, still: 1, frames: R(
    base({ hip: [104, 134], torso: -41, head: -55, arm: AT(140, G - 2, 1), arm2: AT(140, G - 2, 1), leg: LT(46, G - 9, -1, 90), leg2: LT(46, G - 9, -1, 90) }),
    base({ hip: [80, 126], torso: -8, head: 14, arm: AT(176, G - 2, 1), arm2: AT(176, G - 2, 1), leg: Lg(41, 180, 180), leg2: Lg(41, 180, 180) })) },
};
Object.assign(SVG_DEMOS, LADDER_SVGS);
