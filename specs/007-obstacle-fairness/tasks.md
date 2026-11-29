# Tasks: Fair Obstacle Pacing and Openings

**Input**: Design documents from `/specs/007-obstacle-fairness/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [quickstart.md](./quickstart.md)

**Tests**: Acceptance requirements explicitly require measured visibility, randomized opening distribution, and route safety, so focused unit and browser regression tests are included.

## Format

Every task follows `- [ ] Tnnn [P?] [USn?] Description with exact file path(s)`. `[P]` appears only when the work uses separate files and has no unfinished prerequisite.

## Phase 1: Setup

**Purpose**: The repository, dependencies, and test infrastructure already exist; no setup changes are required.

No setup tasks.

---

## Phase 2: Foundational

**Purpose**: Reuse the current route certification and atomic scheduler. There is no separate infrastructure prerequisite; story-specific changes remain in their own phases.

No foundational tasks.

---

## Phase 3: User Story 1 - See Obstacles in Time to React (Priority: P1) - MVP

**Goal**: Ensure the actual complete obstacle silhouette is visible for the revised tier-specific reaction lead, and safely defer/reject encounters if actual rendering is late.

**Independent Test**: Exercise every Standard tier and stationary, moving, and compound encounters. Measure from the first actually rendered complete silhouette that is fully opaque, unclipped, and unobscured to the earliest safe-response start or grounded passage; verify 1000/900/800/700/600 ms at tiers 1–5, including delayed frames and phone-sized and larger viewports. Scheduled visibility is only a prediction; late-frame deferral must preserve the measured lead and complete sequence or the candidate must be rejected/deferred.

### Tests for User Story 1

- [X] T001 [P] [US1] Add unit regressions for revised tier leads, late-render deferral/rejection, moving and compound encounters, full-sequence safety, and unchanged Simplified behavior in `tests/unit/certified-schedule.test.ts`, `tests/unit/encounter-feasibility.test.ts`, and `tests/unit/simplified-encounters.test.ts`.
- [X] T002 [P] [US1] Extend the canvas test to identify each complete first-visible silhouette and measure its active-time lead against the certified response demand at all Standard tiers, after delayed frames, and at phone-sized and larger viewports in `tests/e2e/encounters.spec.ts`.

### Implementation for User Story 1

- [X] T003 [US1] Update the Standard tier lead table and route predictions for the revised targets; implement the predicted/certified interval fields from `data-model.md` **Visible Lead Interval.scheduledVisibleFromMs**, **Visible Lead Interval.predictedResponseDemandMs**, **Visible Lead Interval.responseDemandMs**, **Visible Lead Interval.visibleLeadMs**, **Visible Lead Interval.lateRenderDeferralMs**, **Visible Lead Interval.tier**, and **Visible Lead Interval.minimumLeadMs**, plus **Playable Encounter Sequence.visibleLeads** and **Playable Encounter Sequence.visibleSolidCount**, in `src/modes/endless/rules/profiles.ts`, `src/modes/endless/rules/route-certificates.ts`, and `src/modes/endless/rules/certified-schedule.ts`.
- [X] T004 [US1] Report `data-model.md` **Visible Lead Interval.firstVisibleFrameMs** from each actual rendered solid and preserve the Standard lead by limiting active-time catch-up to the shared 50 ms render guard, so warnings and collision timing cannot fast-forward past an unrendered frame. Integrate reporting without per-frame React updates and preserve Simplified behavior in `src/game/motion/frame-clock.ts`, `src/modes/endless/run/certified-run.ts`, `src/modes/endless/run/certified-presentation.ts`, `src/modes/endless/screens/RunPanel.tsx`, and `src/playfield/rendering/GameScene.ts`.

**Checkpoint**: Actual canvas visibility meets all five revised tier targets, or the affected encounter is safely deferred/rejected; no late appearance is immediately unavoidable, and Simplified remains unchanged.

---

## Phase 4: User Story 2 - Learn the Game Without Memorizing Its Opening (Priority: P1)

**Goal**: Distribute the first three Standard encounter identities and absolute player-relative positions across fresh attempts while certifying each complete opening.

**Independent Test**: Start 20 independently initialized runs with varied controlled random samples. Compare each opening's ordered identities and clockwise positions relative to the starting position, rounded to the nearest 5 degrees; verify at least eight distinct signatures, no signature more than four times, at least three distinct ordered identity sequences independent of positions, and at least three 90-degree sectors covered by each encounter rank. Confirm each opening passes complete-sequence certification and rejection is atomic.

### Tests for User Story 2

- [X] T005 [P] [US2] Extend deterministic opening tests to assert at least eight normalized player-relative signatures, no signature more than four times, at least three distinct ordered identity sequences, three-sector coverage at each encounter rank, and unchanged randomness during frame advancement in `tests/unit/certified-run.test.ts`.
- [X] T006 [P] [US2] Add admission regressions proving a rejected opening leaves the schedule queue and pacing history unchanged and every admitted candidate has a safe complete-sequence trajectory in `tests/unit/certified-schedule.test.ts`.

### Implementation for User Story 2

- [X] T007 [US2] Replace gap-only opening diversity with bounded candidate selection across eligible encounter identities and absolute player-relative positions; implement the fields from `data-model.md` **Encounter Opening.encounters**, **Encounter Opening.patternId**, **Encounter Opening.relativePositionDegrees**, **Encounter Opening.signature**, **Encounter Opening.attemptState**, and **Encounter Opening.randomSource** in `src/modes/endless/run/certified-run.ts`.
- [X] T008 [US2] Admit each proposed opening atomically only after whole-sequence route, warning, response, visibility, cap, and tier checks; implement and validate the fields in `data-model.md` **Playable Encounter Sequence.encounters**, **Playable Encounter Sequence.safeTrajectoryCertificate**, **Playable Encounter Sequence.visibleLeads**, and **Playable Encounter Sequence.visibleSolidCount** in `src/modes/endless/rules/certified-schedule.ts` and `src/modes/endless/run/certified-run.ts`.

**Checkpoint**: Twenty controlled attempts meet all identity, frequency, and sector-distribution thresholds; every committed opening has a complete safe trajectory.

---

## Phase 5: Polish & Cross-Cutting Validation

**Purpose**: Verify the revised user-facing criteria, preserve reproducibility, and report manual evaluation status honestly.

- [X] T009 Update the validation procedure for revised tier leads, actual-versus-predicted visibility, safe late-frame deferral, identity-order diversity, position sectors, and atomic whole-sequence safety in `specs/007-obstacle-fairness/quickstart.md`.
- [ ] T010 Run the focused unit and browser suites, `npm run typecheck`, and `npm run build`; record tier-by-tier observed leads, opening distribution results, viewport coverage, and manual evaluation status in `specs/007-obstacle-fairness/validation-results.md`.
- [ ] T011 Conduct the specified first-play evaluation with 10 participants unfamiliar with the opening patterns; record whether each identifies and safely responds to all first three encounters before their deadlines, and mark SC-004 passing only if at least 8 succeed, in `specs/007-obstacle-fairness/validation-results.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No tasks; project setup is already complete.
- **Foundational (Phase 2)**: No tasks; existing scheduler and route certification are reused.
- **User Stories (Phase 3+)**: US1 must be completed and verified before US2 because randomized opening positions depend on the revised lead and admission rules.
- **Polish (Phase 5)**: Depends on US1 and US2 implementation; T011 is the manual acceptance gate for SC-004.

