# Quickstart: Accessibility Visual Refinement

## Prerequisites

- Install the repository's existing dependencies.
- Run Playwright tests through the configured test command so its web server is available.
- Use a keyboard and at least one screen reader for the manual nonvisual checks.

## Automated Validation

1. Run `npm run typecheck`.
   - Expected: no TypeScript errors.
2. Run focused unit tests:
   - `npm run test:unit -- tests/unit/certified-run.test.ts tests/unit/certified-schedule.test.ts tests/unit/pause.test.ts tests/unit/settings.test.ts`
   - Expected: eligible resume, ordinary fallback, progress preservation, cue order, both preference defaults, and persistence pass.
3. Run focused browser tests:
   - `npm run test:e2e -- tests/e2e/encounters.spec.ts tests/e2e/accessibility.spec.ts tests/e2e/playfield.spec.ts tests/e2e/settings.spec.ts`
   - Expected: fresh safe resume, two-stage cues, visual-toggle independence, contrast variants, and responsive presentation pass on configured browser projects.
4. Run `npm run build`.
   - Expected: production build succeeds without adding dependencies or a backend.

## Manual Resume Scenarios

1. Verify Resume Assistance is off by default and On-screen obstacle notices are on by default. Change each preference, reload with local storage available, and confirm both selections persist.
2. Enable Resume Assistance. For each profile/pattern pair in the current matrix, arrange a deterministic encounter and pause after its warning is published, while grounded and neutral, before jumping, and while the safe response opportunity remains open.

   | Difficulty profile | Jump-required encounters |
   |---|---|
   | Standard | Kiosk, Tower, Low Aircraft, Spire, Kiosk + High Aircraft (compound) |
   | Simplified | Kiosk, Tower, Low Aircraft, Spire |

   Standalone Mid Aircraft and standalone High Aircraft are no-action encounters and are not resume-trial cases. Cover each of the nine matrix pairs once, then repeat Standard/Kiosk for a minimum of 10 eligible trials total. If the supported profile/pattern matrix changes, update it here and test every pair at least once, with a total of at least 10 trials.
3. Resume in each trial. Confirm the player returns to a safe point before the same encounter, receives a fresh warning and the full response opportunity, and is not immediately hit.
4. Verify score, tier, painted progress, and completed-lap rewards did not change during any replayed segment.
5. Repeat with assistance disabled, after the safe start has passed, during a jump, and during a no-action encounter. Confirm ordinary Resume and no schedule mutation.
6. Exercise a case where renewal would disrupt a promised neighboring encounter. Confirm ordinary Resume is used.

## Manual Cue and Screen-Reader Scenarios

1. Enable On-screen obstacle notices and play each isolated obstacle plus a compound encounter in Standard and Simplified.
2. Confirm the early notice identifies the obstacle and response, then the jump-opening cue serves as the near signal. Confirm a no-action encounter receives a close signal without a jump instruction.
3. Confirm each cue has at most eight words, combined notices name both obstacles, and no cue appears only at collision.
4. Disable visual notices and repeat with a screen reader. Confirm visual text disappears while spoken warnings and near/action-opening information remain ordered.
5. Exercise a delayed publication and multiple warnings. Confirm the promised warning lead and encounter order remain intact.

## Manual Palette and Layout Scenarios

1. Check Light Standard and Light High Contrast at 390 × 844, 844 × 390, and 1440 × 900.
2. Measure text, graphical-object, control-boundary, and focused/unfocused indicator contrast as described in [research.md](./research.md).
3. Confirm the ball, obstacles, painted track, and unpainted track are distinguishable without relying on hue. Verify the ball and obstacles have dark visible outlines and painted track is not nearly black.
4. Confirm both Dark variants retain their existing appearance.
5. In a five-player review, check whether at least four players identify the ball, track states, and obstacles within five seconds in both Light variants.

## Production Performance Check

1. Run `npm run build`, then serve the generated `out/` directory with a local static-file server. This project uses `output: "export"`, so `npm run start` (`next start`) is not supported. Do not use the development server for this check.
2. On the same unthrottled host, use the configured Playwright `chromium` project at 1440 × 900 and `mobile-chromium` project at 390 × 844. Keep each page foregrounded and close other CPU-heavy work. The mobile project is Pixel 7 viewport emulation, not a physical-device benchmark.
3. In each project, run active Standard gameplay with Light High Contrast and On-screen obstacle notices enabled. Allow a 5-second warm-up, then sample `requestAnimationFrame` intervals for 60 seconds.
4. Pass each project when at least 95% of sampled intervals are no longer than 16.7 ms and none exceeds 100 ms. Record the host, browser project, viewport, percentage within budget, and maximum interval. If the sample fails, rerun once under the same conditions before treating it as a regression.

### Recorded Results

Measured 2026-11-30 on a local Windows host with Chromium 159.0.8154.6 in headed mode. The production export was served locally. Each project used a 5-second warm-up followed by 60 seconds of active Standard gameplay with Light High Contrast and on-screen notices enabled.

| Browser project | Viewport | Samples | At or under 16.7 ms | Maximum interval | Result |
|---|---:|---:|---:|---:|---|
| chromium | 1440 × 900 | 8,422 | 100% | 7.3 ms | Pass |
| mobile-chromium (Pixel 7 emulation) | 390 × 844 | 8,403 | 99.98% | 48.7 ms | Pass |

Both projects meet SC-006. The mobile result is viewport emulation and is not a physical-device benchmark. The automated test suites, typecheck, and production build also passed. Manual screen-reader walkthrough and five-player review remain outstanding.
