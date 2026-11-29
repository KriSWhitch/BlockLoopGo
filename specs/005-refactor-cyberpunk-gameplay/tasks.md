---
description: "Implementation tasks for Refactor Cyberpunk Gameplay"
---

# Tasks: Refactor Cyberpunk Gameplay

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md), [data-model.md](./data-model.md), [encounter contract](./contracts/encounter-safety.md), [UI contract](./contracts/game-ui.md), [quickstart.md](./quickstart.md)

**Prerequisites**: Preserve the working-tree baseline, including changes not yet committed. Feature 004 is a regression reference, not evidence that feature 005 has passed acceptance.

**Tests**: The specification explicitly calls for continuous route validation, independent reuse checks, browser coverage, and manual acceptance. Write the story's contract tests before its implementation.

**Organization**: Each story has its own acceptance checkpoint; the execution graph below governs when independent branches can start.

## Format: `[ID] [P?] [Story] Description`

`[P]` marks nonoverlapping tasks that can run together once their prerequisites are satisfied. Story tags apply only within story phases.

## Path Conventions

Application paths are repository-relative. Document links are relative to this feature directory. A `data-model.md` citation followed by `Entity.Field` names the field as described in the canonical model.

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 Read the installed Next.js client/server guidance required by `AGENTS.md`; inventory all current source, assets, tests, scripts, and documentation references in `specs/005-refactor-cyberpunk-gameplay/ownership-map.md`, identifying owners and archive-only references that will remain intact (FR-001).
- [X] T002 Before editing runtime code, capture both current Light variants with matched gameplay and action-control views for the later blinded comparison, and record exact artifact locations, working-tree identity, and type, unit, browser and static export baseline results in `specs/005-refactor-cyberpunk-gameplay/validation-results.md`.

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T003 Extract clock, motion, projection, continuous contact, and shared declarations into `src/game/motion/frame-clock.ts`, `src/game/motion/motion-spans.ts`, `src/game/geometry/playfield-geometry.ts`, `src/game/collision/continuous-contact.ts` and `src/game/types/simulation.ts`; pass legacy obstacle shapes into the shared geometry rather than importing a mode module. Retain existing behavior and use [data-model.md](./data-model.md) for `Run clock.Active elapsed ms`, `Run clock.ordinary elapsed ms`, `Run clock.frame delta`, `Motion span.Continuous time interval`, `Motion span.phase`, `Motion span.angular rate`, `Motion span.scoring eligibility`, `Confirmed contact.lowerMs` and `Confirmed contact.upperMs`.
- [X] T004 Extract the client-only host, scene, trail and named props into `src/playfield/components/GameHost.tsx`, `src/playfield/rendering/GameScene.ts`, `src/playfield/rendering/trail.ts` and `src/playfield/types/playfield.ts`; replace direct mode dependencies with the frame/snapshot interface from `src/game/types/simulation.ts`; supply evaluated solids per [data-model.md](./data-model.md) `Solid.Normalized geometry`, `Solid.evaluated pose`.
- [X] T005 Extract existing controls, announcements, settings, storage and records without changing behavior; place their named view types in `src/controls/types/controls.ts`, `src/accessibility/types/cues.ts`, `src/settings/types/settings.ts` and `src/records/types/records.ts`; update `src/controls/components/JumpControl.tsx`, `src/controls/components/GameIconButton.tsx`, `src/accessibility/Announcements.tsx`, `src/accessibility/audio-cues.ts`, `src/settings/components/AccessibilitySettings.tsx`, `src/settings/settings.ts`, `src/storage/browser-storage.ts`, `src/records/components/LeaderboardTable.tsx`, `src/records/components/ScoreEntry.tsx`, `src/records/leaderboard.ts` and `src/records/score-submission.ts`.
- [X] T006 Move Endless orchestration, scoring, cue scheduling and paint into `src/modes/endless/screens/RunPanel.tsx`, `src/modes/endless/types/endless.ts`, `src/modes/endless/rules/encounters.ts`, `src/modes/endless/rules/cues.ts`, `src/modes/endless/run/run.ts` and `src/modes/endless/run/paint-cycle.ts`; update `src/app/page.tsx`, dependent tests and fixtures, and remove obsolete runtime paths. Re-run the pre-change regression set and record the extraction checkpoint in `specs/005-refactor-cyberpunk-gameplay/validation-results.md` before introducing gameplay changes.

