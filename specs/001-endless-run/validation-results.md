# Validation Results: Endless Run Gameplay

**Date**: 2026-11-28

## Automated Checks

| Check | Result |
| --- | --- |
| TypeScript (`npm run typecheck`) | PASS |
| Unit tests (`npm run test:unit`) | PASS — 50 tests |
| Browser tests (`npx playwright test --workers=4`) | PASS — 54 passed, 2 desktop touch cases skipped because those contexts do not emulate touch |
| Static export (`npm run build`) | PASS |
| Development fixture exclusion | PASS — no tier-five fixture references found in `out/` |
| Development tier-five launcher | PASS — `http://127.0.0.1:3000/?fixture=tier5` returned HTTP 200; server stopped after check |
| Responsive/touch/visibility flows | PASS in Playwright desktop and mobile projects |
| Palette contrast and Phaser palette bridge | PASS in automated browser checks |

## Manual Release Checks

| Check | Result |
| --- | --- |
| NVDA + Firefox normal-pace nonvisual playthrough | NOT RUN — this environment did not provide NVDA or an interactive assistive-technology session |
| NVDA + Firefox tier-five nonvisual playthrough | NOT RUN — same limitation |
| Real score entry, spoken record announcement, and nonvisual leaderboard review | NOT RUN — requires the NVDA/Firefox session above |
| 60 FPS profile on physical desktop and phone | NOT RUN — no physical-device profiling was performed |

The manual checks are release gates for SC-011 and SC-012. Record the NVDA, Firefox, operating-system, and device versions, outcomes for both patterns and Resume Assistance, and any missed or late cues before marking those gates complete. For performance profiles, record the device model, OS, browser, viewport, display refresh rate, and measured result.

## Later Convergence Evidence

The [002 validation report](../002-gameplay-ux-polish/validation-results.md) provides subsequent automated geometry and rendered-playfield evidence for T037 and T038; it does not change the results recorded above. T034-T036 remain open because their screen-reader and physical-device checks have not been performed.
