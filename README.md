# Drill Plan

A mobile-friendly bodyweight military calisthenics app: a short, skippable setup quiz, a 4-week drill plan, a workout player with rep counters and work/rest timers, a drill library with a looping demo for every exercise, and progress tracking. Light theme by default, with a Light / Dark / System toggle in Settings.

**Live app:** https://jlbets123.github.io/drill-plan/

## Saving your progress

Your setup answers and completed sessions are saved in your browser's `localStorage` (key `drillplan.v2`) on the device and browser you're using. There is no account or server, so your phone and computer keep separate progress, and clearing the browser's site data (or using private browsing) resets it. You can also use "Reset everything" in Settings.

## Run locally

```bash
npm install
npm run dev
```

## Themes

Light is the default. Settings has a Light / Dark / System toggle; the choice is saved in `localStorage` under `drillplan.theme`, separate from your progress (`drillplan.v2`), so changing theme never touches your workouts.

## Progression mode (optional)

Off by default; existing plans are unchanged. Turn it on in Settings (or from the offer at the end of setup). The Prep Drill warm-up, conditioning drills and Recovery Drill stay as in Army PT; only the strength block becomes ladder work: Push (8 steps), Pull with no bar (6) or with a pull-up bar (7, toggle), Squat (8), Hinge (5, plus 2 advanced hamstring steps behind a toggle with a safety note) and Core (7). Logic is in `src/progression.ts`, steps in `src/ladders.ts`.

- **Double progression:** rep ranges by goal (build 6–12, lose fat 10–15, PT test/fit 8–15; holds in seconds). Log each set with − / + in the player and rate the exercise after the last set (Too easy / Just right / Too hard). Hitting the target on every set raises it next time (+2 after "Too easy").
- **Move up** after 2 sessions in a row with every set at the top of the range (not rated "Too hard"); the new step restarts at the bottom of the range. **Move down** after 2 sessions in a row with a set below the bottom; failing a new step right after moving up drops back with a slow-tempo bridge. "Too hard" alone never moves you down. "Too easy" offers "Move up now?" on the summary.
- **Placement test** (skippable, falls back on the quiz level): max push-ups, plank hold, squats in 60 s, bridge hold and single-leg bridges, prone rows or dead hang and pull-ups.
- Saved separately under `localStorage` key `drillplan.prog.v1`; progression code never rewrites `drillplan.v2`. "Reset everything" clears both.
- Unit tests for promote/demote and placement: `npm test`.

## Exercise demos and credits

Every one of the 36 drills, and every progression step, has a looping demo (video, photo pair or drawing), all self-hosted (no third-party requests; the CSP is `default-src 'self'` plus `media-src 'self'`). The original stick-figure drawings (`src/rig.ts`, `src/demos.ts`) remain only as a code fallback if a clip is ever missing.