## Phase 3: User Story 1 - Read and Clear Cyberpunk Obstacles (Priority: P1, MVP)

**Goal**: Play all six variants and certified transitions, including a simultaneous building/aircraft pass in Standard.

**Independent Test**: Pass each isolated obstacle, clear consecutive and simultaneous encounters at maximum pacing, and show invalid combinations never enter the queue.

### Tests for User Story 1

- [X] T007 [P] [US1] Extend `tests/unit/motion-spans.test.ts`, `tests/unit/continuous-contact.test.ts` and `tests/unit/playfield-geometry.test.ts` for variable-height jumps using a fixed ball solid, grounded clearance under Mid and High Aircraft, a matched jump that hits Mid but passes below High, fixed counter-motion, seam and between-frame hits, tolerant grazes, and update-partition invariance.
- [X] T008 [P] [US1] Extend `tests/unit/encounter-feasibility.test.ts`, `tests/unit/encounters.test.ts` and `tests/unit/run-paint.test.ts` for continuous Standard windows, hold-band endpoints, both encounter orders, compound clearance, rejection of a too-small gap and incompatible exit, protected warned order across a tier boundary, and independent earliest-contact bounds. For both grounded Mid and High Aircraft, independently compute angular passage, at and away from the seam, and assert at least 200 ms from actual application publication with no hit or timing marker. Test conflicting deadline and anchor order (eligible earlier publication and infeasible schedule rejection), equal anchors and stable tie-breaking, a long update crossing the publication point, and rejection or recertification of a late uncommitted candidate without backdating. In an ordinary progression replay assert one uninterrupted 360-degree ordinary lap entirely in each tier. Across the first full tier-5 lap and three more, compare actual speed, visible counts, solids due per rolling lap and ordinary anchor gaps against the fixed Standard bounds, including across lap joins. In a separate normal-start replay assert two unforced tier-5 paint bonuses. Test two successful renewals of the same isolated Kiosk after its marker and before acting, checking fixed identity, other warned encounters, ordinary progress, the full window and one fresh warning/marker per renewal. Separately test ordinary fallback for a conflicting already-warned aircraft.
  - Also verify in Standard that an update spanning both window bounds stops at the actual opening-marker publication with the full window intact, on an ordinary approach and after Resume Assistance. For tier 4 → 5, use retained history to reject or defer a candidate for density or spacing independently, keep already promised encounters unchanged, then verify successful admission after the conflict clears.
  - At tier 5, test an otherwise certified renewal whose neighbor keeps its active-clock window and order but whose ordinary-time gap falls below the profile minimum. Assert ordinary Resume with the original schedule, pacing history and revision intact and no renewal cues. Also verify a valid renewal commits the reprojected anchors without counting the target twice.
- [X] T009 [P] [US1] Extend `tests/e2e/encounters.spec.ts` for six rendered variants, isolated grounded passes requiring no input and a compound run. Verify late warning and opening-marker publication at the app's accessibility output, not just a queued timestamp. With default notices, drive two distinct certified Standard warnings due at the same instant in one update and observe two separate, ordered publications at that output. Add a jump-only control regression in `tests/e2e/jump-controls.spec.ts` for keyboard, mouse and touch, navigation safety, input cancellation and no second movement control. Use `tests/fixtures/playfield.ts` only for isolated poses or access checks.

### Implementation for User Story 1

