/** Progression ladders: each ladder is an ordered list of bodyweight steps, easiest first. */
export type LadderId = 'push' | 'pull' | 'bar' | 'squat' | 'hinge' | 'core';
export interface Step {
  id: string; name: string; unit: 'reps' | 'secs'; perSide?: boolean; how: string;
  /** Id passed to <Demo>: the step's own clip/photo id, or an existing drill id. */
  demo: string;
  /** Set when the demo shows a related base movement rather than this exact step. */
  approx?: boolean;
  advanced?: boolean;
}
export interface Ladder { id: LadderId; name: string; steps: Step[]; }

export const LADDERS: Record<LadderId, Ladder> = {
  push: { id: 'push', name: 'Push', steps: [
    { id: 'push_wall', name: 'High-Incline Push-Up', unit: 'reps', demo: 'push_wall', how: 'Hands on a wall, kitchen counter or sturdy rail at chest height, a little wider than shoulders. Walk the feet back until the body is a straight line. Lower the chest to your hands, then press away. Keep the hips in line.' },
    { id: 'push_incline', name: 'Incline Push-Up', unit: 'reps', demo: 'push_incline', how: 'Hands on a sturdy box, bench or step about knee height. Body straight from head to heels. Lower until the chest nearly touches the edge, elbows about 45° from the body, then press back up.' },
    { id: 'push_std', name: 'Push-Up', unit: 'reps', demo: 'pushup', how: 'Hands just wider than shoulders, body straight. Lower until the upper arms are parallel to the ground or the chest is a fist from the floor, then press up to full arm extension.' },
    { id: 'push_close', name: 'Close-Hand Push-Up', unit: 'reps', demo: 'push_close', how: 'Hands close together under the chest (a few inches apart, or a diamond if your wrists like it). Elbows stay tucked along the ribs. Lower the chest to the hands and press back up.' },
    { id: 'push_decline', name: 'Decline Push-Up', unit: 'reps', demo: 'push_decline', how: 'Feet up on a box, bench or step, hands on the floor under the shoulders. Keep the body straight and lower the chest toward the floor, then press up. Higher feet = harder.' },
    { id: 'push_archer', name: 'Archer Push-Up', unit: 'reps', perSide: true, demo: 'push_archer', how: 'Very wide hands. Lower toward one hand while the other arm straightens out to the side, then press back to the middle. Alternate sides; count reps per side.' },
    { id: 'push_pplanche', name: 'Pseudo-Planche Push-Up', unit: 'reps', demo: 'push_pplanche', how: 'Push-up position with hands turned out and placed by the lower ribs, shoulders leaning forward past the hands. Hold that lean while you lower and press. Go slow; wrists warm.' },
    { id: 'push_onearm', name: 'One-Arm Push-Up (wide feet)', unit: 'reps', perSide: true, demo: 'push_onearm', how: 'Feet wide, one hand under the chest, the other behind your back. Brace hard so the hips stay square and lower under control, then press up. Count reps per side.' },
  ] },
  pull: { id: 'pull', name: 'Pull', steps: [
    { id: 'pull_prone', name: 'Prone Row', unit: 'reps', demo: 'pronerow', how: 'Lie face down, arms overhead, slightly off the ground. Pull the elbows down and back toward the hips, squeezing the shoulder blades, then reach forward again.' },
    { id: 'pull_traise', name: 'T-Raise', unit: 'reps', demo: 'tshoulder', how: 'Face down, arms out to the sides, thumbs up. Lift the arms by squeezing the shoulder blades together, pause, and lower. No neck strain.' },
    { id: 'pull_door', name: 'Towel Door Row', unit: 'reps', demo: 'pull_door', how: 'Loop a strong towel around both handles of a sturdy, closed door (pull it toward you so it latches). Hold the ends, lean back with straight arms, then row your chest to the door. Walk the feet closer to the door to make it harder.' },
    { id: 'pull_invbent', name: 'Inverted Row (knees bent)', unit: 'reps', demo: 'pull_invbent', how: 'Lie under a sturdy table or low bar, hands just wider than shoulders, knees bent and feet flat. Pull the chest to the edge/bar keeping hips up, then lower. Test that the table cannot tip first.' },
    { id: 'pull_invstraight', name: 'Inverted Row (straight legs)', unit: 'reps', demo: 'pull_invstraight', how: 'Same as the bent-knee row but legs straight and heels on the floor, body one straight line. Pull the chest to the bar, squeeze, lower under control.' },
    { id: 'pull_feetup', name: 'Feet-Elevated Inverted Row', unit: 'reps', demo: 'pull_feetup', how: 'Straight-leg inverted row with the heels raised on a chair or step so the body is level. Pull the chest to the bar and lower slowly.' },
  ] },
  bar: { id: 'bar', name: 'Pull-up bar', steps: [
    { id: 'bar_hang', name: 'Dead Hang', unit: 'secs', demo: 'bar_hang', how: 'Grip the bar shoulder-width, palms away, and hang with straight arms. Shoulders active (not shrugged to the ears), legs still. Step down before the grip fails.' },
    { id: 'bar_scap', name: 'Scap Pull-Up', unit: 'reps', demo: 'bar_scap', how: 'From a dead hang, keep the arms straight and pull the shoulder blades down and back so your body rises an inch or two. Pause, then relax back to the hang.' },
    { id: 'bar_top', name: 'Top Hold (flexed-arm hang)', unit: 'secs', demo: 'bar_top', how: 'Step or jump up so the chin is over the bar, then hold there with elbows bent and shoulders down. Lower slowly when you cannot hold the chin above the bar.' },
    { id: 'bar_neg', name: 'Negative Pull-Up', unit: 'reps', demo: 'bar_neg', how: 'Step up to the top position, chin over the bar, then lower yourself as slowly as you can (aim for 5 seconds) to a straight-arm hang. Step back up and repeat.' },
    { id: 'bar_pullup', name: 'Pull-Up', unit: 'reps', demo: 'bar_pullup', how: 'Dead hang, palms away. Pull until the chin clears the bar, without kicking, then lower all the way to straight arms.' },
    { id: 'bar_c2b', name: 'Chest-to-Bar Pull-Up', unit: 'reps', demo: 'bar_c2b', how: 'A strict pull-up that keeps going until the upper chest touches the bar. Lean back slightly at the top and lower under control.' },
    { id: 'bar_archer', name: 'Archer Pull-Up', unit: 'reps', perSide: true, demo: 'bar_archer', how: 'Wide grip. Pull toward one hand while the other arm straightens along the bar, lower, and alternate. Count reps per side.' },
  ] },
  squat: { id: 'squat', name: 'Squat', steps: [
    { id: 'sq_box', name: 'Box Squat', unit: 'reps', demo: 'sq_box', how: 'Stand in front of a chair or bench, feet shoulder-width. Sit back and down until you lightly touch the seat, without dropping, then stand up through the whole foot.' },
    { id: 'sq_std', name: 'Squat', unit: 'reps', demo: 'airsquat', how: 'Feet shoulder-width, arms forward for balance. Sit the hips back and down until the thighs are parallel or lower, knees tracking over the toes, then stand tall.' },
    { id: 'sq_tempo', name: 'Tempo Squat (3 s down, 1 s pause)', unit: 'reps', demo: 'airsquat', how: 'A normal squat, but take 3 full seconds to lower, pause 1 second at the bottom without bouncing, then stand up.' },
    { id: 'sq_split', name: 'Split Squat', unit: 'reps', perSide: true, demo: 'sq_split', how: 'Long staggered stance, hands on hips. Keep the feet where they are and lower straight down until the back knee nearly touches the floor, then stand. Count reps per side.' },
    { id: 'sq_bulgarian', name: 'Bulgarian Split Squat', unit: 'reps', perSide: true, demo: 'sq_bulgarian', how: 'Rear foot on a bench or chair behind you, front foot far enough forward that the knee stays over the foot. Lower until the front thigh is about parallel, then drive up.' },
    { id: 'sq_apistol', name: 'Assisted Pistol Squat', unit: 'reps', perSide: true, demo: 'sq_apistol', how: 'Stand on one leg holding a door frame or post. Reach the free leg forward and squat down as low as you can control, using the hands only as much as needed, then stand.' },
    { id: 'sq_shrimp', name: 'Shrimp Squat', unit: 'reps', perSide: true, demo: 'sq_shrimp', how: 'Stand on one leg, bend the other knee so the foot is behind you. Lower until the back knee touches the floor (a folded towel helps), then stand up on the front leg.' },
    { id: 'sq_pistol', name: 'Pistol Squat', unit: 'reps', perSide: true, demo: 'sq_pistol', how: 'One-leg squat with the free leg held straight in front, all the way down and back up without help. Arms forward for balance.' },
  ] },
  hinge: { id: 'hinge', name: 'Hinge', steps: [
    { id: 'hg_bridge', name: 'Glute Bridge', unit: 'reps', demo: 'hg_bridge', how: 'Lie on your back, knees bent, feet flat near the hips. Squeeze the glutes and lift the hips until the body is straight from shoulders to knees, pause, and lower.' },
    { id: 'hg_march', name: 'Glute Bridge March', unit: 'reps', perSide: true, demo: 'hg_march', how: 'Hold the top of a glute bridge and lift one foot a few inches, then the other, without letting the hips drop or twist. Count marches per side.' },
    { id: 'hg_slbridge', name: 'Single-Leg Glute Bridge', unit: 'reps', perSide: true, demo: 'hg_slbridge', how: 'One foot flat, the other leg straight up or held out. Drive through the planted heel to lift the hips level, pause, lower. Count reps per side.' },
    { id: 'hg_sldl', name: 'Single-Leg Deadlift', unit: 'reps', perSide: true, demo: 'hg_sldl', how: 'Stand on one leg with a soft knee. Hinge at the hip, reaching the hands to the floor as the free leg goes straight back, then squeeze the glute to stand. Hips stay square.' },
    { id: 'hg_slthrust', name: 'Single-Leg Hip Thrust', unit: 'reps', perSide: true, demo: 'hg_slthrust', how: 'Upper back against the edge of a couch or bench, one foot planted. Drive the hips up until level with the shoulders, pause, lower. Count reps per side.' },
    { id: 'hg_slide', name: 'Sliding Leg Curl', unit: 'reps', advanced: true, demo: 'hg_slide', how: 'Lie on your back with heels on a towel or sliders on a smooth floor, knees bent. Lift the hips if you can, slide the heels away until the legs are nearly straight, then pull them back in, keeping the hips up.' },
    { id: 'hg_nordic', name: 'Nordic Curl Negative', unit: 'reps', advanced: true, demo: 'hg_nordic', how: 'Kneel on a pad with the ankles anchored under a sturdy couch or a partner. Body straight from knees to head, lower forward as slowly as you can, catch yourself with the hands, and push back up.' },
  ] },
  core: { id: 'core', name: 'Core', steps: [
    { id: 'core_plank', name: 'Forearm Plank', unit: 'secs', demo: 'plank', how: 'Forearms under the shoulders, body straight from head to heels. Brace the abs and squeeze the glutes; do not let the hips sag.' },
    { id: 'core_tap', name: 'Shoulder-Tap Plank', unit: 'secs', demo: 'core_tap', how: 'High plank on straight arms, feet a little wide. Tap one shoulder with the opposite hand, then switch, keeping the hips as still as possible.' },
    { id: 'core_hollowtuck', name: 'Hollow Tuck Hold', unit: 'secs', demo: 'core_hollowtuck', how: 'On your back, press the low back into the floor, lift the shoulders and pull the knees toward the chest with arms reaching forward. Hold without the low back lifting.' },
    { id: 'core_hollow', name: 'Hollow Body Hold', unit: 'secs', demo: 'core_hollow', how: 'Low back pressed into the floor, arms overhead and legs straight, both lifted a few inches. Hold the banana shape. Bend the knees if the back arches.' },
    { id: 'core_vup', name: 'V-Up', unit: 'reps', demo: 'vup', how: 'Lie flat, arms overhead. Lift straight legs and torso together, reaching the hands toward the feet, then lower under control.' },
    { id: 'core_tucklsit', name: 'Tuck L-Sit', unit: 'secs', demo: 'core_tucklsit', how: 'Sit between two sturdy chairs or on the floor with hands by the hips. Press down to lift the hips and feet, knees tucked to the chest. Hold.' },
    { id: 'core_lsit', name: 'L-Sit', unit: 'secs', demo: 'core_lsit', how: 'Same as the tuck L-sit with the legs straight out in front, parallel to the floor. Shoulders down, arms locked.' },
  ] },
};

export const STEP_BY_ID: Record<string, Step & { ladder: LadderId; index: number }> = Object.fromEntries(
  Object.values(LADDERS).flatMap(l => l.steps.map((s, index) => [s.id, { ...s, ladder: l.id, index }])));

/** Steps the user can reach, given the advanced-hinge toggle. */
export const stepsOf = (id: LadderId, advanced = false) => LADDERS[id].steps.filter(s => advanced || !s.advanced);
