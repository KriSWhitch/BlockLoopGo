# Validation Results: Refine Circular Gameplay

## Pre-change baseline

| Check | Result |
| --- | --- |
| Toolchain | Node.js 22.14.0, npm 10.9.2, Playwright 1.65.1 |
| Playwright installation | Chromium, Firefox and WebKit installed; desktop Chromium/Firefox and mobile Chromium/WebKit configured |
| `npm run typecheck` | Pass |
| `npm run test:unit` | Pass, 64 tests in 9 files; existing Vite config loader warning |
| Browser, build and manual acceptance | Not run at baseline |

## Implementation verification

| Check | Result |
| --- | --- |
| TypeScript | Pass |
| Vitest | Pass, 102 tests in 13 files; existing Vite config loader warning |
| Playwright | Pass, 114 tests across desktop Chromium/Firefox and mobile Chromium/WebKit; 2 intentional desktop skips for the mobile-only touch case |
| Static build | Pass; the root route exports to `out` |
| Static Chromium smoke test | Pass; the normal game starts and scores. The tier-five and playfield query parameters do not activate development fixtures. |
| Appearance | Automated contrast, focus and persistence checks passed for all four palette combinations at 390 × 844, 844 × 390, and 1440 × 900. |
| Collision and trail | Unit probes passed for near-tangent and between-update contact, plus frame partition replay. Browser rendering and Reduced Motion checks passed. |
| Painting and scoring | A deterministic run progressed from tier 1 normally and completed two cycles at tier 5 using production contact and paint logic. The browser check verified repeated feedback and saving the combined total. The unit checks exercised both endpoints of the collision bracket and retained earlier bonuses. |

## Convergence verification (T031–T035, T037)

| Check | Result |
| --- | --- |
| TypeScript and static export | Pass: `npm run typecheck` and `npm run build`. |
| Vitest | 107 passed, including cardinal and seam contact probes at both speeds and five run-level collision/paint order cases across update partitions. The order tests supply controlled solver brackets to exercise exact endpoints while using real motion, paint, and scoring. Interpolation differences within floating-point rounding do not establish precedence over collision. |
| Playwright | 142 passed, 6 intentional input-project skips, across desktop Chromium/Firefox and emulated mobile Chromium/WebKit. |
| Layout and contrast | Ready and Active HUD clear of the ring and gameplay silhouettes at all three reference sizes. Both rendered obstacle shapes have a background separator with at least 3:1 contrast on painted and neutral ring in all four palettes, without changing the solid polygon. |
| Warnings | Identical warning text replaces the live-region child on new cues and Resume; the timing marker is announced when audio is unavailable. These are DOM checks, not screen-reader results. |
| Motion and scoring | Canvas checks cover a real clearance and collision at 844 × 390, jump and trail poses, Reduced Motion, pause and restart, mouse and Space, and emulated touch taps. Cancellation and capture-loss branches use synthetic events. The paint test simulates document visibility changes, confirms that coverage waits for Resume, and saves the combined total. |

## Manual acceptance (T030 and T036)

| Check | Status | Evidence still needed |
| --- | --- | --- |
| Physical phones | Not Run | Android Chrome and iOS Safari: touch, cancellation, rotation and background/resume |
| Physical desktop | Not Run | Keyboard, pointer, appearance, and motion checks on a reference desktop |
| NVDA/Firefox | Not Run | Actual Windows screen-reader sessions at normal pace and tier 5 |
| 60 FPS profiling | Not Run | Reference desktop and phone frame timings during play, not headless measurements |
| First-use usability (SC-004) | Not Run | Five first-time participants; at least four must pass within 30 seconds, including at least two people with low vision |

The verification environment had no running NVDA process, no NVDA executable in the standard installation locations, and no Android or iOS device tooling on `PATH`. The follow-up check also found no connected Android or iOS device. Interactive desktop access was disabled and could not be enabled in the unattended session. The Playwright results above are not evidence of physical device, screen-reader, or participant acceptance.