- [X] T010 [US1] Add variable-height jump bands to `src/game/motion/motion-spans.ts` and `src/game/types/simulation.ts`; preserve one ball solid and define shared collision/render geometry in `src/game/geometry/playfield-geometry.ts` per [data-model.md](./data-model.md) `Player pose.Unwrapped angle in turns`, `Player pose.inward offset in track radii`, `Player pose.phase`, `Player pose.active trajectory phase and input hold duration` and `Solid.Normalized geometry`.
- [X] T011 [US1] Implement the named catalog, grounded and airborne clearance geometry, and stable placed identities in `src/modes/endless/rules/obstacle-catalog.ts` and `src/modes/endless/types/endless.ts`; use [data-model.md](./data-model.md) for `Obstacle variant.Stable ID`, `Obstacle variant.name key`, `Obstacle variant.family`, `Obstacle variant.track-relative geometry`, `Obstacle variant.allowed angular rate`, `Obstacle variant.recommended action/hold band`, `Placed obstacle.ID`, `Placed obstacle.variant`, `Placed obstacle.starting angle and clock reference`, `Placed obstacle.fixed signed angular rate`, and `Placed obstacle.visibility lifetime`.
- [X] T012 [US1] Extend `src/game/collision/continuous-contact.ts` to conservatively bound contact for relative motion across jump phases, keep the aggregate interval per [data-model.md](./data-model.md) `Confirmed contact.lowerMs` and `Confirmed contact.upperMs`, and add `src/modes/endless/rules/profiles.ts` Standard parameters per `Difficulty profile.id`, `Difficulty profile.progress thresholds`, `Difficulty profile.speed table`, `Difficulty profile.obstacle/rate eligibility`, `Difficulty profile.density limits` and `Difficulty profile.warning and window minima`.
- [X] T013 [US1] Build the finite Standard catalog and bounded continuous proof in `src/modes/endless/rules/patterns.ts` and `src/modes/endless/rules/route-certificates.ts`, using the actual production trajectories and common exit/entry envelopes; implement [data-model.md](./data-model.md) `Route certificate.Profile`, `Route certificate.tier/speed path`, `Route certificate.geometry/motion revision`, `Route certificate.entry state set`, `Route certificate.action/hold envelope`, `Route certificate.inclusive safe-start bounds`, `Route certificate.angularPassageStartMs`, and `Route certificate.exit states and follow-up constraints`. Use the seam-aware reference in the encounter contract; reject unresolved patterns and preserve the required compound and tier mix via certified entries.
- [X] T014 [US1] Integrate admission, tier-5 pacing bounds, tier boundaries, ordered warning scheduling and assisted renewal/fallback in `src/modes/endless/rules/encounters.ts`, `src/modes/endless/rules/cues.ts` and `src/modes/endless/run/run.ts`. Author Standard's fixed bounds, enforce them on admissions, and stop active advancement at a pending publication boundary; do not backdate or catch up through the lead. Capture eligibility before clearing inputs, preserve other warned approaches, and commit the certified re-anchor and active-only prefix atomically per [encounter contract](./contracts/encounter-safety.md). Implement [data-model.md](./data-model.md) `Encounter.Stable ID`, `Encounter.one or two placed obstacles`, `Encounter.pattern/transition certificate`, `Encounter.warning deadline`, `Encounter.committed order`, `Encounter.creationSequence`, `Encounter.orderAnchorMs`, `Encounter.required start interval`, `Encounter.angularPassageStartMs`, `Encounter.safe exit`, `Encounter.approach revision`, `Cue event.Encounter ID`, `Cue event.approach revision`, `Cue event.cue kind and emission time`, `Cue event.publishedAtMs`, `Difficulty profile.tier5MaxSolidsPerRollingLap`, `Difficulty profile.tier5MinEncounterGapMs`, `Attempt.state`, `Attempt.clock`, `Attempt.pose`, `Attempt.ordered encounters`, `Attempt.ordinary tier progress` and `Player pose.traveled distance for rolling`. Expose the distance in the shared snapshot for US3.
  - Use the same publication boundary for warnings and opening markers on ordinary and renewed approaches. Retain the recent anchors and future reservations described by [data-model.md](./data-model.md) `Attempt.pacingHistory` across tier 4 → 5 and use them in tier-5 admission checks.
  - Reproject affected pacing reservations in both profiles before committing assistance, excluding the added active-only time and travel. Validate affected fifth-tier rolling counts and adjacent gaps before atomically applying the renewal; keep the original snapshot on fallback.
