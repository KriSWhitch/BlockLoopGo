---
description: "Task list for Accessibility Visual Refinement"
---

# Tasks: Accessibility Visual Refinement

**Input**: Design documents from `specs/010-accessibility-visual-polish/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/accessibility-experience.md`, and `quickstart.md`

**Tests**: Test tasks are included because the feature asks to debug and verify the settings and defines measurable acceptance criteria. Write tests first and confirm they fail before implementation.

**Organization**: Tasks are grouped by the three user stories in `spec.md`. Each story has an independent test path.

## Format

Every task follows `- [ ] T### [P?] [Story?] Description with file path`.

- **[P]** marks tasks that can proceed in parallel because they modify different files and have no incomplete prerequisite.
- **[Story]** maps a task to its user story. Setup, Foundational, and Polish tasks have no story label.
- Every task names the file or files to change.

## Path Conventions

- Application code is under `src/`.
- Unit and browser tests are under `tests/unit/` and `tests/e2e/`.
- Feature design and validation guidance are under `specs/010-accessibility-visual-polish/`.

## Phase 1: Setup

**Purpose**: The repository, dependencies, test runners, and feature structure already exist. No setup changes or new packages are required.

No setup tasks.

---

## Phase 2: Foundational

**Purpose**: No shared blocking infrastructure is needed. The existing settings, certified encounter pipeline, playfield renderer, and test harness can support the user stories.

No foundational tasks.

---

## Phase 3: User Story 1 - Resume From a Safe Approach (Priority: P1) — MVP

**Goal**: An eligible Resume Assistance flow returns the player to a safe point before the same encounter, preserves earned progress, and does not break other promised encounters.

**Independent Test**: Pause after an eligible warning and before acting, resume with assistance enabled, then verify the same obstacle is safely re-approached with its full response opportunity and no score or progress loss.

### Tests for User Story 1

- [X] T001 [P] [US1] Add certified-run unit tests for eligible safe setback, ordinary fallback when ineligible, preserved progress, and unscored replay in `tests/unit/certified-run.test.ts`.
- [X] T002 [P] [US1] Add scheduler unit tests for same-encounter renewal, preserved neighbor windows, cadence limits, and rejection when safe renewal cannot be scheduled in `tests/unit/certified-schedule.test.ts`.
- [X] T003 [P] [US1] Verify Resume Assistance is off by default, On-screen obstacle notices are on by default, and both preferences persist when local storage is available in `tests/unit/settings.test.ts`, using the canonical `AccessibilityPreferences.resumeAssistance` and `AccessibilityPreferences.onScreenObstacleNotices` definitions in `data-model.md`.
- [X] T004 [P] [US1] Add deterministic browser regression coverage for every current jump-required encounter/profile pair and at least 10 eligible assisted-resume trials total in `tests/e2e/encounters.spec.ts`; pause after each warning and request Resume while grounded and neutral, before jumping and before the safe response opportunity closes, then verify the safe renewed approach, full response opportunity, no collision, and unchanged progress.

### Implementation for User Story 1

- [X] T005 [US1] Implement eligible checkpoint capture, safe approach positioning, progress preservation, replay reward exclusion, and neighbor-promise fallback in `src/modes/endless/run/certified-run.ts` and `src/modes/endless/rules/certified-schedule.ts`, resolving `AssistedResumeCheckpoint.encounterId`, `AssistedResumeCheckpoint.eligible`, `AssistedResumeCheckpoint.safeApproachPosition`, `AssistedResumeCheckpoint.preservedProgress`, `AssistedResumeCheckpoint.replayedSegment`, and `AssistedResumeCheckpoint.neighborPromises` from `data-model.md`.
- [X] T006 [US1] Ensure the explicit Resume countdown commits assistance only on successful resume and routes the selected `AccessibilityPreferences.resumeAssistance` value through the flow in `src/modes/endless/screens/RunPanel.tsx`, using its canonical definition in `data-model.md`.

**Checkpoint**: An eligible assisted resume reaches the same encounter from a safe point with no immediate collision, no lost progress, and no broken neighboring schedule. Ineligible or unsafe renewal uses ordinary Resume.

