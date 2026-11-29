# Feature 005 Validation Results

## Pre-extraction baseline (T002)

Captured on Windows with Node `v22.14.0`, npm `10.9.2`, and Next.js `16.4.6`. The existing dirty runtime was left intact. HEAD: `1a0f3fc9f7d720397f5a11ed3b47fea842b6ec4b`; tracked patch fingerprint (`git diff --binary | git hash-object --stdin`, after T001 setup): `6c799e86c283ddd414c656ef98d45b26ad8d4c8a`. The sorted manifest of file SHA-256 and relative path for every file under `src`, `tests`, and `scripts`, including untracked files, hashed with `git hash-object --stdin`: `baea30ce61301af2b9b7cdf388be9d5f05802541`.

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass. |
| `npm run test:unit` | Pass: 127 tests in 15 files. Existing Vitest config-loader warning. |
| `PLAYWRIGHT_PORT=3120`, `npm run test:e2e -- --workers=4` | Pass: 206 tests, six intentional skips across Chromium, Firefox, mobile Chromium, and mobile WebKit. Mouse capture skips the two mobile projects; two touch-only tests each skip the two desktop projects. |
| `npm run build` | Pass: `/` and `/_not-found` are static; `out/index.html` exists. |

### Light comparison inputs

Local artifacts are in `docs/temp/feature-005-light-baseline/`, which is ignored and not cleared by Playwright. Keep the filenames out of the participant views. Chromium rendered each at 1440 x 900, device scale factor 1, with Reduced Motion on for matched poses and no dev indicator. Ready uses `/` and shows **Start run**; Active uses `/?fixture=playfield&pattern=bird&pose=grounded&paint=1` and shows the grounded ball, painted/unpainted track, hazard, and active controls.

| Artifact | SHA-256 |
| --- | --- |
| [light-ready.png](../../docs/temp/feature-005-light-baseline/light-ready.png) | `624A2B6E959A3FB000A2B549C2D861807C2BA33BF96378577EB0435446006390` |
| [light-active.png](../../docs/temp/feature-005-light-baseline/light-active.png) | `9E8C03B7FF88E7EDA449626AF8A9BF01205C99A86A392E7014EF4F721BF4DF68` |
| [light-high-contrast-ready.png](../../docs/temp/feature-005-light-baseline/light-high-contrast-ready.png) | `ADF5FC136ED2B5B8C3F7CE9C35DDDA29F49AEFA6B50D830612869AA10F2A8BA1` |
| [light-high-contrast-active.png](../../docs/temp/feature-005-light-baseline/light-high-contrast-active.png) | `4557E6BDDC68C34EF9555A840DADF76E7E1F8987803AD78F5C3931A38E0C2067` |

The baseline does not validate any revised gameplay. Physical device, screen-reader, and participant acceptance: **Not Run**.

## Behavior-preserving extraction checkpoint (T006)

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass. |
| `npm run test:unit` | Pass: all 127 tests in 15 files. Same Vitest config-loader warning as the baseline. |
| `PLAYWRIGHT_PORT=3120`, `npm run test:e2e -- --workers=4` | Pass: 206 tests, the same six project-specific input skips as the baseline. |
| `npm run build` | Pass: `/` and `/_not-found` remain static. |
| Legacy imports | No references to the retired runtime path in source, tests, or scripts. Historical documents remain untouched. |

These are inherited regressions only, not evidence for the revised obstacle catalog, accessibility profile, reuse acceptance, or manual release gates.

## US1 contract coverage started

- 30 tests passed across the motion, geometry and contact suites. New cases cover intermediate release height, fixed ball size across poses and viewports, and a test-authored counter-moving polygon reference with a seam crossing, between-frame contact and update partitions. The reference polygons are not the production catalog.
- The new Jump-only navigation test passed in all four Playwright projects. The inherited jump-motion tests cover mouse cancellation, keyboard ownership and mobile tap behavior.

## Standard simulation and rule checkpoint (T007, T010-T013)

- `npm run test:unit`: **Pass**, 148 tests in 15 files. Independently checked grounded Mid and High Aircraft passage at and away from the seam with a speed change, and moving contact with a matched jump and split updates. Verified the full advertised start/hold bands with the bounded clearance proof, separately replayed endpoint combinations, and rejected overlapping routes, an unsafe compound placement, and unapproved rates.
- `npm run typecheck` and `npm run build`: **Pass**. The production export still exposes only `/` and `/_not-found`.
- Focused Playwright encounter, Jump-control and jump-motion files: **36 passed, four intentional skips** across Chromium, Firefox, mobile Chromium and mobile WebKit. Desktop projects skipped the touch-only case; mobile projects skipped the mouse-capture case. These are regressions against the existing runtime, not browser acceptance of the new variants.
- Warning ordering and tier-five retained-history pacing passed at the rule level only. Certified queue admission, actual cue publication, ordinary progression and assisted renewal replay are still outstanding. T008-T009 and T014 onward remain open. The live queue has not enabled the new catalog.