- [X] T015 [US1] Integrate safe grounded paint, fatal-contact precedence, ordinary survival progression and repeated ring bonuses in `src/modes/endless/run/run.ts` and `src/modes/endless/run/paint-cycle.ts`; implement [data-model.md](./data-model.md) `Attempt.score`, `Attempt.ring paint`, `Run clock.ordinary elapsed ms` and `Confirmed contact.lowerMs` for assisted exclusion and paint cutoff.
- [X] T016 [US1] Keep the reusable Jump control in `src/controls/components/JumpControl.tsx` with its public types in `src/controls/types/controls.ts`; preserve jump duration and source-specific cancellation and connect the scheduler's publication boundary to the existing accessibility output via `src/modes/endless/screens/RunPanel.tsx`. Render the original cyberpunk silhouettes from evaluated solids in `src/playfield/rendering/GameScene.ts`; verify T007-T009, including both Standard grounded aircraft leads, before enabling new patterns in production.

## Phase 4: User Story 2 - Play and Learn Without Relying on Sight (Priority: P1)

**Goal**: Deliver playable Simplified encounters, independent notices, Rules, and persistent category-specific records.

**Independent Test**: Enable Simplified, learn the six responses in Rules, hide center notices, and clear each isolated variant by keyboard and screen reader; verify profile separation after reload.

### Tests for User Story 2

- [X] T017 [P] [US2] Add `tests/unit/simplified-encounters.test.ts` for all isolated variants, continuous Simplified jump windows, warning order and lead measured from actual publication, including a long update crossing the publication point. For Mid and High Aircraft assert at least 1,500 ms to independently computed angular passage at and away from the seam, no hit when grounded, and no timing marker. Verify their warnings follow both previous clearance and the latest certified jump landing; reject a schedule that cannot meet that order and the actual lead together. Replay one uninterrupted ordinary lap at each endpoint tier. Across the first full tier-5 lap and three more, check actual speed, visible counts, solids due per rolling lap, and ordinary anchor gaps against the fixed Simplified bounds, including across lap joins; observe no concurrent responses. Assert two successful assisted renewals of the same isolated Kiosk after its marker and before jumping, preserving identity, other warned encounters, ordinary progress, the full window and one fresh warning/marker per renewal. Separately test an unsafe candidate that falls back without changing the schedule.
  - In Simplified, also drive a single update spanning both safe-window bounds on ordinary and renewed approaches; verify actual marker publication at opening without shortening the window. At tier 4 → 5, test retained-history density and spacing conflicts independently, unchanged promised encounters, and subsequent successful admission.
  - Repeat the tier-5 renewal pacing regression from T008 against Simplified's bounds: preserve active-clock windows and order in the candidate, then verify fallback on a too-short ordinary-time gap and atomic reservation replacement on success.
- [X] T018 [P] [US2] Extend `tests/unit/settings.test.ts`, `tests/unit/storage.test.ts` and `tests/unit/leaderboard.test.ts` for legacy and malformed payloads, defaults, storage unavailability, separate ranked boards, and submissions based on the completed attempt rather than the next selection.
- [X] T019 [P] [US2] Extend `tests/e2e/accessibility.spec.ts`, `tests/e2e/settings.spec.ts` and `tests/e2e/leaderboard.spec.ts`; add `tests/e2e/rules.spec.ts` for named warning/marker events, repeat delivery with the visual overlay disabled, profile persistence and attempt boundaries, Rules keyboard flow, focus return and frozen Pause state. Repeat T009's two-warning Standard browser case with on-screen notices enabled and disabled; observe both separate, ordered publications at the accessibility output, and no center notice when disabled.

