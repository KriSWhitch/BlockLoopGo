---
description: "Implementation tasks for Prevent Obstacle Overlap"
---

# Tasks: Prevent Obstacle Overlap

**Input**: Design documents in `specs/009-fix-obstacle-overlap/`.
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contract](./contracts/obstacle-presentation.md), and [quickstart.md](./quickstart.md).
**Tests**: The specification requires independent story checks and measurable coverage. Write directed tests before the corresponding story implementation; capture the bird-overlap regression before fixing admission.
**Organization**: Shared prerequisites, three story increments in priority order, then release verification.

## Format: `[ID] [P?] [Story?] Description`

`[P]` marks work that can proceed alongside another listed task once its prerequisites are complete. `[US1]`–`[US3]` identify the story.

## Path Conventions

Source and test paths are relative to the repository root. Files named in the verification tasks are to be created during implementation if they do not already exist. Use the existing TypeScript, Vitest, Phaser, and Playwright setup; no new dependencies.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish baselines and deterministic test inputs before changing behavior.

- [X] T001 [P] Run and record the pre-change certified schedule, run, Simplified, and cue baselines from `tests/unit/certified-schedule.test.ts`, `tests/unit/certified-run.test.ts`, `tests/unit/simplified-encounters.test.ts`, and `tests/unit/cues.test.ts`; record results, including any measured actual-visibility lead shortfall, in `specs/009-fix-obstacle-overlap/validation-results.md`.
- [X] T002 [P] Create deterministic bird/bird, mixed ground/air, seam-crossing, and clear-at-endpoints-but-crossing-between placements with known expected outcomes in `tests/fixtures/obstacle-separation.ts`; reuse fixture conventions from `tests/fixtures/certified-encounter.ts` and keep test controls off the production UI.

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Share a continuous clearance proof and one admission path between the visual and collision stories.