## Integrated gameplay and reuse checkpoint

The default route now uses the certified Standard schedule. Simplified and the visual-notice toggle persist independently, and Results writes only to the completed attempt's category. The earlier checkpoints above describe the code as it stood at the time.

| Check | Result |
| --- | --- |
| TypeScript and Vitest | **Pass**: 181 tests in 19 files. Existing Vitest config-loader warning. |
| Main Playwright suite | **Pass**: 254 passed, six intentional input-specific skips across Chromium, Firefox, mobile Chromium and mobile WebKit. Mouse capture skips the mobile projects; two touch-only tests each skip the desktop projects. Covers inherited Pause, visibility, paint, input, storage and records regressions. After extending the settings and assisted-Resume assertions, both cases passed again in all four projects (eight tests). |
| Shared consumer | **Pass**: dedicated Playwright project, one test; static import-boundary rules also passed in the unit suite. |
| Static build and smoke | **Pass**: `/` and `/_not-found` only. `/shared-consumer` returns 404; the certified, tier-five and isolated playfield query URLs all ran the default Standard game in the export. Fixture code was absent from the exported client bundles. |

- Standard replays covered all five tiers, the compound approach, two ordinary tier-five paint bonuses from a normal start, and the fixed tier-five limits of four solids per rolling lap and a 900 ms minimum ordinary gap. Tests also covered publication boundaries, retained-history rejections, and assisted renewal and fallback.
- Simplified replays covered the six isolated variants, endpoint laps, serialized warnings, a 500 ms jump window and a 1,500 ms warning lead, with no compound encounters. The replay enforced a one-solid visible cap, four solids per rolling lap and a 4,500 ms minimum ordinary gap at tier five. Assisted renewals and ordinary-time reprojection were tested.
- The four browser projects observed two distinct accessibility publications at the same active-clock instant with notices enabled and disabled. Browser publications are not evidence of speech behavior.
- Remaining presentation acceptance includes the cross-product of rendered contrast samples and motion outcomes. Physical-device checks, NVDA/Firefox speech replay and the five-participant Light comparisons: **Not Run**. This feature is not release-validated.

## Acceptance evidence map

Latest automated verification: **Pass** — 199 unit tests in 19 files, TypeScript, static production export with dev fixtures excluded, and 318 Playwright tests across four projects (six intentional input-specific skips). The browser matrix includes the primary-action screenshot checks after the cascade fix, the three reference layouts, and rolling reset on restart.

| Criterion | Status and evidence |
| --- | --- |
| SC-001 | **Pass.** [Ownership inventory](./ownership-map.md), `shared-consumer` Playwright and import-boundary tests; production static-root and fixture-exclusion smoke check at the integrated checkpoint. |
| SC-002 | **Pass for covered cases.** `encounter-feasibility`, `certified-run`, `certified-schedule`, fixed-contact and paint suites: continuous clearance and sampled endpoints, mixed and compound patterns, chronological publication, long frames and partition-equivalent seam/contact results. |
| SC-003 | **Pass for covered cases.** `certified-run` and `simplified-encounters`: five Standard tiers and both Simplified endpoints, rolling-lap limits and ordinary gaps, two natural paint bonuses, tier 4→5 density and spacing rejections and later admission. |
| SC-004 | **Pass for deterministic checks.** `encounters.spec.ts` observes separate actual app publications; `certified-run` and `simplified-encounters` cover seam and off-seam approach timing, grounded passes without markers, renewals and fallback. Settings and leaderboard suites cover capture and persistence. **Not Run:** keyboard-only NVDA/Firefox speech acceptance; see [device validation](./validation-devices.md). |
| SC-005 | **Pass for rendered playfield pixels.** `playfield.spec.ts` checks the six revised shapes, both ball poses, both paint states, all four palettes and three reference viewports. Screenshot testing exposed a cascade bug in primary-action label color; the base button style was moved into the base layer so the action's foreground token takes effect. **Not Run:** required [blinded Light comparison](./validation-light-study.md). |
| SC-006 | **Pass for automated motion and contact at the focused checkpoint.** `jump-motion.spec.ts` samples rotation from the rendered ball at two speeds, checks Pause freeze and static Reduced Motion, and replays the same jump/contact; `rules.spec.ts` checks paused position, score, coverage and restored focus. **Not Run:** 60 Hz footage and cadence on physical devices; see [device validation](./validation-devices.md). |
| Inherited regressions | Existing Pause, visibility, keyboard/mouse/touch cancellation, score, paint, records, persistence and static-export checks are mapped in the automated checkpoint above. The Playwright project-specific input skips are intentional, not passes. |

**Release gate: Not validated.** The required physical-device, actual screen-reader speech and participant checks remain open.