### Implementation for User Story 2

- [X] T020 [P] [US2] Add Simplified to `src/modes/endless/rules/profiles.ts`, `src/modes/endless/rules/patterns.ts`, `src/modes/endless/rules/route-certificates.ts`, and `src/modes/endless/rules/encounters.ts`; use [data-model.md](./data-model.md) `Difficulty profile.id`, `Difficulty profile.progress thresholds`, `Difficulty profile.speed table`, `Difficulty profile.obstacle/rate eligibility`, `Difficulty profile.density limits`, `Difficulty profile.warning and window minima`, `Difficulty profile.tier5MaxSolidsPerRollingLap`, `Difficulty profile.tier5MinEncounterGapMs`, `Encounter.warning deadline`, and `Encounter.angularPassageStartMs`. Author and enforce the fixed Simplified pacing bounds; certify publication and spacing after clearance and the latest recommended landing, including an intervening tier change, per the [encounter contract](./contracts/encounter-safety.md).
- [X] T021 [P] [US2] Implement decoding and saving the independent preferences in `src/settings/settings.ts` and `src/settings/types/settings.ts`, and categorize storage, retrieval and score submission in `src/records/leaderboard.ts` and `src/records/score-submission.ts`; use [data-model.md](./data-model.md) `Settings.difficulty`, `Settings.onScreenObstacleNotices`, `Records.category`, and `Records.storageKey`; retain valid existing preferences, keys, ranks and recovery behavior without adding a category to stored rows.
- [X] T022 [P] [US2] Implement stable name-only and timing-only presentation plus renewed identical announcements in `src/accessibility/Announcements.tsx`, `src/accessibility/types/cues.ts` and `src/accessibility/audio-cues.ts`; use [data-model.md](./data-model.md) `Cue event.names for warning`, `Cue event.timing-only label for window opening`, and `Cue event.publishedAtMs`. Preserve the publication boundary and distinct ordered delivery; keep nonvisual output independent of center notice visibility.
- [X] T023 [US2] Add profile and notice controls to `src/settings/components/AccessibilitySettings.tsx`; implement the separate Rules screen and English content in `src/modes/endless/screens/RulesView.tsx` and `src/modes/endless/rules/rules-copy.ts`, with named props in `src/modes/endless/types/endless.ts`. Explain Jump and grounded passage without input, the responses to all six variants, playable hold bands, compound warnings, timing signals and profile differences.
- [X] T024 [US2] Wire Rules entry/return, focus, live notice selection, pending difficulty, attempt capture and category-specific Results/records into `src/modes/endless/screens/RunPanel.tsx`, `src/modes/endless/run/run.ts`, `src/records/components/LeaderboardTable.tsx` and `src/records/components/ScoreEntry.tsx`; use [data-model.md](./data-model.md) `Attempt.Captured profile`, `Attempt.state`, and `Records.category`. Verify T017-T019.

## Phase 5: User Story 3 - See the Ball Roll and Read the Light Theme (Priority: P2)

**Goal**: Show travel-linked rolling without affecting physics and make controls and playfield readable in both Light palettes.

**Independent Test**: Compare rolling and contact at two speeds with standard and Reduced Motion; measure actual rendered contrast at all reference sizes, without relying on hue to identify hazards.

### Tests for User Story 3

- [X] T025 [P] [US3] Extend `tests/unit/trail.test.ts` and `tests/e2e/jump-motion.spec.ts` for rolling direction and faster angular travel over equal active time, Pause freeze, restart reset, static Reduced Motion marking, and identical gameplay/contact outcomes.
- [X] T026 [P] [US3] Extend `tests/e2e/appearance.spec.ts` and `tests/e2e/playfield.spec.ts` for contrast on actual rendered neighboring surfaces, all six hazard variants, grounded and airborne ball positions, painted/unpainted track and primary action states in all four palettes at all three reference sizes.