- [X] T003 Add the bounded continuous polygon-pair clearance predicate in `src/game/geometry/swept-separation.ts` using the co-rotating midpoint clearance and displacement bound in [research.md](./research.md#continuous-collision-and-visible-separation). Support zero or supplied footprint padding, equal angular rates, containment, edge contact, and deterministic exhaustion. Use [data-model.md](./data-model.md) for `Collision region.evaluated polygon`, `Collision region.active time`, `Pair clearance result.placements`, `Pair clearance result.shared lifetime`, and `Pair clearance result.outcome`.
- [X] T004 Implement the queue-to-geometry adapter in `src/modes/endless/rules/obstacle-separation.ts`: validate proposed solid identity and placement, reuse the existing catalog evaluator and active clock, and test unique intra- and inter-encounter pairs over their common remaining lifetime. Use [data-model.md](./data-model.md) for `Placed obstacle.solid ID`, `Placed obstacle.catalog variant`, `Placed obstacle.reference angle/time`, `Placed obstacle.angular rate`, `Placed obstacle.owning encounter`, `Placed obstacle.visibility start/end`, and `Encounter and queue proposal.individually placed solids`.

**Checkpoint**: The predicate and adapter can be exercised without changing rendering or player collision geometry. Wire them into production only after the US1 regression is in place.

## Phase 3: User Story 1 - See Each Obstacle Clearly (Priority: P1)

**Goal**: A bird or any other obstacle is visibly separate from every concurrently visible obstacle, including during movement and resize (FR-002–004).

**Independent Test**: Observe the directed bird/bird and mixed cases on phone-sized and larger canvases, including narrow landscape and resize during flight. Reject overlap-inducing placements before appearance, and confirm safe pairs remain distinguishable.

### Tests for User Story 1

- [X] T005 [P] [US1] Add player-facing contract checks in `tests/e2e/obstacle-presentation.spec.ts` for separate silhouettes and unchanged visibility of safe pairs in desktop, phone, narrow landscape, and resize cases, using `tests/fixtures/obstacle-separation.ts`. Capture actual canvas evidence of draw extents rather than inferring separation solely from schedule metadata.
- [X] T006 [P] [US1] Add the original failure case in `tests/unit/obstacle-admission.test.ts`: construct two moving aircraft that would visibly overlap under the baseline queue, and assert the unsafe proposal is not published while an otherwise valid nearby placement is accepted. Run this regression against the ungated schedule before T009.

### Implementation for User Story 1

- [X] T007 [US1] Define the shared normalized outward-draw budget in `src/game/geometry/obstacle-footprint.ts`: scale stroke joins and decorative marks with the fitted radius without a pixel floor, and reserve raster tolerance for the smallest reference backing-canvas radius specified in [research.md](./research.md#continuous-collision-and-visible-separation). Pass the combined padding to `src/modes/endless/rules/obstacle-separation.ts`. Use [data-model.md](./data-model.md) for `Visual footprint.evaluated polygon` and `Visual footprint.conservative renderer budget`.
- [X] T008 [P] [US1] Apply the proportional budget from T007 to knockout and decorative drawing in `src/playfield/rendering/GameScene.ts`. In `tests/e2e/obstacle-presentation.spec.ts`, verify the outward extent at the smallest reference radius and the absence of a pixel floor when resizing to the compact stress case. Do not mask, reorder, or clip obstacles against one another to hide conflicts. Use [data-model.md](./data-model.md) for `Visual footprint.conservative renderer budget`.
- [X] T009 [P] [US1] Wire the footprint-aware queue check into `plan()` in `src/modes/endless/rules/certified-schedule.ts` after route recertification and visibility extension, before any admission or assisted renewal commits. Preserve the existing queue on rejection. Use [data-model.md](./data-model.md) for `Encounter and queue proposal.route certificate`, `Encounter and queue proposal.individually placed solids`, `Encounter and queue proposal.proposed visibility extensions`, `Encounter and queue proposal.warning timings`, and `Encounter and queue proposal.pacing/cadence reservations`.

**Checkpoint**: The original bird overlap fails before the fix and is prevented afterward. Safe visible pairs remain intact at supported sizes.

## Phase 4: User Story 2 - Keep Obstacle Collisions Distinct (Priority: P1)

**Goal**: Each solid has its own unchanged player collision polygon; no two active polygons intersect during their common lifetime (FR-001, FR-003–004).

**Independent Test**: Run directed fixtures for all catalog pairs and check each admitted pair's full active interval independently of rendering. Include compound constituents, contact between samples, equal rates, seam crossing, and the lifetime boundary at retirement.

### Tests for User Story 2

- [X] T010 [P] [US2] Add analytic continuous collision and clearance cases to `tests/unit/swept-separation.test.ts` for every same- and cross-variant pairing, reversing order where motion differs. Cover transient mid-interval intersection, containment, tangency, seam, equal rates, disjoint or exactly adjacent lifetimes, and exhausted proof budget.
- [X] T011 [P] [US2] In `tests/unit/certified-schedule.test.ts`, verify distinct IDs inside compound and atomic opening proposals and assert rollback of queue, warning schedule, and cadence reservations when constituents, new neighbors, visibility extension, or assisted renewal would conflict.

### Implementation for User Story 2

- [X] T012 [US2] Audit and wire all schedule mutation paths and the active-solid lifetime boundary in `src/modes/endless/rules/certified-schedule.ts`, `src/modes/endless/run/certified-run.ts`, and `src/modes/endless/run/certified-presentation.ts`: ensure initial/compound admissions, visibility extension and revised approaches all use the same gate; preserve a single authoritative placed polygon and ID per solid for both player contact and drawing, with no merging, padding of gameplay hit regions, or early retirement. Use [data-model.md](./data-model.md) for `Placed obstacle.solid ID`, `Placed obstacle.visibility start/end`, `Collision region.evaluated polygon`, and `Collision region.active time`.

**Checkpoint**: All directed continuous-time and transaction checks pass without requiring canvas inspection. Existing player-contact regressions still pass.

## Phase 5: User Story 3 - Preserve Fair Obstacle Sequences (Priority: P2)

**Goal**: Separation never weakens established visibility lead, warning timing, safe routes, cadence, or input behavior (FR-005–007).

**Independent Test**: Force a rejected candidate with a valid alternative, and then force exhaustion. Measure actual visible leads and committed response travel at each tier, verify no new ordinary cadence failures, and confirm Simplified retries without the Standard-only failure state.

### Tests for User Story 3

- [ ] T013 [P] [US3] Add deterministic candidate-retry, tier-transition, late-frame, opening-variation, and Simplified cases to `tests/unit/obstacle-pacing.test.ts`. Make all patterns fail separation at the preferred target but allow a valid placement at a later trial in the same cadence window. Test both successful retiming and rejection when retiming cannot preserve the other guarantees. Assert the actual-first-visible leads from [007](../007-obstacle-fairness/spec.md), the cadence limits from [008](../008-smooth-obstacle-cadence/spec.md), safe routes, warning order, and density/tier caps.
- [X] T014 [P] [US3] Add overlap-induced Standard exhaustion and accessible status checks in `tests/e2e/obstacle-pacing.spec.ts`, using `tests/fixtures/cadence-failure.ts` as a pattern. Ensure the fixture actually forces separation rejections, not an empty catalog. Exercise unchanged keyboard, mouse, touch and no-input behavior using the existing controls and accessibility suites.

### Implementation for User Story 3

- [X] T015 [US3] In `src/modes/endless/run/certified-run.ts` and `src/modes/endless/rules/certified-schedule.ts`, follow the [bounded Standard retry order](./research.md#rejection-pacing-and-verification): exhaust eligible patterns at the preferred position, then try ascending 5-degree alternatives under the existing deadlines. Report accessible cadence failure only when no remaining trial can qualify before the deadline. Preserve Simplified ordering and retry, opening variety, and separated ground/air compounds. Use [data-model.md](./data-model.md) for `Pair clearance result.outcome` and `Encounter and queue proposal.pacing/cadence reservations`.
- [ ] T016 [US3] In `src/modes/endless/run/certified-run.ts` and `src/modes/endless/rules/certified-schedule.ts`, enforce the full tier lead from actual first visibility before unsafe response or contact. For any confirmed shortfall, including one reproduced at baseline, recertify the needed delay through the shared schedule transaction; defer or reject if the delay breaks separation or another guarantee. Any remaining shortfall blocks acceptance. Use [data-model.md](./data-model.md) for `Placed obstacle.visibility start/end` and `Encounter and queue proposal.proposed visibility extensions`.

**Checkpoint**: An unsafe candidate is never displayed to save cadence. All ordinary runs under validation meet the existing pacing gates; forced Standard failures are reported and not counted as cadence passes.

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Collect feature-level evidence and check that the fix preserves unrelated gameplay.

- [ ] T017 Run the seeded matrix in [quickstart.md](./quickstart.md#validation-scenarios) with at least 100 initialized runs per difficulty and screen-size class, reaching all existing tiers across the batch. Check continuous clearance and visible overlap among admitted obstacles only. Separately run directed admission/rejection checks for every catalog pairing. Record the two results separately, plus cadence and actual-lead failures, in `specs/009-fix-obstacle-overlap/validation-results.md` (SC-001–003, SC-005).
- [ ] T018 Conduct the recognition review from `specs/009-fix-obstacle-overlap/quickstart.md`: 10 players view concurrent encounters, with at least 9 correctly distinguishing the obstacles. Record the outcome for SC-004 in `specs/009-fix-obstacle-overlap/validation-results.md` after T017 has finished writing; if unavailable, record **Not Run**, not a pass.
- [ ] T019 Execute the typecheck, unit and desktop/mobile Playwright commands in `specs/009-fix-obstacle-overlap/quickstart.md`; verify scoring, progression, existing contact, input and accessibility regressions, and record results and release gaps in `specs/009-fix-obstacle-overlap/validation-results.md` after T017–T018.

## Dependencies & Execution Order

### Phase Dependencies

Setup → Foundation (T003 → T004) → US1 (T005/T006, then T007 → T008/T009) → US2 → US3 → Polish. T010 and T011 may be authored after the foundation in separate files; T012 must wait for the shared gate in T009 and those tests. T015–T016 follow T012 and T013–T014; T016 follows T015. Complete the story checkpoints before T017 → T018 → T019; these three tasks update the same results file.

### User Story Dependencies

| Story | Production dependency | Independently demonstrable outcome |
|-------|-----------------------|-------------------------------------|
| US1 | Shared geometry and queue adapter | Safe visible silhouettes remain separate; unsafe placements never appear. |
| US2 | Same shared gate installed by US1; no renderer dependency for verification | Every active constituent keeps its own non-intersecting gameplay region. |
| US3 | US1/US2 separation behavior and verified transaction semantics | Rejections preserve lead, safe routes and cadence or follow the existing profile fallback. |

### Within Each User Story

Author the directed checks before the corresponding behavior changes. Separate test code from production scheduling and rendering files, and verify each story checkpoint before enabling the next behavior change.

### Parallel Opportunities

Setup baseline and fixture authoring (T001/T002) can run together. Do not parallelize changes to `src/modes/endless/rules/certified-schedule.ts` or `src/modes/endless/run/certified-run.ts`.

## Parallel Examples

- **US1**: Author T005 and T006 together. After T007, implement T008 (renderer) and T009 (scheduler) in parallel.
- **US2**: Author T010 (geometry tests) and T011 (schedule tests) in parallel, then perform T012 and rerun both.
- **US3**: Author T013 (simulation tests) and T014 (browser fallback checks) together, then integrate T015 followed by T016.

## Implementation Strategy

### MVP First

Complete the shared foundation and US1 to demonstrate the reported visual fix. The visual footprint encloses the collision polygon, so the MVP uses real collision separation rather than a visual workaround. Keep US2 as a release gate for the explicit collision requirement and US3 as a release gate for pacing and accessibility.

### Incremental Delivery

Add continuous-time collision and transaction evidence in US2, then exercise Standard and Simplified retry behavior in US3. Complete the cross-cutting validation before marking the feature accepted.

### Parallel Team Strategy

Keep the schedule/run transaction changes with one owner. Renderer and independent test work can proceed in the marked parallel groups.

## Notes

- Source and test implementation, test execution, and player review are future work; this checklist tracks what remains to be done.
- An expected rejection verifies the admission gate but does not count as a successful encounter or cadence run. An unrun check does not satisfy its acceptance criterion. See [data-model.md](./data-model.md) and [quickstart.md](./quickstart.md).
