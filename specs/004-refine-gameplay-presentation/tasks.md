---
description: "Implementation tasks for Refine Gameplay Presentation"
---

# Tasks: Refine Gameplay Presentation

**Input**: Design documents in `specs\004-refine-gameplay-presentation\`.
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [UI contract](./contracts/game-ui.md), [quickstart.md](./quickstart.md).
**Tests**: The specification requires independent acceptance verification for each story and measurable checks for SC-001 through SC-006. Add or extend the existing Vitest and Playwright coverage first in each story; keep manual evidence separate.
**Organization**: Each story is a testable increment using existing React, Tailwind, Phaser, and test infrastructure.

## Format: `[ID] [P?] [Story] Description`

`[P]` marks work that can run in parallel within the documented batch once its prerequisites are complete. `[US1]`, `[US2]`, and `[US3]` identify the corresponding story.

## Path Conventions

Paths in task descriptions are relative to the repository root. Link targets in this document are relative to this feature directory.

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 Record the actual pre-feature source state without resetting the working tree; capture a maximum-hold trace at a reference speed and radius and standard/High Contrast Light reference images using `src\features\endless-run\motion-spans.ts` and `tests\e2e\appearance.spec.ts`. Record the trace, capture locations, and baseline provenance in `specs\004-refine-gameplay-presentation\validation-results.md` per [quickstart.md](./quickstart.md).
- [X] T002 Run the existing typecheck and focused motion, geometry, encounter, and paint regressions using `package.json`, `vitest.config.ts`, and `playwright.config.ts`. Record baseline failures or unavailable manual checks in `specs\004-refine-gameplay-presentation\validation-results.md`; do not treat feature 003 results as results for this feature.

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T003 Establish a pure projection/size-budget interface in `src\features\endless-run\playfield-geometry.ts` for fitting the complete normalized ring and solid extent into a measured usable area. Keep normalized simulation coordinates separate from viewport pixels. Implement [data-model.md](./data-model.md): `Render projection and trail.fitted origin and scale in viewport pixels`.
- [X] T004 Extend `tests\fixtures\playfield.ts` and `src\features\endless-run\RunPanel.tsx` with reusable development-only reference poses and viewports for layout, appearance, and motion checks. Preserve fixture gating and define how new obstacle poses can be added later. Keep ordinary progression verification separate from fixture entry points.

**Checkpoint**: Baseline is attributable, projection inputs are defined, and test fixtures do not modify normal play.

## Phase 3: User Story 1 - Read and Control the Game on Any Screen (Priority: P1, MVP)

**Goal**: Fit a legible playfield and independently centered score on phone portrait, phone landscape, and desktop; keep keyboard focus visible without an overlapping outline; simplify Pause without losing coverage.

**Independent Test**: Using the existing jump-over obstacles, start, jump, pause at nonzero coverage, open Settings and return, and explicitly resume at all three reference sizes. Check keyboard, pointer, touch, spacing, focus, coverage, and a mid-jump resize against SC-001 and the applicable parts of SC-006.

### Tests for User Story 1

- [X] T005 [P] [US1] Add browser layout contract checks in `tests\e2e\playfield.spec.ts` for score centering, group separation, touch-target sizes, no clipping/scrolling, solid object floors and viewport-relative proportions; compare a deterministic jump with and without mid-jump rotation.
- [X] T006 [P] [US1] Add `tests\e2e\pause.spec.ts` checks for Resume/Settings navigation, Pause group spacing and reading order, absence of the coverage text and accessible readout, and identical Active coverage on return before simulation advances.
- [X] T007 [P] [US1] Extend `tests\e2e\accessibility.spec.ts` to distinguish a bounded keyboard focus indicator from a full-screen outline; verify accessible focus after Start/Resume, touch/mouse jumps without a persistent perimeter highlight, Space ownership, and no jump from navigation. Use mobile and desktop projects as applicable.

### Implementation for User Story 1

- [X] T008 [P] [US1] Keep the full accessible input region and ownership semantics in `src\features\endless-run\JumpControl.tsx`, but replace its perimeter outline with a bounded `focus-visible` marker beside the jump instructions. Keep the marker out of the way of controls.
- [X] T009 [P] [US1] Rework the header and Pause markup in `src\features\endless-run\RunPanel.tsx`: equal side tracks around the score, separate controls, compact layout slots, explicit Pause spacing, and coverage rendered only in Active. Preserve semantic order, focus return, actions and safe-area clearance per [the UI contract](./contracts/game-ui.md).
- [X] T010 [US1] Fit the Phaser playfield inside the revised layout via `src\features\endless-run\GameHost.tsx`, `src\features\endless-run\GameScene.ts`, and `src\features\endless-run\playfield-geometry.ts`. Meet FR-004 with a uniform projection and shared normalized sizing, not render-only solid inflation. Add sizing assertions in `tests\unit\playfield-geometry.test.ts`; if shared dimensions need adjustment, recheck clearance for both existing barriers before calling the increment complete.

**Checkpoint**: US1 is demonstrable using the existing encounter behavior, independently of bird, difficulty, palette, and trail changes.

## Phase 4: User Story 2 - Choose the Right Response to Each Obstacle (Priority: P1)

**Goal**: React to low and tall inner-edge barriers and a detached bird using the existing controls; progress to a bounded mix of concurrent hazards with fair response windows.

**Independent Test**: Compare jump traces with the baseline, clear low/tall obstacles with tap/hold and birds while grounded, and verify a deliberate hit on phone and desktop. Progress from tier 1 normally, observe the mixed tier caps, finish two tier-5 paint cycles, and survive three more full laps without escalation.

### Tests for User Story 2

- [X] T011 [P] [US2] Encode scheduling and cue invariants in `tests\unit\encounters.test.ts` and `tests\unit\cues.test.ts`: rolling ordinary lap mix, the FR-010 response-family streak limit (reject low, tall, low from tier 2), concurrency and interval endpoints, wrap, tier transitions, cue ordering, continuous solver-backed start windows and both warning timing rules in FR-011, and a distinct bird warning with no jump marker.
- [X] T012 [P] [US2] Add baseline-relative motion assertions and three-shape solver probes in `tests\unit\motion-spans.test.ts` and `tests\unit\continuous-contact.test.ts`: bounded hold and early release, cardinal/seam clearance, tolerance endpoints, between-display contact, and equivalent results across update partitions.
- [X] T013 [P] [US2] Add rendered encounter contract tests in `tests\e2e\encounters.spec.ts`: grounded pass under a bird and an airborne hit, barrier anchor and tap/hold clearances, ordered visual/nonvisual cues with multiple hazards, repeat announcements, and eligible versus bird assisted Resume. Use fixture entry only for isolated poses or access checks, not progression proof.

### Implementation for User Story 2

- [X] T014 [US2] Define the obstacle pattern registry and shared solid polygons in `src\features\endless-run\encounters.ts`, `src\features\endless-run\game-events.ts`, and `src\features\endless-run\playfield-geometry.ts`. Keep low/tall bases on the inner edge and the winged bird shape detached; keep decoration outside contact. Implement [data-model.md](./data-model.md): `Obstacle pattern.stable kind`, `Obstacle pattern.normalized solid shape`, `Obstacle pattern.required response`, `Obstacle pattern.warning copy key`, `Scheduled encounter.pattern`.
- [X] T015 [US2] Retune ascent and descent in `src\features\endless-run\motion-spans.ts` using the captured baseline, then preserve conservative contact bounds in `src\features\endless-run\continuous-contact.ts`. Measure SC-003 rather than assuming candidate constants pass. Implement [data-model.md](./data-model.md): `Jump/motion span.grounded, ascending or descending phase`, `Jump/motion span.span endpoints and authoritative pose`, `Jump/motion span.bounded held-ascent duration`, `Jump/motion span.derived apex/landing`.
- [X] T016 [US2] Before committing to the schedule table, use production geometry and the continuous solver in `tests\unit\encounter-feasibility.test.ts` to establish safe start intervals throughout each offered sequence. Verify FR-011's continuous 100 ms minimum and both warning timing rules, including tall-to-bird and bird-to-tall at maximum speed. Verify visibility peaks, tier transitions, and a two-cycle tier-5 paint witness. Iterate phase, spacing or shape dimensions on failure; the witness does not replace T022.
- [X] T017 [US2] Implement the bounded angular encounter scheduler and tier/reveal rules in `src\features\endless-run\encounters.ts`; preserve placed hazard identity/position through speed transitions and project updated times. Implement [data-model.md](./data-model.md): `Scheduled encounter.unique run-local ID`, `Scheduled encounter.unwrapped center angle`, `Scheduled encounter.reveal/pass bounds and derived times`, `Encounter sequence.ordered pending encounters and last generated phase`, `Difficulty tier.level`, `Difficulty tier.survival-score threshold`, `Difficulty tier.turns per second`, `Difficulty tier.visible cap`, `Difficulty tier.generation profile`.
- [X] T018 [US2] After T017, use its encounter IDs and projected times for schedule-to-warning rules in `src\features\endless-run\cues.ts`. Add English response copy in `src\features\endless-run\copy.ts` and audio/fallback handling in `src\features\endless-run\audio-cues.ts`. Use the T016 intervals and make the bird response distinct without a jump marker. Implement [data-model.md](./data-model.md): `Scheduled encounter.warning state`, `Scheduled encounter.optional safe start interval and timing marker`, `Encounter sequence.next uncleared encounter owns the actionable warning`, `Encounter sequence.track IDs already warned or marked`.
- [X] T019 [US2] Integrate the queue and continuous contact in `src\features\endless-run\run.ts` and `src\features\endless-run\paint-cycle.ts`. Form the run's first-contact bracket from all confirmed candidates and use its lower bound for pending bonus eligibility. Preserve grounded eligibility, survival-only tier checkpoints, input ownership and reset behavior. Implement [data-model.md](./data-model.md): `Encounter sequence.ordered pending encounters and last generated phase`, `Jump/motion span.run-local input owner`, `Paint cycle and score.covered grounded arcs`, `Paint cycle and score.cycle number`, `Paint cycle and score.survival points plus earned tier bonuses`.
- [X] T020 [US2] Integrate ordinary warning replay and assisted Resume in `src\features\endless-run\run.ts` and `src\features\endless-run\cues.ts`. Renew only the eligible next barrier before takeoff, retain its encounter ID, retime pending approaches without reordering, and exclude all added travel from ordinary lap progress, score, paint and tier advancement. In `tests\unit\pause.test.ts` and `tests\unit\cues.test.ts`, pause after the marker but before the jump, then renew the same barrier twice. Verify each renewed approach has a fresh warning, a full window and exactly one marker at its opening, with no marker before it or duplicate afterward, no new encounter count, and subsequent warnings in order. Implement the [data-model.md](./data-model.md) **Encounter** state transition and its `Scheduled encounter.warning state` and `Scheduled encounter.optional safe start interval and timing marker`.
- [X] T021 [US2] Display all visible solid silhouettes and the next actionable warning in `src\features\endless-run\GameScene.ts`, `src\features\endless-run\RunPanel.tsx`, and `src\features\endless-run\Announcements.tsx`; wire bird/mixed debug poses in `tests\fixtures\playfield.ts` and preserve focus, resize and fixture gating.
- [X] T022 [US2] Extend `tests\unit\run-paint.test.ts` and `tests\e2e\track-paint.spec.ts` with a normal-start production replay proving caps, two tier-5 paint cycles and three additional stable laps per SC-005. At run level, test overlapping contact brackets with minima from different hazards; include completion before the combined lower bound, at both endpoints, between the original lower bounds, and after contact. Replay under different update partitions and candidate orders. Do not force tier, inject coverage, or bypass collisions in the ordinary run.

**Checkpoint**: US2 works with standard rendering and any legacy palette. Neither palette changes nor smoother trail is required to prove the gameplay rules.

## Phase 5: User Story 3 - See the Ball and Hazards Clearly (Priority: P2)

**Goal**: Improve both Light palettes and hazard separation in Dark, and show a continuous decorative trail that respects pause and Reduced Motion.

**Independent Test**: Check all four palette combinations at the reference sizes and in grayscale; follow a full jump in standard and reduced motion. The palette and trail can initially be tested with the existing barriers; repeat the final checks for the bird once its shape is integrated.

### Tests for User Story 3

- [X] T023 [P] [US3] Extend `tests\e2e\appearance.spec.ts` to measure the FR-005 ratios on actual adjacent UI and playfield surfaces in all variants, including painted/unpainted rings, focus, and all integrated hazard silhouettes; verify independent theme, contrast and motion persistence after reload.
- [X] T024 [P] [US3] Extend `tests\e2e\jump-motion.spec.ts` and add `tests\unit\trail.test.ts` to cover the live joined head, monotonic taper, bounded samples, full takeoff-to-landing path, resize, Pause, restart, and equal collision results with Reduced Motion.

### Implementation for User Story 3

- [X] T025 [P] [US3] Update `src\app\globals.css` appearance tokens and `src\features\endless-run\GameHost.tsx` token consumption for the two Light palettes and Dark obstacle boundaries; retain shape/progress cues and the existing preference storage contract in `src\features\endless-run\settings.ts` and `src\features\endless-run\storage.ts`. Implement or preserve [data-model.md](./data-model.md): `Render projection and trail.appearance tokens`, `Appearance preferences and leaderboard.existing theme`, `Appearance preferences and leaderboard.high contrast`, `Appearance preferences and leaderboard.reduced motion`, `Appearance preferences and leaderboard.Resume Assistance`, `Appearance preferences and leaderboard.local score records`.
- [X] T026 [P] [US3] Smooth the path in `src\features\endless-run\trail.ts` and `src\features\endless-run\GameScene.ts` using authoritative span samples, bounded history, contiguous geometry, and a live head with a monotonic taper. Use simulation time and the same projection after resize. Suppress the decoration in Reduced Motion; clear on restart and freeze on pause. Implement [data-model.md](./data-model.md): `Render projection and trail.normalized, time-stamped recent poses plus live head`.
- [X] T027 [US3] Validate the palette/trail increment against SC-002 and SC-004 using `tests\e2e\appearance.spec.ts`, `tests\e2e\jump-motion.spec.ts`, and `tests\unit\trail.test.ts`; check each new hazard uses the approved token/boundary pairing and record automated outcomes in `specs\004-refine-gameplay-presentation\validation-results.md`.

**Checkpoint**: All four appearance combinations qualify for full human validation; decorative motion has no gameplay effect.

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T028 Run the checks in [quickstart.md](./quickstart.md): TypeScript, unit tests, Playwright desktop/mobile projects, and production static build via `package.json` and `playwright.config.ts`. Smoke-test the generated `out\index.html` through an HTTP server, confirming that fixture query parameters do not enable fixtures. Record outcomes and justified skips in `specs\004-refine-gameplay-presentation\validation-results.md`.
- [ ] T029 Validate real Android Chrome, iOS Safari and a representative desktop for input, orientation, focus and 60 Hz trail/60 FPS profiling; use NVDA/Firefox at ordinary pace and tier 5 for ordinary/assisted Resume, warnings, timing and score. Record actual device/browser/OS/viewport/refresh details and Pass/Fail/Not Run in `specs\004-refine-gameplay-presentation\validation-results.md`.
- [ ] T030 Run the five-participant phone grayscale check in standard Light, Light with High Contrast, standard Dark, and Dark with High Contrast. Separately run the blinded comparison of both Light variants against the baseline. Apply the SC-002 pass thresholds and record aggregate results or Not Run in `specs\004-refine-gameplay-presentation\validation-results.md`; do not substitute emulation.
- [ ] T031 Review SC-001 through SC-006 and inherited pause, paint, local records and storage behavior against `specs\004-refine-gameplay-presentation\validation-results.md` and `specs\003-refine-circular-gameplay\spec.md`. Tie each outcome to evidence, resolve regressions within feature scope and explicitly list any unverified manual release criteria.

## Dependencies & Execution Order

### Phase Dependencies

```text
Setup (T001-T002) -> Foundation (T003-T004)
Foundation -> US1 (T005-T010)
Foundation -> US2 contract tests (T011-T013)
US1 projection + US2 contract tests -> US2 geometry and gameplay (T014-T020)
US2 feasibility (T016) -> scheduler (T017) -> cues (T018) -> run and assisted Resume (T019-T020)
US1 UI + US2 gameplay -> US2 integration and replay (T021-T022)
Foundation -> US3 contract tests (T023-T024)
US1 and US2 shared-file integrations + US3 contract tests -> US3 implementation (T025-T027)
US1 + US2 + US3 -> automated checks (T028) -> manual evidence (T029-T030) -> review (T031)
```

### User Story Dependencies

- **US1**: Requires setup and foundation only. It can ship with the original encounter behavior.
- **US2**: Contract tests require the foundation only; motion tuning in T015 does not depend on UI. T014 follows T010 to avoid overlapping shape/projection edits in `playfield-geometry.ts`. T021 follows T009/T010 to avoid overlap in `RunPanel.tsx` and `GameScene.ts`; T022 tests the integrated increment.
- **US3**: Palette and trail can be demonstrated without changing encounter mechanics. T025 waits for T010's changes to `GameHost.tsx`; T026 waits for T010/T021 to finish changes to `GameScene.ts`. Final three-shape acceptance requires the US2 renderer.

### Within Each User Story

- Contract tests specify expected behavior before implementation. Apply dependencies within each story, not the numerical order alone.
- The feasibility witness (T016) gates production schedule, cue profiles and downstream simulation; T022 is the independent normal-progression proof after integration.
- For a story already demonstrable on its own, still rerun its test criteria after any later story changes a shared file.

### Parallel Opportunities

| Story | Independent batches |
| --- | --- |
| US1 | T005/T006/T007 for browser contracts; then T008/T009 for separate components. Integrate and verify in T010. |
| US2 | T011/T012/T013 for test contracts. Start T017 after T016 and finish its scheduler contract before starting T018. |
| US3 | T023/T024 for contrast and motion test contracts; after US1/US2 integration, T025/T026 can change palette consumption and trail geometry separately. |

## Parallel Example: User Story 1

Run T005, T006, and T007 against the same foundation in separate test files. Once the contract checks are ready, one implementer can contain jump focus with T008 while another changes header and Pause markup in T009. Join both before T010 measures the remaining space.

## Implementation Strategy

### MVP First (User Story 1 Only)

Complete setup, foundation and US1. Show the centered score, bounded keyboard focus, readable phone field, and a Pause panel without coverage. Resume the same run and show the prior coverage again. Do not require the bird, schedule rewrite, palette change, or trail for this demo.

### Incremental Delivery

Prove US2's spacing and jump feasibility before committing constants, then demonstrate the full ordinary-run paint replay. Deliver US3 with palette contrast, grayscale recognition, and smoother optional trail. Validate the combination after all three increments land.

### Parallel Team Strategy

Draft gameplay contract tests and tune the motion model independently of UI reflow. Serialize shared geometry and integration edits in `playfield-geometry.ts`, `RunPanel.tsx`, `GameHost.tsx`, and `GameScene.ts` as indicated above. Do not overlap edits just because two stories are independently testable.

## Notes

- No change to public APIs, runtime dependencies, or storage formats is planned.
- Unavailable manual acceptance stays open with evidence of what was not run; a passing automated suite does not close it.