### Implementation for User Story 3

- [X] T027 [P] [US3] Derive rolling phase from [data-model.md](./data-model.md) `Player pose.traveled distance for rolling` in `src/game/motion/rolling-phase.ts` and `src/playfield/rendering/GameScene.ts`; draw an asymmetric mark, preserve its Pause state, reset it on restart, and suppress its rotation and trail under Reduced Motion without modifying solids.
- [X] T028 [P] [US3] Tune both Light variants and validate inherited Dark thresholds in `src/app/globals.css` and `src/playfield/rendering/palettes.ts`; provide the palette resolver against the existing playfield palette type without editing the host or scene. Keep fills and text tokens independently measurable, and preserve focus and non-hue identity.
- [X] T029 [US3] Wire the palette resolver to `src/playfield/rendering/GameScene.ts` and `src/playfield/components/GameHost.tsx`; adjust notice and control layout in `src/app/globals.css` for target size, clipping and HUD fit on both phone orientations and desktop. Verify T025-T026.

## Phase 6: User Story 4 - Reuse Shared Game Features Without Endless (Priority: P2)

**Goal**: Enforce final ownership and reuse after the gameplay changes, not just during initial extraction.

**Independent Test**: A test-only consumer uses shared controls, playfield and settings with no transitive Endless dependency; the exported app still exposes only Endless.

### Tests for User Story 4

- [X] T030 [P] [US4] Add `tests/unit/module-boundaries.test.ts` covering shared-to-mode import restrictions including type imports, separation of named component props from view files, and no legacy runtime catch-all references.
- [X] T031 [P] [US4] Add `tests/fixtures/shared-playfield.tsx`, `tests/fixtures/shared-app/app/layout.tsx` and `tests/fixtures/shared-app/app/shared-consumer/page.tsx` to mount the independent consumer. Use `tests/playwright.shared.config.ts` to launch the fixture app via `npx next dev tests\fixtures\shared-app --hostname 127.0.0.1 --port 3121` and run `tests/e2e/shared-playfield.spec.ts` against `/shared-consumer`; exclude that spec from `playwright.config.ts`. Verify shared controls, snapshots and preferences without importing Endless, and confirm the production export lacks the fixture route and consumer.

### Implementation for User Story 4

- [X] T032 [US4] Resolve any mode-only dependencies or view-local named declarations exposed by T030-T031 across `src/playfield/components/GameHost.tsx`, `src/playfield/types/playfield.ts`, `src/controls/types/controls.ts`, `src/settings/types/settings.ts` and `src/modes/endless/screens/RunPanel.tsx`; finalize the owner and import map in `specs/005-refactor-cyberpunk-gameplay/ownership-map.md`. Re-run both independence checks.

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T033 Run type checking, Vitest, all four Playwright projects, the dedicated shared-consumer Playwright project and the static build; smoke-test isolated fixture URLs and absence of `/shared-consumer` against the export; replay inherited Pause, visibility, paint, input, storage and records scenarios and record exact outcomes and skips in `specs/005-refactor-cyberpunk-gameplay/validation-results.md`.
- [ ] T034 [P] Run physical Android Chrome, iOS Safari and desktop layout/control/60 Hz motion and frame-cadence checks, plus keyboard-only NVDA/Firefox Simplified replay and renewed cues per `specs/005-refactor-cyberpunk-gameplay/quickstart.md`; record environments and evidence in `specs/005-refactor-cyberpunk-gameplay/validation-devices.md`.
- [ ] T035 [P] Use the baseline from T002 for both unlabelled Light comparisons with five participants and record aggregate results against SC-005 in `specs/005-refactor-cyberpunk-gameplay/validation-light-study.md`.
- [ ] T036 Map every acceptance criterion and inherited regression to actual evidence in `specs/005-refactor-cyberpunk-gameplay/validation-results.md`; link T034-T035 results, resolve feature regressions, and explicitly distinguish Pass, Fail and Not Run. Do not mark the release validated while required device, screen-reader or participant checks remain outstanding.

