import { TestResult } from './progression';

export type TestKey = keyof TestResult;
export interface PTest {
  key: TestKey; name: string; group: string;
  /** Id passed to <Demo>: an existing self-hosted clip. */
  demo: string; unit: 'reps' | 'seconds';
  /** 'up' = stopwatch counting up (stop when form breaks); 'down60' = 60 s countdown. */
  timer?: 'up' | 'down60';
  cue: string; how: string;
}

const PUSH: PTest = { key: 'pushups', name: 'Max push-ups', group: 'Push', demo: 'pushup', unit: 'reps',
  cue: 'As many strict reps as you can', how: 'Hands just wider than shoulders, body straight. Lower until your chest is a fist from the floor, then press up to straight arms. Stop when your form breaks.' };
const INCLINE: PTest = { key: 'inclineMax', name: 'Max incline push-ups', group: 'Push', demo: 'push_incline', unit: 'reps',
  cue: 'Hands on a counter or table', how: 'Hands on a sturdy counter or table, body straight. Lower your chest to the edge and press back up. Count every good rep.' };
const PLANK: PTest = { key: 'plankSecs', name: 'Forearm plank', group: 'Core', demo: 'plank', unit: 'seconds', timer: 'up',
  cue: 'Hold until your hips sag', how: 'Forearms under the shoulders, body straight from head to heels. Brace your abs and glutes. Start the timer, and stop it when your hips sag or pike.' };
const SQUATS: PTest = { key: 'squats60', name: 'Squats in 60 seconds', group: 'Squat', demo: 'airsquat', unit: 'reps', timer: 'down60',
  cue: 'As many as you can in 60 s', how: 'Feet shoulder-width. Sit the hips back and down until the thighs are parallel, then stand tall. Start the 60-second countdown and count your reps.' };
const BRIDGE: PTest = { key: 'bridgeSecs', name: 'Glute bridge hold', group: 'Hinge', demo: 'hg_bridge', unit: 'seconds', timer: 'up',
  cue: 'Hold with hips level, up to 60 s', how: 'Lie on your back, knees bent, feet flat near your hips. Squeeze the glutes and lift the hips until your body is straight from shoulders to knees. Start the timer and stop it when the hips drop.' };
const SLBRIDGE: PTest = { key: 'slBridge', name: 'Single-leg bridges', group: 'Hinge', demo: 'hg_slbridge', unit: 'reps',
  cue: 'Weaker side, hips level', how: 'One foot flat, the other leg held up. Drive through the planted heel to lift the hips level, then lower. Count reps on your weaker side.' };
const HANG: PTest = { key: 'hangSecs', name: 'Dead hang', group: 'Pull', demo: 'bar_hang', unit: 'seconds', timer: 'up',
  cue: 'Straight arms', how: 'Grip the bar shoulder-width, palms away, and hang with straight arms, shoulders active. Start the timer and stop it before your grip fails.' };
const PULLUPS: PTest = { key: 'pullups', name: 'Max pull-ups', group: 'Pull', demo: 'bar_pullup', unit: 'reps',
  cue: 'Chin over the bar, no kipping', how: 'From a dead hang, pull until your chin clears the bar without kicking, then lower to straight arms. Count every strict rep.' };
const PRONE: PTest = { key: 'proneRows', name: 'Prone rows in a row', group: 'Pull', demo: 'pronerow', unit: 'reps',
  cue: 'Slow, squeeze the shoulder blades', how: 'Lie face down, arms overhead slightly off the ground. Pull the elbows back until your hands are near the shoulders, squeezing the shoulder blades, then extend. Count reps in a row.' };

/** Ordered tests for the guided placement. Incline push-ups appear only after 0 push-ups. */
export function placementTests(bar: boolean, pushups: number | undefined): PTest[] {
  return [PUSH, ...(pushups === 0 ? [INCLINE] : []), PLANK, SQUATS, BRIDGE, SLBRIDGE, ...(bar ? [HANG, PULLUPS] : [PRONE])];
}
