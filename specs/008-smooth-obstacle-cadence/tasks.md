# Tasks: Smooth Obstacle Cadence

**Input**: Design documents from `/specs/008-smooth-obstacle-cadence/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [quickstart.md](./quickstart.md)

**Tests**: Test tasks cover the specification's measurable acceptance criteria, including first-lap and rolling cadence, tier targets and transitions, atomic fallback, accessible cadence-failure termination, and unchanged Simplified behavior.

**Organization**: Tasks are grouped by user story and ordered for independent validation.

## Format

Every task follows `- [ ] Tnnn [P?] [USn] Description with exact file path(s)`.

---

## Phase 1: Setup

**Purpose**: The repository, runtime, and test infrastructure already exist; no setup changes are required.

No setup tasks.

---

## Phase 2: Foundational

**Purpose**: The existing certified schedule and route certificates provide the shared admission boundary; no blocking infrastructure changes are required.

No foundational tasks.

---

## Phase 3: User Story 1 - Keep Obstacles Coming (Priority: P1) - MVP

**Goal**: Ensure the opening response point occurs by the first lap, every rolling lap has at least one safe response point, and rejected candidates cannot cause droughts or catch-up bursts.

**Independent Test**: Simulate deterministic Standard runs and record certified response-demand travel angles. Verify the opening bound, one-to-two response points in each rolling 360-degree interval, and unchanged committed state after rejection. Force all candidates to miss their safe deadlines and verify Standard ends with an accessible cadence-failure status, admits no unsafe obstacle, and counts the run as a failure rather than a cadence pass.

### Tests for User Story 1

- [X] T001 [P] [US1] Add deterministic run tests for first response within 360 degrees, tier-1 visibility lead, and the rolling response-point floor in `tests/unit/certified-run.test.ts`.
- [X] T002 [P] [US1] Add schedule tests for rolling one-to-two bounds, `(start, end]` boundary behavior, compound encounter counting, finite candidate alternatives, candidate-specific retry deadlines, and atomic state preservation after rejection in `tests/unit/certified-schedule.test.ts`.
- [X] T003 [P] [US1] Add a browser test that forces all safe candidates to miss their deadlines and verifies the run ends with an accessible cadence-failure status, admits no unsafe obstacle, and is not reported as a cadence pass in `tests/e2e/encounters.spec.ts`.

### Implementation for User Story 1

- [X] T004 [P] [US1] Define the Standard tier cadence target table in `src/modes/endless/rules/profiles.ts`, implementing `Standard Tier Cadence Target.tier`, `Standard Tier Cadence Target.encountersPerFiveLaps`, `Standard Tier Cadence Target.travelWindowDegrees`, and `Standard Tier Cadence Target.targetSpacingDegrees` as defined in `data-model.md`.
- [X] T005 [P] [US1] Add runtime cadence-state types in `src/modes/endless/types/endless.ts`, implementing `Cadence Schedule State.tier`, `Cadence Schedule State.tierWindowStartTravelDegrees`, `Cadence Schedule State.tierWindowEndTravelDegrees`, `Cadence Schedule State.lastCommittedResponseTravelDegrees`, `Cadence Schedule State.nextTargetTravelDegrees`, `Cadence Schedule State.cadencePhaseDegrees`, and `Cadence Schedule State.committedPoints` according to `data-model.md`.
- [X] T006 [US1] Track certified response points and atomically enforce the opening and rolling-lap bounds in `src/modes/endless/rules/certified-schedule.ts`; implement `Encounter Response Point.encounterId`, `Encounter Response Point.responseDemandMs`, `Encounter Response Point.responseTravelDegrees`, `Encounter Response Point.tier`, and `Encounter Response Point.solidCount` according to `data-model.md`.
- [X] T007 [US1] Integrate the cadence target with Standard opening and ongoing admissions in `src/modes/endless/run/certified-run.ts`, ensuring response points use certified player-travel demand and preserving the existing visibility lead and Simplified scheduling behavior.
- [X] T008 [US1] Evaluate every currently eligible pattern at most once per scheduler checkpoint in randomized order in `src/modes/endless/run/certified-run.ts` and `src/modes/endless/rules/certified-schedule.ts`; derive candidate-specific latest admissible checkpoints from certified response bounds, visibility lead, and warning deadlines, retry the same target only while a candidate remains safe, and leave committed state unchanged after rejection.
- [X] T009 [US1] End Standard with an explicit cadence-failure reason when no safe candidate remains, implementing `Cadence Schedule State.cadenceFailure` as defined in `data-model.md` and surfacing the failure through `src/modes/endless/types/endless.ts`, `src/modes/endless/run/certified-run.ts`, `src/modes/endless/screens/copy.ts`, and `src/modes/endless/screens/RunPanel.tsx` without changing collision behavior.

**Checkpoint**: The first Standard decision arrives by the end of the first lap; every rolling lap has one or two response points; rejection cannot mutate the committed schedule; exhausted safe alternatives end the run as a clearly reported cadence failure.

---

## Phase 4: User Story 2 - Increase Challenge Gradually (Priority: P2)

**Goal**: Meet the tier-specific 5–9 response-point targets across 1800 degrees, rebase target windows exactly on tier changes, and preserve the rolling limits and Simplified behavior.

**Independent Test**: Hold each Standard tier constant for 1800 degrees and count distinct response points in `(start, end]`; verify minimum counts of 5/6/7/8/9 and no rolling interval with zero or more than two points. Change tiers mid-run and verify the new target window starts at the exact transition angle, only later responses count toward its minimum, and earlier responses remain in rolling checks. Confirm Simplified behavior and controls remain unchanged.

### Tests for User Story 2

- [X] T010 [P] [US2] Add deterministic tests for the five fixed-tier 1800-degree minimums, distributed response spacing, and rolling one-to-two bounds in `tests/unit/certified-run.test.ts`.
- [X] T011 [P] [US2] Add tests for exact tier-window rebasing, `(start, end]` endpoints, rolling bounds across tier transitions, and unchanged Simplified cadence in `tests/unit/certified-schedule.test.ts` and `tests/unit/simplified-encounters.test.ts`.

### Implementation for User Story 2

- [X] T012 [US2] Distribute each tier's cadence targets across its 1800-degree window in `src/modes/endless/rules/certified-schedule.ts` and `src/modes/endless/run/certified-run.ts`, using the corresponding target and cadence-state fields defined in `data-model.md` without carrying prior-tier shortfall forward.
- [X] T013 [US2] Rebase cadence phase and the target window at the exact Standard tier transition angle in `src/modes/endless/rules/certified-schedule.ts` and `src/modes/endless/run/certified-run.ts`; implement `Cadence Schedule State.tierWindowStartTravelDegrees` and `Cadence Schedule State.tierWindowEndTravelDegrees` according to `data-model.md` while retaining earlier committed points for rolling checks.
- [X] T014 [US2] Add browser regression coverage for tier-transition cadence, rendered visibility lead, warning behavior, and unchanged Simplified behavior on phone-sized and larger viewports in `tests/e2e/encounters.spec.ts`.

**Checkpoint**: Fixed-tier targets and transition windows are met without an empty or bursty rolling lap, unsafe route, weakened visibility lead, or Simplified behavior change.

---

## Phase 5: Polish & Cross-Cutting Validation

**Purpose**: Verify the complete feature and preserve explicit validation outcomes.

- [X] T015 Run the commands and scenarios in `specs/008-smooth-obstacle-cadence/quickstart.md`, fix feature-related failures, and record automated and manual outcomes in `specs/008-smooth-obstacle-cadence/validation-results.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No tasks; project setup already exists.
- **Foundational (Phase 2)**: No tasks; existing certified scheduling and route-certificate infrastructure is reused.
- **User Stories**: US1 establishes response-point tracking, bounded retries, and fail-closed reporting; US2 depends on those invariants to add stable-tier progression and exact transition windows.
- **Polish (Phase 5)**: Depends on US1 and US2 implementation.

