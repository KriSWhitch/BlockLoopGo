# Tasks: Gameplay Pacing and Visual Refinement

**Input**: Design documents from `/specs/006-gameplay-pacing/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Verification is integrated into the relevant implementation tasks; no standalone test-only tasks are added.

## Format

Every task follows `- [ ] Tnnn [P?] [USn?] Description with exact file path(s)`. `[P]` appears only where work is independent and can proceed in parallel.

## Phase 1: Setup

**Purpose**: Project initialization is already complete. Reuse the existing TypeScript, Next.js, Vitest, and Playwright toolchain; no new dependencies or project scaffolding are needed.

No setup tasks.

---

## Phase 2: Foundational

**Purpose**: The existing certified scheduler, route proofs, profiles, and shared playfield are the foundation for this feature. All changes can be made within their respective user-story increments, so no separate blocking infrastructure task is required.

No foundational tasks.

---

## Phase 3: User Story 1 - Read and Plan Upcoming Encounters (Priority: P1) - MVP

**Goal**: Give Standard players the specified on-playfield recognition lead and expose a tier-appropriate sequence while preserving certified route safety, warning order, and solid caps.

**Independent Test**: Exercise every Standard tier, all obstacle types (including moving aircraft and compound encounters), and relevant transitions. Measure first distinguishable canvas visibility against the earliest certified response demand, count distinct upcoming encounters (each compound counts once) and visible solids (each compound constituent counts separately), and replay supported responses. Verify Simplified behavior and cue publication remain unchanged.

### Implementation

- [X] T001 [US1] Define Standard tier lead targets (800/700/600/500/400 ms) and upcoming-encounter counts alongside the existing caps in `src/modes/endless/rules/profiles.ts`; implement `Standard Tier Pacing.tier`, `Standard Tier Pacing.minimumVisibleLeadMs`, `Standard Tier Pacing.upcomingEncounterCount`, and `Standard Tier Pacing.visibleSolidCap` as defined in `specs/006-gameplay-pacing/data-model.md`.
- [X] T002 [US1] Extend route certification and admission in `src/modes/endless/rules/route-certificates.ts` and `src/modes/endless/rules/certified-schedule.ts` so each Standard solid's first full-opacity, unclipped, unobscured catalog silhouette meets its tier target before the earliest required response or grounded passage; implement `Upcoming Encounter Sequence.visibleFromMs`, `Upcoming Encounter Sequence.responseDemandMs`, and `Upcoming Encounter Sequence.visibleLeadMs` as defined in `specs/006-gameplay-pacing/data-model.md`, rejecting or deferring candidates that cannot meet them.
- [X] T003 [US1] Extend bounded lookahead and emitted playfield solids in `src/modes/endless/run/certified-run.ts` and `src/modes/endless/rules/certified-schedule.ts` so the Standard run presents the required sequence of complete, individually unobscured silhouettes without exceeding the active cap; implement `Upcoming Encounter Sequence.tier`, `Upcoming Encounter Sequence.encounters` (with a `patternId` per encounter), `Upcoming Encounter Sequence.solids`, `Upcoming Encounter Sequence.safeTrajectoryCertificate`, and `Upcoming Encounter Sequence.visibleUntilMs` as defined in `specs/006-gameplay-pacing/data-model.md`, and preserve Simplified's existing one-at-a-time behavior.
- [ ] T004 [US1] Verify tier visibility, distinct encounter counts (count each compound encounter once), constituent-solid caps, response safety, warning order, and Simplified regressions by extending `tests/unit/certified-schedule.test.ts`, `tests/unit/encounter-feasibility.test.ts`, `tests/unit/simplified-encounters.test.ts`, and `tests/e2e/encounters.spec.ts`; measure first visibility from the actual canvas frame where each complete silhouette is fully opaque, unclipped, and unobscured, not from cue timestamps.

**Checkpoint**: Standard lead and sequence criteria pass independently across tiers, while existing Simplified guarantees remain intact.

---

## Phase 4: User Story 2 - See Varied Obstacle Placement (Priority: P2)

**Goal**: Select varied first-three encounter openings and relative gaps across fresh Standard attempts, admitting only complete certified candidates.

**Independent Test**: Initialize 20 independent Standard attempts with controlled random-source values, capture each first-three signature, and verify at least eight distinct signatures. Confirm every selected opening passes route, warning, visibility, response, and progression constraints, and that rejected candidates leave no partial schedule mutation.

### Implementation

- [X] T005 [US2] Replace cyclic opening selection in `src/modes/endless/run/certified-run.ts` with a bounded per-attempt candidate selector over eligible certified patterns and placements; implement `Certified Encounter Opening.encounters` (with a `patternId` per encounter), `Certified Encounter Opening.relativeAngularGaps`, `Certified Encounter Opening.signature`, `Certified Encounter Opening.randomSource`, and `Certified Encounter Opening.attemptState` as defined in `specs/006-gameplay-pacing/data-model.md`. For each adjacent pair, test directed clockwise gaps from 5° to 355° in 5° increments, use the smallest gap appearing in a whole-sequence-certified placement at actual tier speed and response lead as the baseline, add only 0°/10°/20° when the result remains in 5°–355°, and re-certify after each addition; compare signatures using nearest-5° normalization, and keep production randomness runtime-only and injectable. Extend `tests/unit/certified-run.test.ts` to assert eight normalized signatures across 20 attempts and that selection and route certification are not performed per animation frame.
- [X] T006 [US2] Make complete opening admission atomic in `src/modes/endless/rules/certified-schedule.ts` and verify candidate rejection/fallback in `tests/unit/certified-schedule.test.ts`; ensure each opening has at least one safe continuous Jump/no-input trajectory across the complete sequence, including any close obstacles intended for one held jump, and uses the same route, warning, lead, safe-window, visibility-cap, and tier-five pacing checks as ordinary encounters; no partial queue or history mutation on rejection.

**Checkpoint**: Fresh attempts vary their first-three signatures, and every committed opening remains certified.

---

## Phase 5: User Story 3 - Read Clean Obstacle and Ball Shapes (Priority: P2)

**Goal**: Remove the awkward triangle from the ball and give the Tower a broad upper structure above a narrower lower support without changing player contact geometry or desynchronizing rendered and certified obstacle shapes.

**Independent Test**: Inspect grounded and airborne ball frames and all building silhouettes in regular and Reduced Motion settings at 390 × 844, 844 × 390, and 1440 × 900. Confirm the ball has no triangular surface mark and remains distinguishable from the track; confirm the Tower renderer and route certification use the same revised outline and supported jump responses remain safe.

### Implementation

- [X] T007 [P] [US3] Remove the triangular player decoration from `src/playfield/rendering/GameScene.ts`; retain the existing circular player/contact geometry and, only if needed for static distinction, use a non-triangular mark. Extend `tests/e2e/playfield.spec.ts` to verify grounded and airborne appearance in regular and Reduced Motion settings and ensure the ball is distinguishable from the track without motion.
- [X] T008 [P] [US3] Reshape the Tower polygon in `src/modes/endless/rules/obstacle-catalog.ts` so its broad structure is above its narrower support, keeping the catalog as the shared source for rendering and route certification; update `tests/unit/encounter-feasibility.test.ts` and `tests/e2e/encounters.spec.ts` to verify the complete silhouette and re-certify affected Tower routes under the new pacing rules.

**Checkpoint**: Ball and Tower appearance criteria pass without changing player geometry or invalidating certified Tower routes.

---

## Phase 6: Polish and Cross-Cutting Verification

**Purpose**: Keep the validation guide runnable and verify that the integrated change preserves existing project behavior.

- [X] T009 Update `specs/006-gameplay-pacing/quickstart.md` with the exact repository commands `npm run test:unit`, `npm run test:e2e`, `npx playwright test --config tests\playwright.shared.config.ts`, `npm run typecheck`, and `npm run build`; document the shared-consumer export assertions and physical-phone Chrome performance procedure.
- [X] T010 Measure SC-006 on any physical phone running Chrome at 390 × 844 during a 60-second Standard tier-five run with three visible solids; record frame-interval sample count, percentage at or under 16.7 ms, phone model, browser version, and outcome in `specs/006-gameplay-pacing/validation-results.md`. If unavailable, mark Not Run and leave SC-006 unvalidated (not passed).
- [ ] T011 Run the commands and fixture-export assertion in `specs/006-gameplay-pacing/quickstart.md`: verify `npm run test:unit`, `npm run test:e2e`, `npx playwright test --config tests\playwright.shared.config.ts`, `npm run typecheck`, and `npm run build`; record manual accessibility checks as Not Run when unavailable.

---

## Dependencies and Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Complete; no project initialization task is needed.
- **Foundational (Phase 2)**: Existing architecture suffices; no separate blocking work is needed.
- **User Story 1 (Phase 3)**: Starts immediately and is the MVP. T001 precedes T002, which precedes T003 because they both change the scheduler; T004 verifies the integrated pacing and sequence behavior.
- **User Story 2 (Phase 4)**: Depends on US1 so candidate selection can enforce the completed visibility and sequence rules. T005 precedes T006's atomic admission verification.
- **User Story 3 (Phase 5)**: The ball task T007 is independent and may run alongside US1/US2. The Tower task T008 follows US1's route/pacing changes, then may run in parallel with US2 because it changes the catalog and its own route/render tests.
- **Polish (Phase 6)**: T009 follows implementation; T010 and T011 follow T009 and all desired stories. Complete both acceptance checks before declaring the feature validated.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories.
- **US2 (P2)**: Depends on US1's certified visibility and lookahead behavior; it cannot safely choose openings before those constraints are enforced.
- **US3 (P2)**: Ball appearance is independent. Tower clearance verification depends on US1's final certificate rules; neither part depends on encounter randomization in US2.

### Parallel Opportunities

- **T007 (ball appearance)** can proceed in parallel with US1 and US2 work because it touches the shared renderer and playfield appearance tests, not the scheduler or route rules.
- After US1, T005 and T008 can run in parallel: the opening selector uses the run/scheduler and certified-run tests; Tower geometry uses the catalog and encounter-feasibility/render tests.
- T009's quickstart update may be drafted while independent implementation tasks are underway, but complete it after the desired stories so it documents their final validation commands and procedures. T010 and T011 follow T009 and are the performance and integrated regression gates.

### Dependency Graph

```text
T001 -> T002 -> T003 -> T004 -> T005 -> T006
                             T004 --------> T008 [P]