- **Video clips** (`public/clips/`, WebM + MP4 + WebP poster, silent, 480 px wide, each under 300 KB) are cropped excerpts of: official U.S. Army demonstration videos (US Army Physical Fitness School and U.S. Army Holistic Health and Fitness YouTube channels) and U.S. Marine Corps Force Fitness videos on DVIDS (U.S. Government works, public domain, 17 U.S.C. §105); two Wikimedia Commons videos (Burpee, Squat Thrust) under CC BY-SA, which keep their share-alike license; and one Army National Guard "Guard Your Health" video found on YouTube (Flutter Kicks; provenance not independently verified). Sources:
  - U.S. Army: [Preparation Drill](https://www.youtube.com/watch?v=s6HlWmhyHy4) (US Army Physical Fitness School)
  - U.S. Army: [Conditioning Drill 1](https://www.youtube.com/watch?v=znURygmJ3eQ) (US Army Physical Fitness School)
  - U.S. Army: [Conditioning Drill 2](https://www.youtube.com/watch?v=mHMcNbZ5eRU) (US Army Physical Fitness School)
  - U.S. Army: [Shoulder Stability Drill](https://www.youtube.com/watch?v=23H5aUgsTGg) (US Army Physical Fitness School)
  - U.S. Army: [Recovery Drill](https://www.youtube.com/watch?v=Fm9-lRXBxGY) (US Army Physical Fitness School)
  - U.S. Army: [Hip Stability Drill Exercise 1 - Lateral Leg Raise](https://www.youtube.com/watch?v=OqoMSPjQxps) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Hand Release Push Up](https://www.youtube.com/watch?v=A9mr_x879Ug) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Plank Final](https://www.youtube.com/watch?v=d6Yxa7RJvTo) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Squat Final](https://www.youtube.com/watch?v=LDd-6y5wF84) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Pushup Situp Drill Exercise 1 - Pushup Situp Drill](https://www.youtube.com/watch?v=UxMhMqxum9E) (U.S. Army Holistic Health and Fitness)
  - Army National Guard: [Guard Soldier Demonstrates How to Do Flutter Kicks the Right Way](https://www.youtube.com/watch?v=ivepRnKgEGk) (YouTube channel "Guard Your Health" (Army National Guard Chief Surgeon's Office program); source as found)
  - Wikimedia Commons, CC BY-SA 4.0: ["CrossFit Burpee.webm" by Taco fleur (clip cropped and shortened)](https://commons.wikimedia.org/wiki/File:CrossFit_Burpee.webm) (free license, attribution and share-alike)
  - Wikimedia Commons, CC BY-SA 3.0: ["Burpee How To.webm" by Gyglim (squat-thrust portion, cropped and shortened)](https://commons.wikimedia.org/wiki/File:Burpee_How_To.webm) (free license, attribution and share-alike)
  - U.S. Army: [Quadruped Fire Hydrant](https://www.youtube.com/watch?v=kLhQwr3bz2Q) (U.S. Army Holistic Health and Fitness (P3T))
  - U.S. Marine Corps: [Eight Count Body Builders (Marine Corps Force Fitness)](https://www.dvidshub.net/video/558562/eight-count-body-builders) (DVIDS video 558562, VIRIN 171016-M-JT909-005)
  - U.S. Marine Corps: [Side Straddle Hops (Marine Corps Force Fitness)](https://www.dvidshub.net/video/551825/side-straddle-hops) (DVIDS video 551825, VIRIN 170915-M-JT909-003)
  - U.S. Marine Corps: [Bear Crawl (Marine Corps Force Fitness)](https://www.dvidshub.net/video/551361/bear-crawl) (DVIDS video 551361, VIRIN 170914-M-JT909-002)
  - U.S. Marine Corps: [Hip Adduction (Marine Corps Force Fitness)](https://www.dvidshub.net/video/551395/hip-adduction) (DVIDS video 551395, VIRIN 170914-M-JT909-013)
  - U.S. Army: [Incline Pushup](https://www.youtube.com/watch?v=1WaXnLXOAMQ) (U.S. Army Holistic Health and Fitness), used for the High-Incline Push-Up step
  - U.S. Army: [Archer Push Up](https://www.youtube.com/watch?v=8Lp075Q3BGg) (U.S. Army Holistic Health and Fitness)
  - U.S. Marine Corps, 2nd Marine Division: [Follow Me Fitness: Incline Base Push-Up](https://www.dvidshub.net/video/590930/follow-me-fitness-incline-base-push-up) (DVIDS video 590930, video by Cpl. David Delgadillo, Camp Lejeune, Mar 2018)
  - U.S. Marine Corps, 2nd Marine Division: [Follow Me Fitness: Close Base Push-Up](https://www.dvidshub.net/video/592104/follow-me-fitness-close-base-push-up) (DVIDS video 592104, video by Cpl. David Delgadillo)
  - U.S. Marine Corps, 2nd Marine Division: [Follow Me Fitness: Decline Base Push-Up](https://www.dvidshub.net/video/590985/follow-me-fitness-decline-base-push-up) (DVIDS video 590985, video by Cpl. David Delgadillo)
  - U.S. Army: [Squat To Bench Or Box (H2F)](https://www.youtube.com/watch?v=qCj5QXqIW1A) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Stationary Lunge (H2F)](https://www.youtube.com/watch?v=118TIpkD7lA) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Bulgarian Split Squat (H2F)](https://www.youtube.com/watch?v=veNXXP1wBh4) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Single-Leg Squat (H2F)](https://www.youtube.com/watch?v=PGQJCU7hE00) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Glute Bridge (H2F)](https://www.youtube.com/watch?v=gThMvfSe4Wo) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Glute Bridge March (H2F)](https://www.youtube.com/watch?v=ZOWNWH8szDI) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Single Leg Glute Bridge (H2F)](https://www.youtube.com/watch?v=J4UDIYTMpb4) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Plank With Shoulder Tap (H2F)](https://www.youtube.com/watch?v=syOy4Mk2aIc) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Inverted Row (H2F)](https://www.youtube.com/watch?v=VPdINUnKkv4) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Scap Pull-Up (H2F)](https://www.youtube.com/watch?v=yA8ZiO3Jnhw) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Flexed Arm Hang (H2F)](https://www.youtube.com/watch?v=zQALZRyK2P8) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Negative Chin-Up Or Pull-Up (H2F)](https://www.youtube.com/watch?v=VV9DQW0Ki_w) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Pull-Up (H2F)](https://www.youtube.com/watch?v=NbMc6QyJNnE) (U.S. Army Holistic Health and Fitness)
  - U.S. Army: [Conditioning Drill 3: Single-Leg Deadlift](https://www.youtube.com/watch?v=cjhgoa1EDTc) (U.S. Army Holistic Health and Fitness)
  - Wikimedia Commons, CC BY-SA 4.0: [Basic single leg squat (RickyBennison)](https://commons.wikimedia.org/wiki/File:Basic_single_leg_squat.webm) (Wikimedia Commons, "Basic single leg squat.webm" by RickyBennison, CC BY-SA 4.0, cropped and shortened)

  The Marine clips were matched to their DVIDS listings (same descriptions, DoD filenames and VIRINs, Quantico, VA). The appearance of U.S. Department of Defense (DoD) visual information does not imply or constitute DoD endorsement. This project is not affiliated with the U.S. Army or the U.S. Marine Corps.
- **Photo pairs** (`public/demos/`, start and end position, crossfaded) for One-Arm Push-Up, Inverted Row (straight legs), Sliding Leg Curl ("Platform Hamstring Slides") and Nordic Curl Negative come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db), released under the Unlicense (public domain dedication). The Nordic photos show the same movement on a glute-ham pad; at home the ankles go under a couch or a partner's hands.
- **Drawings:** progression steps with no freely licensed footage (Pseudo-Planche Push-Up, Pistol Squat, Towel Door Row, Feet-Elevated Row, Single-Leg Hip Thrust, Hollow Tuck, Hollow Body, Tuck L-Sit, L-Sit, Chest-to-Bar and Archer Pull-Up) use Drill Plan's own stick-figure animations (`src/drawings.ts`).
- The Shrimp Squat clip is cut from ["Basic single leg squat.webm" by RickyBennison](https://commons.wikimedia.org/wiki/File:Basic_single_leg_squat.webm) (Wikimedia Commons, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)), cropped and shortened; the clip stays under CC BY-SA 4.0. The High-Incline Push-Up clip plays the lowering forward and then reversed so the loop starts and ends at the top.
- Clips are `muted loop playsinline preload="none"` and attach their sources only when scrolled near the screen. With `prefers-reduced-motion` on, demos show the poster with a "Play demo" button.
- **Changes from the first version:** Walking Lunge was dropped (no clear loopable footage) and maps to Forward Lunge; Bent-Leg Lateral Raise became the Fire Hydrant. Old ids are mapped to the new ones when saved data loads (`LEGACY_IDS` in `src/data.ts`) and a day never contains the same drill twice.
- Drill names and descriptions follow the public-domain US Army physical readiness field manuals (FM 7-22 / TC 3-22.20).

Demos are illustrations only; stop if something hurts.

Production build: `npm run build` (output in `dist/`).

## Deploy

GitHub Pages serves the built site from the `gh-pages` branch (Vite `base` is `/drill-plan/`). To publish an update, run `npm run build` and push the contents of `dist/` (plus an empty `.nojekyll` file) to the `gh-pages` branch.

Screenshots are in `screenshots/`.
