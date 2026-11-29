# Tasks: Endless Run Gameplay

**Input**: Design documents from `specs/001-endless-run/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [UI contract](contracts/game-ui.md), [quickstart.md](quickstart.md), and the [constitution](../../.specify/memory/constitution.md).

**Format**: `[ID] [P?] [Story?] Description`. Paths are repository-relative. `[P]` marks work that can run in parallel after the prerequisites listed below; story IDs match the specification, not phase numbers.

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Initialize a single TypeScript Next.js App Router project in package.json, package-lock.json and tsconfig.json; pin compatible dependencies including React, Phaser, Tailwind CSS v4, @tailwindcss/postcss, PostCSS, Vitest and Playwright without overwriting Spec Kit artifacts.
- [x] T002 [P] Configure static export in next.config.ts, configure the Tailwind CSS v4 PostCSS plugin in postcss.config.mjs, import Tailwind in src/app/globals.css, and ignore generated build and test outputs in .gitignore.
- [x] T003 [P] Configure Vitest in vitest.config.ts and Playwright in playwright.config.ts for Chromium, Firefox and mobile viewport coverage including WebKit; have Playwright start the development server.
- [x] T004 Wire `test:unit` and `test:e2e` to the respective configurations in package.json and document supported Node/npm versions and local commands in README.md.

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T005 Create the English App Router shell and a client-only game host in src/app/layout.tsx, src/app/page.tsx and src/features/endless-run/GameHost.tsx; mount Phaser only after client mount and destroy the instance and listeners on teardown.
- [x] T006 Define gameplay snapshots, semantic events, and English copy separated from game rules in src/features/endless-run/game-events.ts and src/features/endless-run/copy.ts; keep frame-by-frame geometry out of React snapshots.

## Phase 3: User Story 1 - Play an Endless Run (Priority: P1)

**Goal**: Start a circular run, clear barriers with variable jumps, and reach a final score on collision. Enforce the difficulty cap.

**Independent Test**: Start, clear a low barrier and a tall barrier, observe the score increase, then collide and verify the final score. Prove tier five remains capped and keyboard and touch share the same jump limits.

### Tests for User Story 1

- [x] T007 [P] [US1] Cover deterministic active time, wrapped movement, tap/hold cap, entire collision windows and final-score freeze in tests/unit/run.test.ts; cover crossing a tier threshold during a scheduled encounter without changing it, applying the new tier when scheduling the next encounter, the second pattern, and tier-five saturation in tests/unit/encounters.test.ts (FR-002 through FR-006, SC-003, SC-010).
- [x] T008 [P] [US1] Cover the Ready, Active, Jump and Game Over UI contract with keyboard and touch input at desktop and phone viewports in tests/e2e/run.spec.ts, including readable final score and resizing without a reset (FR-007 through FR-009, SC-001, SC-006).

### Implementation for User Story 1

- [x] T009 [P] [US1] Implement the fixed tier and pattern configuration and pure encounter scheduling in src/features/endless-run/encounters.ts. From [data-model.md](data-model.md#runtime-entities), implement `Difficulty Tier.scoreThreshold`, `Difficulty Tier.turnsPerSecond`, `Difficulty Tier.minEncounterSpacingMs`, `Difficulty Tier.allowedPatterns`, `Obstacle Pattern.id`, `Obstacle Pattern.clearanceInTrackRadii`, `Obstacle Pattern.requiredResponse`, `Obstacle Pattern.warningTextKey`, `Obstacle Encounter.patternId`, `Obstacle Encounter.centerAtActiveMs`, and `Obstacle Encounter.trackAngle`; use research values for scheduling, spacing and the cap.
- [x] T010 [P] [US1] Implement normalized Space press/release and touch pointer handling for the focused Jump control, including cancellation and repeat handling, in src/features/endless-run/JumpControl.tsx.
- [x] T011 [US1] Implement Start, active elapsed-time stepping, grounded jumps, collision across frame intervals, obstacle retirement and score freeze in src/features/endless-run/run.ts. From [data-model.md](data-model.md#runtime-entities), implement `Run.state`, `Run.activeElapsedMs`, `Run.score`, `Run.tier`, `Run.finalScore`, `Player Character.angle`, `Player Character.radialOffset`, `Player Character.jumpPhase`, `Player Character.jumpStartedAt`, and `Player Character.inputHeld`.
- [x] T012 [US1] Render the track, ball and visually distinct barriers in src/features/endless-run/GameScene.ts; drive the model from Phaser elapsed time with no second loop, preserve geometry on resize, and use shape as well as color.
- [x] T013 [US1] Wire the host, Start, Jump, state labels and current/final score in src/features/endless-run/RunPanel.tsx and src/app/page.tsx; focus Jump on Start and style DOM layout and controls with Tailwind utilities, keeping shared theme tokens and required global rules in src/app/globals.css.

## Phase 4: User Story 2 - Pause and Resume a Run (Priority: P2)

**Goal**: Freeze and resume the same attempt, require explicit Resume after backgrounding, and restart without reloading.

**Independent Test**: Pause with an obstacle approaching, wait and confirm time, obstacle position and score are unchanged. Repeat by switching tabs, return without auto-resume, resume explicitly, then restart after game over with a fresh score.

### Tests for User Story 2

- [x] T014 [P] [US2] Cover stopped simulation, canceled held input, frame baseline reset and fresh run state in tests/unit/pause.test.ts (SC-002, SC-009).
- [x] T015 [P] [US2] Cover Pause, Resume, visibility changes, returned focus, and Restart without reload under the UI contract in tests/e2e/pause.spec.ts (FR-001, FR-015).

### Implementation for User Story 2

- [x] T016 [US2] Implement manual and visibility-driven pause, explicit resume and restart in src/features/endless-run/run.ts. From [data-model.md](data-model.md#state-transitions), implement the pause and restart transitions of `Run.state`, set `Run.pauseReason`, freeze `Run.activeElapsedMs`, and clear `Player Character.inputHeld` on pause; rebase timing without counting hidden time.
- [x] T017 [US2] Bind Pause, Resume, Restart, focus restoration, and hidden-document behavior in src/features/endless-run/RunPanel.tsx and src/features/endless-run/GameHost.tsx; remove visibility listeners on teardown and never resume an active clock on document return alone.

## Phase 5: User Story 4 - Play with a Screen Reader (Priority: P2)

**Goal**: Make gameplay usable without visual cues, including timely obstacle warnings, score access, and run and record announcements. US3 supplies actual leaderboard records to the accessible UI.

**Independent Test**: With NVDA and Firefox, use only keyboard and nonvisual cues to start, clear both patterns, read the current score, pause and resume after a warning, and reach Game Over. Verify the table and new-record announcement with representative data in the UI contract test; verify real entries again after US3.

### Tests for User Story 4

- [x] T018 [P] [US4] Test warning and marker deadlines, cue cancellation, and Resume Assistance in tests/unit/cues.test.ts. For each recommended jump, test both inclusive endpoints and the instants just outside them; for a low barrier, verify that a pause inside only the hold window does not qualify. Also cover default Resume, a jump already started, and repeated eligible pauses. Only an eligible assisted Resume reopens the window, preserves player position and tier, and excludes exactly the added delay from scoring; verify scoring continues after that delay (FR-001, FR-005, FR-016, SC-002, SC-011).
- [x] T019 [P] [US4] Test accessible names, focus, state and obstacle messages, on-demand score, and absence of per-increment announcements in tests/e2e/accessibility.spec.ts; exercise rendered leaderboard semantics and new-record text with representative data in a test-only browser fixture (SC-011, UI contract).

### Implementation for User Story 4

- [x] T020 [P] [US4] Implement the semantic rank/name/score table and screen-reader status and obstacle live regions in src/features/endless-run/LeaderboardTable.tsx and src/features/endless-run/Announcements.tsx; accept records and event text as inputs, with no storage or ranking logic here.
- [x] T021 [P] [US4] Implement cue scheduling, the ready countdown, assisted encounter re-timing and scoring exclusion in src/features/endless-run/cues.ts and src/features/endless-run/run.ts. Implement `Obstacle Encounter.warningIssued`, `Obstacle Encounter.timingMarkerIssued`, `Run.scoringElapsedMs`, and `Run.unscoredApproachMs` as defined in [data-model.md](data-model.md#runtime-entities); apply the assisted `Run.state` resume transition from [data-model.md](data-model.md#state-transitions). Cancel stale cues and apply the eligibility rules from research.
- [x] T022 [US4] Wire the speech regions, gesture-activated Web Audio marker, on-demand score without losing Jump focus, and an off-by-default accessible Resume Assistance toggle available for early playtesting in src/features/endless-run/audio-cues.ts, src/features/endless-run/RunPanel.tsx and src/features/endless-run/copy.ts. Pass the toggle value only on explicit Resume; T031 persists it later.
- [x] T023 [US4] Create a deterministic tier-five fixture using the real game UI in tests/fixtures/tier-five.ts and a loopback-only development launcher in scripts/at-tier5.mjs, exposed as `test:at:tier5` in package.json. Start at tier five with both patterns in a fixed order; verify that the static export exposes no test entry point or state injection.

## Phase 6: User Story 3 - Review the Local Top Ten (Priority: P3)

**Goal**: Save, rank and review qualifying named results in the same browser without a backend, and keep gameplay available if storage fails.

**Independent Test**: Save named results to fill the table. Reject a blank name and a score tied with tenth, displace tenth with a better result, and reload on the same origin. Block storage reads and writes and verify play remains available with a persistence notice.

### Tests for User Story 3

- [x] T024 [P] [US3] Test ranking, tie cutoff, stable insertion, revalidation, invalid names and payload recovery in tests/unit/leaderboard.test.ts and tests/unit/storage.test.ts (FR-011, FR-013).
- [x] T025 [P] [US3] Test qualification and name collection, single submission, discard on Restart, reload persistence, rank/name/score reading order, record announcement and storage failure in tests/e2e/leaderboard.spec.ts. Separately allow reads but block writes before Start; assert that play begins, the persistence notice appears before any score submission, and existing records remain readable (SC-004, US3 scenario 4, UI contract).

### Implementation for User Story 3

- [x] T026 [P] [US3] Implement pure eligibility, normalization, insertion and validated record decoding in src/features/endless-run/leaderboard.ts. From [data-model.md](data-model.md#persistent-entities), implement `Local Score Record.name`, `Local Score Record.score`, `Local Leaderboard.version`, and `Local Leaderboard.records`; apply the linked ranking rules.
- [x] T027 [P] [US3] Implement guarded browser-only reads and writes with per-key decoding and in-page fallback in src/features/endless-run/storage.ts. Provide a guarded write-and-cleanup check on a temporary key, keep saved records and settings intact, and surface startup availability separately from later save results. Keep storage outside the frame loop.
- [x] T028 [US3] Evaluate eligibility after collision, revalidate on explicit submission, and guard against duplicate submission or stale results on Restart in src/features/endless-run/score-submission.ts and src/features/endless-run/run.ts. Implement `Run.scoreSubmission` as specified in [data-model.md](data-model.md#runtime-entities).
- [x] T029 [US3] Wire the labeled name form, leaderboard table, save announcement and non-blocking persistence notice into src/features/endless-run/ScoreEntry.tsx and src/features/endless-run/RunPanel.tsx. Run the storage availability check at Start without preventing play, render names as text, and distinguish in-page success from durable persistence.

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T030 Cover settings validation, system preference fallback, default-off Resume Assistance, reload persistence, and unchanged gameplay timing with reduced motion in tests/unit/settings.test.ts and tests/e2e/settings.spec.ts; verify default/high-contrast CSS token resolution, palette updates in the Phaser scene, and WCAG contrast ratios of at least 4.5:1 for normal text and 3:1 for large text, essential graphics, and interface components (FR-012, SC-005, SC-007, SC-008).
- [x] T031 Implement browser-local settings persistence and semantic toggles in src/features/endless-run/settings.ts, src/features/endless-run/AccessibilitySettings.tsx and src/features/endless-run/RunPanel.tsx. From [data-model.md](data-model.md#persistent-entities), implement `Local Settings.version`, `Local Settings.highContrast`, `Local Settings.reducedMotion`, and `Local Settings.resumeAssistance`; use a separate storage key and apply only Resume Assistance to the explicit Resume action.
- [x] T032 Define default and high-contrast palette CSS custom properties in src/app/globals.css; select the palette on the Phaser host and bridge its resolved values from src/features/endless-run/GameHost.tsx to src/features/endless-run/GameScene.ts after mount and on palette changes, without duplicate scene color constants. Use Tailwind utilities for all DOM/component styling; do not add CSS Modules, SCSS, or another styling system. Keep global CSS limited to tokens and required rules, and suppress the ball trail, fading track trace, shake and nonessential transitions in reduced motion.
- [x] T033 Run the automated unit, browser and static export checks in specs/001-endless-run/quickstart.md, including responsive viewports, visibility behavior, and exclusion of the development fixture from the export.
- [ ] T034 Run the full no-visual acceptance check, including Resume Assistance persistence after reload, actual score entry, record announcement and leaderboard reading on NVDA/Firefox. Record pass/fail for SC-011 and reconcile all other acceptance and constitution checks in specs/001-endless-run/validation-results.md before marking the feature complete.
- [ ] T035 Profile 60 FPS on available physical desktop and phone devices; record each device's model, operating system, browser, viewport dimensions, and display refresh rate in specs/001-endless-run/validation-results.md (SC-012).
- [ ] T036 Run the gameplay-only NVDA/Firefox check at normal pace and at tier five, tune and retest as needed, and record versions and results in specs/001-endless-run/validation-results.md before visual polish.

## Dependencies & Execution Order

```text
Setup -> Foundation -> US1 (P1) -> US2 (P2) -> US4 (P2) -> US3 (P3) -> Polish
```

- US2 adds pause and restart to US1's run model.
- US4 requires the game and pause lifecycle; its mechanical and no-visual checks do not require durable records. US3 integrates the reusable accessible table and record announcement, then the final check covers them together.
- Within a phase, use the test scenarios before implementation to define the expected behavior, then run them after wiring. Do not start tasks sharing an output file in parallel.

## Parallel Examples

- Setup: after T001, T002 and T003 can run in parallel; T004 follows both. Complete the setup phase before T005-T006 in the foundational phase.
- US1: T007 with T008; T009 with T010; T011 consumes T009, and T013 integrates T010-T012.
- US2: T014 with T015; T017 uses the lifecycle from T016.
- US4: T018 with T019; T020 can run alongside T021 once test scenarios are in place; T022 joins cue events and UI components.
- US3: T024 with T025; T026 with T027 because the adapter accepts a decoder instead of owning ranking rules; T028-T029 join the results.

## Implementation Strategy

1. Complete setup, foundation and US1 for the first independently playable milestone. Validate keyboard and touch, score, collision, and difficulty cap before widening scope.
2. Add US2, then validate US4's no-visual play early while timing can still be adjusted. Add US3 and validate persistence and real leaderboard announcements.
3. Finish the accessibility settings and bounded visual polish. Ship the specified MVP only after all four stories and the manual accessibility and touch gates pass. Do not add a backend, campaign, or language selector.

## Phase 8: Convergence

- [X] T037 Render the player jump displacement in the same track-radius units as the gameplay model and obstacle clearances; add regression coverage proving the visible short and maximum jumps correspond to their modeled clearance (FR-003, SC-006).
- [X] T038 Orient and size the low and tall barrier visuals consistently with the circular route at every track angle, preserving their distinct patterns and gameplay readability; add coverage for representative positions around the track (FR-014).