## Dependencies & Execution Order

### Phase Dependencies

`T001 → T002 → T003 → T004 → T005 → T006`. All story phases depend on the verified T006 foundation. After implementation, `T032 → T033 → {T034, T035} → T036`.

### User Story Dependencies

| Story | Dependencies and checkpoint |
| --- | --- |
| US1 | Foundation only. Establishes shared motion/control contracts and certified Standard play. |
| US2 | Tests can start after Foundation; implementations require US1 for route and action contracts. Existing Standard remains playable with default settings while Simplified is developed. |
| US3 | Test design can start after Foundation; implementation uses the US1 pose and evaluated-solid contracts. T029 waits for US2 notice/Rules integration to avoid competing layout work. |
| US4 | Boundary tests can start after Foundation. The final reuse check and cleanup require integrated US1-US3, so later gameplay changes cannot reintroduce coupling. |

### Within Each User Story

- **US1**: `T007/T008/T009 → T010 → T011 → T012 → T013 → T014 → T015 → T016`. Production handoff requires all three test tasks to pass.
- **US2**: `T017/T018/T019 → T020/T021/T022`; T023 waits for T020/T021 so Rules match real input bands and settings. T024 waits for T020-T023.
- **US3**: `T025/T026 → T027/T028 → T029`. T028 does not edit the scene while T027 owns it.
- **US4**: `T030/T031 → T032`. Recheck after the complete story integration.

### Parallel Opportunities

Work in distinct files only. In particular, serialize edits to `RunPanel.tsx`, `run.ts`, `endless.ts`, `GameScene.ts` and `globals.css` whenever tasks share ownership.

| Story | Parallel example |
| --- | --- |
| US1 | T007 physics/contact, T008 admission/paint, and T009 browser controls. |
| US2 | T017 profile proof, T018 persistence, and T019 accessibility/routing tests; then T020 simulation, T021 storage, and T022 cue presentation. |
| US3 | T025 motion and T026 appearance; after the tests are written, T027 rolling and T028 palette tokens. |
| US4 | T030 structural boundary test and T031 independent fixture and browser test. |

## Implementation Strategy

### MVP First (User Story 1)

Land the behavior-preserving extraction, then validate Standard end to end: six variants, jump-only controls, counter-motion, a simultaneous pass, continuous window proof, bounded progression and ordinary paint. Keep unproven patterns out of production. This is a development checkpoint, not a feature release without US2.

### Incremental Delivery

Add US2 for the accessible playable increment, US3 for the final presentation, and US4 for verified reuse. Finish with automated and independent manual acceptance.

### Parallel Team Strategy

Once shared contracts stabilize, split profile scheduling, preferences and cue presentation, and later split rolling from palette tuning. Assign one owner to each shared integration file at a time; run the independent tests before merging.

## Notes

- Certificate proof and automated replay are required; isolated fixtures never prove ordinary progression.
- Keep archived feature documents intact. Record unavailable manual evidence as Not Run rather than treating browser emulation as equivalent.

## Phase 8: Convergence

- [ ] T037 Complete and record the actual physical Android Chrome, iOS Safari, desktop 60 Hz cadence, and keyboard-only NVDA/Firefox Simplified acceptance described in T034; update the evidence map with device/browser/OS/input details and actual spoken-cue observations per SC-004 and SC-006 (partial).
- [ ] T038 Run the five-participant blinded comparisons using the retained baseline and prepared packet; record aggregate primary-action readability and ball-location preferences for both Light variants, then update the evidence map per SC-005 (partial).
- [ ] T039 Revisit the Light palette pairing for a more cohesive track/ball presentation per FR-013; retain the required rendered contrast, focus, and non-hue distinctions and rerun actual-pixel checks from T026 at all reference sizes (partial).
