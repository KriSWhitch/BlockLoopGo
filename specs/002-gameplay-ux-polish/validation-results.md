# Validation Results: Full-Screen Endless Run Polish

**Date**: 2026-11-28

This report covers feature `002` only. Results in the [001 baseline report](../001-endless-run/validation-results.md) are historical and do not establish redesign acceptance.

## Automated Checks

| Check | Result |
| --- | --- |
| TypeScript (`npm run typecheck`) | PASS |
| Unit tests (`npm run test:unit`) | PASS — 64 tests |
| Four-project Playwright suite (`npx playwright test --workers=4`) | PASS — 74 passed, 2 skipped; desktop-only touch cases are covered by mobile projects |
| Static export (`npm run build`) | PASS |
| Static export smoke test and development-fixture exclusion | PASS — normal run started from `out/`; `?fixture=tier5` remained at normal tier 1; no fixture references found in exported files |
| Required viewport and rendered geometry cases | PASS — all three required sizes; both barrier patterns at threshold and 2 CSS px overlap on 844 x 390, plus phone/desktop high-contrast pose rendering, across all browser projects |

The browser suite covered Chromium, Firefox, Mobile Chromium, and Mobile WebKit. The two skips are the touch-oriented test on desktop projects, where the corresponding mobile projects exercise the touch flow. Geometry rendering checks wait for the real Phaser canvas to draw before inspecting pixels.

## Manual Release Checks

| Check | Result |
| --- | --- |
| Gameplay-only normal-pace NVDA/Firefox acceptance | NOT RUN — no NVDA/Firefox assistive-technology session was performed |
| Gameplay-only tier-five NVDA/Firefox acceptance | NOT RUN — no NVDA/Firefox assistive-technology session was performed |
| Full NVDA/Firefox settings, score-entry and leaderboard acceptance | NOT RUN — requires an interactive screen-reader session |
| Real Android Chrome and iOS Safari touch/visibility acceptance | NOT RUN — emulated browser tests are not physical-device evidence |
| 60 FPS profiles on physical desktop and phone | NOT RUN — no physical-device profiling was performed |

Record device, operating-system, browser and assistive-technology versions with each manual result. Emulated-browser checks do not substitute for spoken-cue or physical-device evidence.

## Baseline Reconciliation

The [001 baseline report](../001-endless-run/validation-results.md) remains historical and is not used to close these release gates. Automated geometry/rendering coverage now completes 001 T037 and T038; 001 T034, T035 and T036 remain open because their screen-reader and physical-device checks were not performed.