T007 (independent of T001-T006)
T004, T006, T007, T008 -> T009 -> T010
                                  \-> T011
```

## Parallel Execution Examples

### User Story 1

Implement T001 first because the tier policy is consumed by route certification and scheduling. Complete T002 before T003 because both change the certified scheduler and T003 depends on T002's lead-admission behavior. Run T004 once both are integrated.

### User Story 2

```text
After US1:
Task T005: Implement bounded per-attempt opening selection in src/modes/endless/run/certified-run.ts
Task T008: Independently reshape the Tower in src/modes/endless/rules/obstacle-catalog.ts and update its rendering/certification checks
```

After T004, T005 and T008 touch distinct source and test modules and can proceed in parallel. T006 follows T005 to verify atomic route admission.

### User Story 3

```text
Task T007: Remove the triangular ball decoration and verify playfield rendering
Task T008: Reshape Tower geometry and verify certified clearance (after US1 route changes)
```

T007 is independent and may run before T008. T008 may begin after T004, concurrently with T005, because it touches distinct files and its Tower routes are checked against the completed US1 certificates.

## Implementation Strategy

### MVP First

1. Complete US1 (T001–T004): establish tier lead, visible sequence counts, and verified safe responses.
2. Stop and validate US1 independently; do not begin randomized scheduling until its guarantees are enforced.
3. Add US2 (T005–T006) for varied, fully certified openings.
4. Add US3 (T007–T008), allowing the independent ball task to proceed earlier and keeping Tower recertification after US1.
5. Complete T009–T011 and report unavailable manual checks honestly.

### Incremental Delivery

Deliver US1 as the first playable improvement, then US2 as a separate pacing increment, then US3 visual refinement. Each story's independent test criteria must pass before treating that story as complete; the final integrated checks cover regressions across all shipped behavior.

## Notes

- `[P]` marks T007 (independent ball rendering) and T008 (Tower work independent of US2 after US1 route changes).
- Every implementation task has an exact repository path; all constrained data-model fields are explicitly cited in their implementing task.
- Task descriptions reference `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/game-pacing.md`, and `quickstart.md` for full requirements rather than duplicating their contents.
