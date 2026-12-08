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

Every one of the 37 drills has a small looping demo, all self-hosted (no third-party requests; the CSP is `default-src 'self'` plus `media-src 'self'`). Fallback order: Army video clip, then photo, then drawing.

- **28 drills use short silent video clips** cut from official U.S. Army demonstration videos (US Army Physical Fitness School and U.S. Army Holistic Health and Fitness channels). Works of the U.S. Government are public domain (17 U.S.C. §105). Each clip is cropped, has no audio, is 480 px wide, is encoded as WebM (VP9) and MP4 (H.264), and has a WebP poster frame (`public/clips/`, about 5 MB total, each clip under 300 KB). Sources:
  - [Preparation Drill](https://www.youtube.com/watch?v=s6HlWmhyHy4) (US Army Physical Fitness School)
  - [Conditioning Drill 1](https://www.youtube.com/watch?v=znURygmJ3eQ) (US Army Physical Fitness School)
  - [Conditioning Drill 2](https://www.youtube.com/watch?v=mHMcNbZ5eRU) (US Army Physical Fitness School)
  - [Shoulder Stability Drill](https://www.youtube.com/watch?v=23H5aUgsTGg) (US Army Physical Fitness School)
  - [Recovery Drill](https://www.youtube.com/watch?v=Fm9-lRXBxGY) (US Army Physical Fitness School)
  - [Hip Stability Drill Exercise 1 - Lateral Leg Raise](https://www.youtube.com/watch?v=OqoMSPjQxps) (U.S. Army Holistic Health and Fitness)
  - [Hand Release Push Up](https://www.youtube.com/watch?v=A9mr_x879Ug) (U.S. Army Holistic Health and Fitness)
  - [Plank Final](https://www.youtube.com/watch?v=d6Yxa7RJvTo) (U.S. Army Holistic Health and Fitness)
  - [Squat Final](https://www.youtube.com/watch?v=LDd-6y5wF84) (U.S. Army Holistic Health and Fitness)
  - [Pushup Situp Drill Exercise 1 - Pushup Situp Drill](https://www.youtube.com/watch?v=UxMhMqxum9E) (U.S. Army Holistic Health and Fitness)

  The appearance of U.S. Department of Defense (DoD) visual information does not imply or constitute DoD endorsement. This project is not affiliated with the U.S. Army.
- **Walking Lunge uses photos** (start/end frames crossfaded) from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) by yuhonas, released under the Unlicense / public domain (license copy: `public/demos/LICENSE-free-exercise-db.txt`).
- **The other 8 drills use original animated stick figures** drawn by this project (`src/rig.ts`, `src/demos.ts`), rendered as inline SVG with SMIL animation. These are drills where no clear official clip was found (for example Bent-Leg Lateral Raise, Medial Leg Raise, Bear Crawl and the 8-Count Push-Up).
- Clips are `muted loop playsinline preload="none"` and only attach their sources when scrolled near the screen (IntersectionObserver). With `prefers-reduced-motion` on, demos show the poster or still frame with a "Play demo" button.
- Drill names and descriptions follow the public-domain US Army physical readiness field manuals (FM 7-22 / TC 3-22.20).

Demos are illustrations only; stop if something hurts.

Production build: `npm run build` (output in `dist/`).

## Deploy

GitHub Pages serves the built site from the `gh-pages` branch (Vite `base` is `/drill-plan/`). To publish an update, run `npm run build` and push the contents of `dist/` (plus an empty `.nojekyll` file) to the `gh-pages` branch.

Screenshots are in `screenshots/`.