---

## Phase 4: User Story 2 - Understand Obstacles Before They Are Close (Priority: P1)

**Goal**: Early notices identify upcoming obstacles and their response. A concise near/action-opening signal follows without duplicate or delayed alerts, and visual notices remain independent from spoken output.

**Independent Test**: Play isolated and combined encounters in both profiles with notices enabled and disabled. Verify the early notice, near/action-opening cue, no-action close cue, word limit, screen-reader output, and cue order.

### Tests for User Story 2

- [X] T007 [P] [US2] Add cue scheduling tests for early-warning order, a no-action near cue at angular passage, publication-time lead, and no duplicate jump-opening alert in `tests/unit/certified-schedule.test.ts`.
- [X] T008 [P] [US2] Add browser and screen-reader-region tests for concise two-stage cues, compound encounter names, visual-toggle independence, and cue order in `tests/e2e/accessibility.spec.ts`.

### Implementation for User Story 2

- [X] T009 [US2] Extend cue publication for no-action near signals while preserving encounter order and actual publication time in `src/modes/endless/rules/certified-schedule.ts` and `src/modes/endless/types/endless.ts`, resolving `EncounterCue.encounterId`, `EncounterCue.approachRevision`, `EncounterCue.stage`, and `EncounterCue.publishedAt` from `data-model.md`.
- [X] T010 [US2] Map the early warning, jump-opening/near cue, and no-action close text to concise obstacle names and responses in `src/modes/endless/run/certified-presentation.ts` and `src/modes/endless/screens/copy.ts`, resolving `EncounterCue.text` and `EncounterCue.response` from `data-model.md`.
- [X] T011 [US2] Present cues in encounter order and ensure the visual toggle hides only on-screen notices while retaining nonvisual output in `src/modes/endless/screens/RunPanel.tsx` and `src/accessibility/Announcements.tsx`, honoring `AccessibilityPreferences.onScreenObstacleNotices` from `data-model.md`.

**Checkpoint**: Every encounter has an early notice followed by one near/action-opening signal. Notices remain brief, understandable, ordered, and available to screen readers when the visual toggle is off.

---

## Phase 5: User Story 3 - Read the Light Theme Clearly (Priority: P2)

**Goal**: Both Light variants make the ball, track, obstacles, text, controls, and focus easy to distinguish while leaving both Dark palettes visually unchanged.

**Independent Test**: Inspect both Light variants and both Dark variants on phone portrait, phone landscape, and desktop layouts. Verify contrast targets, dark playfield outlines, track states, and no clipping or overlap.

### Tests for User Story 3

- [X] T012 [P] [US3] Add playfield presentation checks for Light Standard and Light High Contrast fills/outlines, track states, obstacle visibility, Dark palette preservation, and reference viewport sizes in `tests/e2e/playfield.spec.ts`.
- [X] T013 [P] [US3] Add interface checks for text, controls, focus contrast, and persisted theme selections across Light variants in `tests/e2e/settings.spec.ts`.

### Implementation for User Story 3

- [X] T014 [P] [US3] Redesign Light Standard and Light High Contrast tokens and define Dark outline values equal to their existing surface values in `src/app/globals.css`, resolving `AccessibilityPreferences.theme`, `AccessibilityPreferences.highContrast`, `AppearanceVariant.theme`, `AppearanceVariant.highContrast`, `AppearanceVariant.surfaceColors`, `AppearanceVariant.outlineColor`, and `AppearanceVariant.textAndFocusColors` from `data-model.md`.
- [X] T015 [P] [US3] Add an independent outline color to the playfield palette type and CSS-token reader in `src/playfield/types/playfield.ts` and `src/playfield/rendering/palettes.ts`, honoring `AppearanceVariant.surfaceColors` and `AppearanceVariant.outlineColor` from `data-model.md`.
- [X] T016 [US3] Use the independent outline color for ball and obstacle boundaries/details in `src/playfield/rendering/GameScene.ts` while keeping collision geometry and Dark rendering unchanged, honoring `AppearanceVariant.outlineColor` from `data-model.md`.