### User Story Dependencies

- **User Story 1 (P1)**: MVP. T001–T003 are parallel test tasks; T004 and T005 define the target and runtime state; T006–T009 implement certified response tracking, run integration, bounded alternatives, and accessible cadence-failure termination.
- **User Story 2 (P2)**: Depends on US1. T010 and T011 are parallel tests; T012 and T013 implement distributed tier targets and transition rebasing; T014 validates browser behavior and responsive surfaces.

### Parallel Opportunities

- **US1**: T001, T002, and T003 can run in parallel because they modify separate test files. T004 and T005 can run in parallel because they modify separate implementation files.
- **US2**: T010 and T011 can run in parallel because their test changes are separated by test file; T012 and T013 must follow US1 and coordinate the shared scheduler/run files.

## Parallel Examples

### User Story 1

```text
Task: T001 — Add opening and rolling-cadence run tests in tests/unit/certified-run.test.ts
Task: T002 — Add schedule-boundary and atomic-rejection tests in tests/unit/certified-schedule.test.ts
Task: T003 — Add accessible fail-closed browser test in tests/e2e/encounters.spec.ts
```

### User Story 2

```text
Task: T010 — Add fixed-tier cadence tests in tests/unit/certified-run.test.ts
Task: T011 — Add transition and Simplified regression tests in tests/unit/certified-schedule.test.ts and tests/unit/simplified-encounters.test.ts
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete US1 tests and implementation.
2. **Stop and validate** first-lap cadence, rolling bounds, bounded candidate fallback, accessible fail-closed reporting, and unchanged Simplified behavior.
3. Keep a cadence-failure termination classified as a failed run, never as a cadence pass.

### Incremental Delivery

1. Deliver the P1 cadence floor and safe failure behavior as the MVP.
2. Add P2 tier-specific 1800-degree targets and transition rebasing.
3. Run browser, viewport, focused unit, typecheck, and build validation.
4. Record blocked or unavailable manual checks as Not Run; do not treat them as passing.
