# Validation: Refine Gameplay Presentation

## Pre-004 baseline

Captured from the working tree over `main` at `1a0f3fc` (65 status entries before implementation). This includes uncommitted gameplay work, not just the committed source. SHA-256:

- `motion-spans.ts`: `09F9011DD3F9856A3E9DDD96DDEA2128B4F4266B0651630BBD7B14F852C65CBA`
- `globals.css`: `F6A1545C808AD6CE8F5423644F238E6C1D878E7F9BC873816EDB1777DDC326D7`

Production `jumpPose` sampled at tier 1 (0.20 turns/s, 0.072 degrees/ms), with a 132 px reference orbit for the pixel conversion. Offset is inward from the grounded ball center.

| Time (ms) | Angle advanced (degrees) | Offset (track radii) | Offset (px) |
| ---: | ---: | ---: | ---: |
| 0 | 0 | 0 | 0 |
| 120 | 8.64 | 0.096 | 12.672 |
| 240 | 17.28 | 0.192 | 25.344 |
| 360 | 25.92 | 0.288 | 38.016 |
| 460 | 33.12 | 0.368 | 48.576 |
| 580 | 41.76 | 0.272 | 35.904 |
| 700 | 50.40 | 0.176 | 23.232 |
| 820 | 59.04 | 0.080 | 10.560 |
| 920 | 66.24 | 0 | 0 |

Light reference captures at 390 × 844 in Chromium, using the Theme and High contrast settings as in `appearance.spec.ts`: `004-baseline-light.png` and `004-baseline-light-high-contrast.png` in the session's persistent `files` directory.

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run test:unit` | 107 passed across 13 files |
| Playwright `jump-motion`, `playfield`, `track-paint` across configured projects | 47 passed, 4 skipped, 1 failed. Mobile WebKit tap reported 0.1371 radii against a minimum of 0.14 at its sampled frame. |
| Physical Android, iOS and desktop; 60 Hz profiling; NVDA/Firefox; participant comparisons | Not Run |

## Responsive layout (US1)

- `npm run test:unit`: 108 passed. The solid ball and barrier shapes are shared with collision and fit uniformly in the measured playfield slot.
- Chromium and mobile Chromium: 52 passed, 2 input-specific skips across playfield, jump, Pause, and accessibility regressions. Reference layouts measured score centering, gaps, controls, solid size budgets, and unchanged mid-jump motion after viewport rotation.
- Firefox and mobile WebKit: new layout, focus, and rotation checks passed. Firefox Pause checks passed after switching the test from synthetic click dispatch to trusted keyboard activation; the synthetic Settings dispatch crashed the test page.
- `npm run build` and `npm run typecheck`: passed; static export generated.

The development-only `playfield` fixture supports `grounded`, `threshold`, and `under` poses with optional paint. Add a new reference pose by extending the allowed pose set in `RunPanel` and mapping its normalized offset in `tests/fixtures/playfield.ts`. Do not use this fixture for progression proof.

## Integrated gameplay and appearance

| Criterion | Automated evidence | Remaining evidence |
| --- | --- | --- |
| SC-001 | Reference-viewport browser checks cover centered score, control spacing, compact playfield, Pause without the coverage readout, coverage on Resume, and unchanged mid-jump trajectory on rotation. | Physical device checks not run. |
| SC-002 | Browser contrast checks cover all four palette combinations at the reference sizes and confirm higher primary-text contrast in High Contrast Light. Rendered grayscale pixel checks cover both barriers and the bird on neutral and painted tracks at all three reference sizes, using their actual neighboring surfaces. | Participant grayscale identification and blinded Light comparisons not run. |
| SC-003 | Max hold apex `0.4064` radii (+10.4%); descent from `0.368` radii takes `350.5 ms` (-23.8%); total airtime `895.0 ms` (previously `920 ms`). Both barriers use the inner ring tangent; solver and browser cover grounded bird clearance and airborne bird contact. | Physical device checks not run. |
| SC-004 | Unit tests cover bounded partition-independent samples and monotonic fade. Browser tests cover the jump path, resize, an unchanged rendered trail while paused at the apex, restart, and the same collision score (69) with and without Reduced Motion. | Physical 60 Hz trail recording and 60 FPS profiling not run. |
| SC-005 | Queue peaks `1/2/2/3/3`; tier-5 barrier/bird order and jump windows checked with the continuous solver. Normal tier-1 start test reaches tier 5, earns two tier-5 paint bonuses, and plays three more full laps at the cap. Overlapping-bracket paint tests cover order and update partitions. | None for the ordinary production simulation replay. |
| SC-006 | Browser tests cover input, focus, navigation, settings persistence, renewed visual and nonvisual cues after an assisted barrier Resume, frozen score during added approach time, no retiming for the bird, and the next warning in order. Unit tests cover two renewed markers with the same encounter ID and frozen ordinary progress. Production HTTP smoke test confirms fixture query parameters cannot activate fixtures. | Physical input checks and NVDA/Firefox not run. |

## Automated runs

- Integrated implementation: 127 Vitest tests passed; the full four-project Playwright run passed 182 tests with 6 platform-specific skips. The separate appearance run passed all 16 cases. Type checking and the production static export passed.
- Follow-up focused run: 28 passed across Chromium, Firefox, mobile Chromium and mobile WebKit, covering bird contrast, trail pause/restart and Reduced Motion, assisted Resume, and landscape barrier contrast. Type checking, all 127 unit tests, and the production export passed again.
- Expanded focused run: 36 passed across the same four projects, adding portrait and desktop rendered barrier measurements. Type checking passed after the test expansion. This was not a rerun of the full browser suite.
- Full browser rerun after the expansion (`npx playwright test --workers=4 --reporter=dot`): 206 passed, 6 platform-specific skips, no failures across all four projects.

## Inherited behavior and release checks

The automated review against [feature 003](../003-refine-circular-gameplay/spec.md) ties the inherited behavior to the following regressions:

- `pause.spec.ts`: pause freezes the score, Settings returns to the paused attempt, backgrounding cancels the Resume countdown, and restarting does not require reloading.
- `run-paint.test.ts` and `track-paint.spec.ts`: paint is excluded from paused and assisted time, ordinary play can earn repeated bonuses at tier 5, and the combined result is stored after pausing. The collision precedence tests cover overlapping contact ranges and preserve already earned bonuses.
- `leaderboard.test.ts`, `leaderboard.spec.ts`, and `appearance.spec.ts`: qualification, submitted scores, saved records, and persisted appearance settings remain covered.

| Manual release check | Status |
| --- | --- |
| Android Chrome and iOS Safari: input, orientation, focus, 60 Hz trail recording and 60 FPS profiling | Not Run; no connected Android or iOS device was detected. |
| Representative desktop: input, focus, 60 Hz trail recording and 60 FPS profiling | Not Run; Windows 11 Pro reported a 1920 × 1080 desktop at 144 Hz. That is the display mode, not the browser viewport or a frame-timing measurement. |
| NVDA/Firefox at ordinary pace and tier 5: controls, score, warnings, timing cues and ordinary/assisted Resume | Not Run; no local NVDA installation was detected. |
| Five participants on phones, including at least two people with low vision: grayscale identification in all four palettes and blinded comparisons of both Light variants | Not Run |

Browser emulation is not a substitute for these checks. T029 and T030 remain open, so the final release review (T031) remains open as well.
