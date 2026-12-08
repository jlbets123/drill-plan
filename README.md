# Drill Plan

A mobile-friendly bodyweight military calisthenics app: a short, skippable setup quiz, a 4-week drill plan, a workout player with rep counters and work/rest timers, an exercise library, and progress tracking.

**Live app:** https://jlbets123.github.io/drill-plan/

## Saving your progress

Your setup answers and completed sessions are saved in your browser's `localStorage` (key `drillplan.v2`) on the device and browser you're using. There is no account or server, so your phone and computer keep separate progress, and clearing the browser's site data (or using private browsing) resets it. You can also use "Reset everything" in Settings.

## Run locally

```bash
npm install
npm run dev
```

Production build: `npm run build` (output in `dist/`).

## Deploy

GitHub Pages serves the built site from the `gh-pages` branch (Vite `base` is `/drill-plan/`). To publish an update, run `npm run build` and push the contents of `dist/` (plus an empty `.nojekyll` file) to the `gh-pages` branch.

Screenshots are in `screenshots/`.
