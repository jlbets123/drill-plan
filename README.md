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

## Exercise demos and credits

Every one of the 37 drills has a small looping demo, all self-hosted (no third-party requests; the CSP stays `default-src 'self'`):

- **7 drills use real photos** (start/end frames crossfaded) from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) by yuhonas, released under the Unlicense / public domain (copy of the license: `public/demos/LICENSE-free-exercise-db.txt`). Push-Up, Squat, Walking Lunge, Mountain Climber, Sit-Up, V-Up (jackknife sit-up) and Overhead Arm Pull. The images are resized to 480x320 WebP (about 150 KB total).
- **The other 30 drills use original animated stick figures** drawn by this project (`src/rig.ts`, `src/demos.ts`): a tiny 2-D skeleton with joint-angle / IK keyframes that is rendered as inline SVG with SMIL animation. No assets, no libraries.
- Photos lazy-load. With `prefers-reduced-motion` on, demos show a still frame with a "Play demo" button.
- Drill names and descriptions follow the public-domain US Army physical readiness field manuals (FM 7-22 / TC 3-22.20).

Demos are illustrations only; stop if something hurts.

Production build: `npm run build` (output in `dist/`).

## Deploy

GitHub Pages serves the built site from the `gh-pages` branch (Vite `base` is `/drill-plan/`). To publish an update, run `npm run build` and push the contents of `dist/` (plus an empty `.nojekyll` file) to the `gh-pages` branch.

Screenshots are in `screenshots/`.