### User Story Dependencies

- **User Story 1 (P1)**: No dependency on another feature story; deliverable MVP for fair reaction time.
- **User Story 2 (P1)**: Depends on US1's revised lead/admission behavior; every sampled absolute position must pass the same corrected certification.

### Within Each User Story

- US1: T001 and T002 are independent test work and may run in parallel; T003 follows regression coverage; T004 follows T003 because render-time feedback uses the predicted schedule contract.
- US2: T005 and T006 are independent test work and may run in parallel; T007 follows T005; T008 follows T006 and T007 to preserve atomic admission.
- Polish follows both stories. T009 documents the criteria; T010 validates automation/build; T011 records the separate participant-based criterion.

### Parallel Opportunities

- **US1**: T001 and T002 can run in parallel because they modify separate unit-test and browser-test files.
- **US2**: T005 and T006 can run in parallel because they cover opening selection and atomic scheduling in separate test files.
- **Cross-story**: No story implementation is marked parallel because US2 depends on US1's corrected lead guarantee.

## Parallel Example: User Story 1

```text
Task: T001 — Add tier/admission unit regressions in tests/unit/certified-schedule.test.ts, tests/unit/encounter-feasibility.test.ts, and tests/unit/simplified-encounters.test.ts
Task: T002 — Add actual first-silhouette browser assertions in tests/e2e/encounters.spec.ts
```

## Parallel Example: User Story 2

```text
Task: T005 — Add deterministic player-relative opening distribution assertions in tests/unit/certified-run.test.ts
Task: T006 — Add atomic admission and complete-sequence regressions in tests/unit/certified-schedule.test.ts
```

## Implementation Strategy

1. Deliver the MVP reaction-time guarantee in US1 first; fail closed by deferring/rejecting encounters rather than relaxing required lead or safety.
2. After US1 passes, implement absolute-position opening variation in US2 and test diversity by identity order, position sector, and signature frequency.
3. Finish with cross-viewport/browser, unit, typecheck, and build validation.
4. Conduct the specified participant evaluation. If it cannot be run, record **Not Run** as unverified/non-passing; it does not satisfy SC-004.