**Checkpoint**: The Light palettes meet text and graphical contrast targets, dark outlines distinguish the ball and obstacles, and all four theme/contrast combinations remain usable at the reference sizes.

---

## Phase 6: Polish & Cross-Cutting Validation

**Purpose**: Validate the complete feature against its acceptance criteria without changing unrelated gameplay behavior.

- [ ] T017 Run the automated and manual scenarios in `specs/010-accessibility-visual-polish/quickstart.md`, including typecheck, unit tests, browser tests, build, the SC-006 60-second production-build frame-timing check in both Chromium projects, the resume trial matrix, screen-reader checks, contrast measurements, and responsive layouts. Record the performance host, project, viewport, and measurements in that guide.

> T017 remains open until the manual screen-reader walkthrough and five-player review are completed. Automated results and the production frame-timing measurements are recorded in `quickstart.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No tasks. Existing project setup is sufficient.
- **Foundational (Phase 2)**: No tasks. No new shared infrastructure is required.
- **User Stories (Phase 3+)**: Start after the empty setup/foundation gates.
- **Polish (Phase 6)**: Depends on all three user stories being implemented and independently validated.

### User Story Dependencies

- **User Story 1 (P1)**: MVP. Can start after Phase 2 and is independently testable.
- **User Story 2 (P1)**: Implement after US1 because both stories update the certified scheduler/run path. The cue integration must also handle the renewed approach from US1.
- **User Story 3 (P2)**: Independent of US1 and US2 at the source-file level. It can be implemented in parallel after Phase 2 when separate contributors are available.

### Within Each User Story

- Complete test tasks before implementation tasks and confirm the new tests fail for the expected reason.
- Keep resume eligibility and renewal safety changes together before wiring the screen-level Resume flow.
- Publish and type cue stages before mapping text and connecting visual/nonvisual output.
- Define CSS tokens and playfield palette typing before drawing with the independent outline color.

### Parallel Opportunities

- **US1**: T001, T002, T003, and T004 modify separate test files and can run in parallel.
- **US2**: T007 and T008 modify separate unit and browser test files and can run in parallel.
- **US3 tests**: T012 and T013 modify separate browser test files and can run in parallel.
- **US3 implementation**: T014 and T015 modify separate files and can run in parallel. T016 follows T015.
- US3 can proceed in parallel with US1/US2 after Phase 2 because its implementation files are separate. Avoid parallel edits to the same test files within a user story.

## Parallel Examples

### User Story 1

```text
Task: T001 unit coverage in tests/unit/certified-run.test.ts
Task: T002 scheduler coverage in tests/unit/certified-schedule.test.ts
Task: T003 preference coverage in tests/unit/settings.test.ts
Task: T004 resume browser coverage in tests/e2e/encounters.spec.ts
```

### User Story 2

```text
Task: T007 cue publication coverage in tests/unit/certified-schedule.test.ts
Task: T008 accessibility cue coverage in tests/e2e/accessibility.spec.ts
```

### User Story 3

```text
Task: T012 playfield coverage in tests/e2e/playfield.spec.ts
Task: T013 settings/focus coverage in tests/e2e/settings.spec.ts
Task: T014 Light palette tokens in src/app/globals.css
Task: T015 playfield outline palette type/reader in src/playfield/
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete the existing setup and foundational gates.
2. Write and fail the US1 unit, scheduler, settings, and browser tests.
3. Implement safe assisted resume and progress preservation.
4. Validate US1 independently before moving on.

### Incremental Delivery

1. Deliver US1 as the MVP for safe pause/resume recovery.
2. Add US2 cue stages and concise accessible announcements.
3. Add US3 Light palette and outline updates without altering Dark palettes.
4. Run all validation scenarios in `quickstart.md`.

## Notes

- **[P]** means tasks use separate files and have no dependency on unfinished work.
- **[US1]**, **[US2]**, and **[US3]** map directly to the user stories in `spec.md`.
- The constrained fields in `data-model.md` are cited in the implementing tasks where they are handled.
- No dependencies or project configuration changes are planned.
