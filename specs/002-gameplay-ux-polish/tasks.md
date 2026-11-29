---
description: "Implementation tasks for Full-Screen Endless Run Polish"
---

# Tasks: Full-Screen Endless Run Polish

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [UI contract](contracts/game-ui.md), and [quickstart.md](quickstart.md).

**Format**: `[ID] [P?] [Story?] Description`. Paths in task descriptions are repository-relative. `[P]` identifies tasks that can run concurrently once their stated prerequisites are complete. Write the specified regression cases before implementation; reproduce the gap or retain passing baseline coverage where behavior is intentionally unchanged.

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 Confirm the active feature, existing scripts in `package.json`, and the four browser projects in `playwright.config.ts`; record the [001 baseline](../001-endless-run/validation-results.md) as historical evidence and initialize separate automated, nonvisual, and physical-device sections with Not Run status in `specs/002-gameplay-ux-polish/validation-results.md` (FR-011).

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T002 Add deterministic frame-driver checks in `tests/unit/frame-clock.test.ts` for an initial zero delta, comparable active progress at different frame cadences, no paused/hidden accrual, and rebasing on Resume and Restart.
- [X] T003 Replace the parallel `requestAnimationFrame` in `src/features/endless-run/RunPanel.tsx` with one Phaser-driven update-and-draw path in `src/features/endless-run/GameScene.ts`, using `src/features/endless-run/frame-clock.ts` for gating and rebasing; preserve one run owner and publish UI changes, not frame geometry. Implement the lifecycle and clock constraints for `Run.Existing lifecycle` and `Run.active/scoring clocks` from [data-model.md](data-model.md#entities).

**Checkpoint**: The existing game still starts, pauses, resumes, and ends without hidden-time catch-up or a second animation loop.

## Phase 3: User Story 1 - Play in a Focused Game View (Priority: P1)

**Goal**: Put the circular playfield first in a viewport-filling game view with a compact display.

**Independent Test**: Start and finish a run in desktop and phone layouts. Resize or rotate during play; the same encounter continues and all essential controls and the ring fit without scrolling.

### Tests for User Story 1

- [X] T004 [US1] Cover Ready and Active at all three required viewport sizes (390 x 844, 844 x 390, 1440 x 900) in `tests/e2e/run.spec.ts`. Assert that the full ring, score and essential controls fit without clipping, overlap or page-level scrolling, and that resize preserves the score and encounter (SC-001).

### Implementation for User Story 1

- [X] T005 [P] [US1] Remove the outer card constraints and define the viewport shell, fallback height, safe-area padding and restrained default theme in `src/app/page.tsx`, `src/app/layout.tsx`, and `src/app/globals.css`; use Tailwind utilities and retain shared palette tokens (FR-001, FR-002).
- [X] T006 [P] [US1] Create a bounded, independently sized Phaser parent with resize observation and teardown in `src/features/endless-run/GameHost.tsx`; ensure canvas dimensions follow the parent instead of sizing it and preserve the scene while the viewport changes (FR-001).
- [X] T007 [US1] Integrate the game shell and resize container in `src/features/endless-run/RunPanel.tsx`. Keep Start and the jump hint in Ready; in Active limit the compact HUD to score, essential status and named Pause/Settings actions without expanded panels. Preserve a discoverable, named Jump target and on-demand score control. Keep existing run and Results actions working while US2 completes view routing (FR-001, FR-002, FR-008).

## Phase 4: User Story 2 - Pause and Change Settings Separately (Priority: P1)

**Goal**: Make gameplay, Pause and Settings mutually exclusive. Opening Settings during play pauses first; Back never resumes a run.

**Independent Test**: From Ready, open and exit Settings without starting. From Active, verify both Pause -> Settings and the direct Settings shortcut; Back returns to Pause with the same score and encounter until explicit Resume.

### Tests for User Story 2

- [X] T008 [P] [US2] Test canceling an assisted-resume preview without updating the encounter or excluded score time, committing it once on a successful retry, and preserving an unassisted encounter in `tests/unit/pause.test.ts` (FR-003, FR-009).
- [X] T009 [P] [US2] Cover mutually exclusive views, focus on the Pause heading rather than the hidden Jump target when the player opens Pause from Active, Settings heading focus on entry from Ready, Pause and Active, focus restoration on Back, named keyboard/touch controls, frozen score and encounter through Settings until explicit Resume, and countdown cancellation on backgrounding in `tests/e2e/pause.spec.ts` (FR-009, SC-002, SC-005).

### Implementation for User Story 2

- [X] T010 [P] [US2] Stage Resume Assistance retiming in `src/features/endless-run/run.ts`: re-announce the pending obstacle during preparation, apply eligible changes only after successful resume, and discard them on cancellation. Implement `Resume countdown.optional provisional assistance` from [data-model.md](data-model.md#entities) (FR-003, FR-009).
- [X] T011 [P] [US2] Build separate named Pause and Settings views in `src/features/endless-run/PauseView.tsx` and `src/features/endless-run/AccessibilitySettings.tsx`, with clear Resume/Back actions, paused score, English labels from `src/features/endless-run/copy.ts`, and bounded panel scrolling when needed (FR-003, FR-004).
- [X] T012 [US2] Wire exclusive Ready/Active, Pause, Settings and Results rendering in `src/features/endless-run/RunPanel.tsx`; keep the run and live regions mounted, expose only the current view, focus the Pause heading when the player opens Pause from Active, pause before active Settings, focus the Settings and Results headings on entry, restore the proper Settings trigger on Back, and disable Resume/Settings during the countdown. Implement `View state.Primary view`, `View state.Settings return target`, `Resume countdown.Pending resume` and `Resume countdown.remaining time` from [data-model.md](data-model.md#entities); cancel all countdown work on hide/teardown (FR-003, FR-004, FR-009).
- [X] T013 [US2] Restore Jump focus before active time advances on Start/Resume/Restart in `src/features/endless-run/RunPanel.tsx` and isolate Space/pointer press, release and cancellation in `src/features/endless-run/JumpControl.tsx` so navigation never jumps (FR-008, SC-005).

## Phase 5: User Story 3 - Read and Clear Circular Obstacles (Priority: P1)

**Goal**: Render full modeled jump displacement and two readable track-aligned barriers without changing normal jump timing or difficulty.

**Independent Test**: Observe both shapes at eight angles; a correctly timed tap clears the low barrier, a maximum hold clears the tall barrier, and an insufficient jump visibly collides. Holding past the cap changes nothing.

### Tests for User Story 3

- [X] T014 [P] [US3] Exercise real encounter outcomes with deterministic time in `tests/unit/run.test.ts`: intended low tap and tall hold clear, insufficient or late input fails, and holding beyond the cap does not change the result (SC-004).
- [X] T015 [P] [US3] Cover derived geometry at eight evenly spaced angles for both patterns, modeled short/maximum pixel displacement, and resized bounds in `tests/unit/playfield-geometry.test.ts`. At aligned contact, analytically assert zero signed edge separation within floating-point tolerance at the unchanged threshold and negative separation at `threshold - 0.001R`, where `R` is the track radius. Include the layout with the smallest track radius among the three required viewports (SC-003, SC-004).
- [X] T016 [P] [US3] Define controlled browser rendering cases in `tests/e2e/playfield.spec.ts` and `tests/fixtures/playfield.ts` using the real scene: assert drawn geometry and successful/failed jump poses at representative phone/desktop sizes and high contrast. In the required viewport that yields the smallest track radius, render both patterns at aligned contact at the exact threshold and again with the ball displaced 2 CSS pixels less inward than the threshold pose (convert from displayed pixels to track-radius units for the fixture). Verify that the first pose is tangent without visible overlap and the second visibly overlaps. Assert against the rendering, not merely reported model values; the offset is fixture-only (SC-003, SC-004).

### Implementation for User Story 3

- [X] T017 [US3] Project the uncompressed inward jump and derive shared radial/tangent barrier footprints in `src/features/endless-run/playfield-geometry.ts`. Size the ball and barrier together so edges are tangent at the existing threshold and overlap just below it, including on the smallest required playfield, without retuning physics. Implement `Playfield geometry.Available bounds`, `Playfield geometry.center`, `Playfield geometry.track radius`, `Playfield geometry.player position`, `Playfield geometry.effective ball radius`, and `Playfield geometry.optional barrier footprint` from [data-model.md](data-model.md#entities), following its [geometry rules](data-model.md#geometry-validation) (FR-005 to FR-007; 001 T037-T038).
- [X] T018 [US3] Draw the two track-aligned silhouettes distinguishable without color and the corrected player position in `src/features/endless-run/GameScene.ts`; keep the collision pose visible in the Results transition and consistent with the model's actual contact. Wire any controlled scene access only behind a development guard in `src/features/endless-run/RunPanel.tsx` and verify no fixture is exposed by production (FR-005 to FR-007; 001 T037-T038).

## Phase 6: User Story 4 - Keep the Game Accessible and Reliable (Priority: P2)

**Goal**: Preserve nonvisual cues, accessibility preferences, score and records across the redesign.

**Independent Test**: Use supported inputs to play and navigate through settings, then finish, save and review a result. Verify focus, score access, palette, motion options, persistence and honest evidence reporting independently of cosmetic preferences.

### Tests for User Story 4

- [X] T019 [P] [US4] Verify named controls, view/state announcements, on-demand score, no score-increment chatter, obstacle alert scoping and Jump focus in `tests/e2e/accessibility.spec.ts` (FR-009, SC-006).
- [X] T020 [P] [US4] Adapt `tests/e2e/settings.spec.ts` to the separate Settings view and verify reload persistence, the resolved scene palette, baseline contrast thresholds, and unchanged gameplay timing with reduced motion (FR-009, SC-006).
- [X] T021 [P] [US4] Verify Results heading focus after Game Over, final score, qualifying score entry, local record persistence and announcements, storage-failure notice, and the tier-five cap through `tests/e2e/leaderboard.spec.ts` and `tests/e2e/tier-five.spec.ts`. For keyboard and touch, verify that Restart starts a new attempt at zero without reloading or clearing settings or saved records (FR-003, FR-009, FR-010, SC-005, SC-006).

### Implementation for User Story 4

- [X] T022 [US4] Keep run, obstacle, score and record live regions stable through transitions in `src/features/endless-run/Announcements.tsx` and `src/features/endless-run/RunPanel.tsx`; preserve shared high-contrast tokens, suppress decorative motion only, and reuse storage keys and validation from `src/features/endless-run/storage.ts` as specified for `Local settings and records.Existing versions`, `Local settings and records.settings`, and `Local settings and records.Top 10` in [data-model.md](data-model.md#entities) (FR-009).
- [X] T023 [US4] Integrate named Results with the focus target from T012 and readable persistence feedback in `src/features/endless-run/RunPanel.tsx`, `src/features/endless-run/ScoreEntry.tsx`, and `src/features/endless-run/LeaderboardTable.tsx`. Keep the short-viewport and software-keyboard form reachable, preserve baseline qualification and one-time save, and discard unfinished entry on Restart while starting a new attempt at zero without reloading or clearing preferences or saved records (FR-003, FR-009, FR-010).

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T024 Run the gameplay-only normal-pace and tier-five NVDA/Firefox walk-through in `specs/002-gameplay-ux-polish/quickstart.md`, once controls and geometry are stable but before final verification; record versions, barrier clearance, Resume Assistance cases, and missed/late cues in `specs/002-gameplay-ux-polish/validation-results.md` (SC-007; 001 T036).
- [X] T025 Run the quickstart typecheck, unit suite, four-project browser suite, and static export smoke check; confirm normal play from `out` and exclusion of every development fixture. Record results with skips and reasons in `specs/002-gameplay-ux-polish/validation-results.md` (FR-011, SC-006).
- [ ] T026 Perform full nonvisual acceptance with NVDA/Firefox, including separate views, Resume Assistance persistence after reload, entry of a qualifying score, spoken record announcement and rank/name/score review; record versions and outcomes in `specs/002-gameplay-ux-polish/validation-results.md` (SC-007; 001 T034).
- [ ] T027 Verify real touch and foreground/background behavior on Android Chrome and iOS Safari and profile the 60 FPS target on physical desktop and phone. Record model, OS, browser, viewport, display refresh rate and measured results in `specs/002-gameplay-ux-polish/validation-results.md` (SC-007; 001 T035 and baseline quickstart).
- [X] T028 Cross-reference the evidence in `specs/002-gameplay-ux-polish/validation-results.md` and `specs/001-endless-run/validation-results.md`; update T034-T038 in `specs/001-endless-run/tasks.md` only where equivalent evidence exists. Keep unperformed manual checks open as Not Run; neither a prior pass nor emulation closes a physical or screen-reader gate (FR-011).

## Dependencies & Execution Order

```text
Setup -> Foundation -> US1 (viewport) -> US2 (view navigation) -> US4 (final accessibility and results)
                    -> US3 (geometry) ------------------------> US4 (regression verification)
US1 + US2 + US3 + US4 -> Gameplay-only NVDA and any cue fixes -> Final checks -> Evidence reconciliation
```

- After T003, US1 and US3 can start independently. Serialize shared scene integration: finish T006-T007 and T012 before T018; US3 tests and geometry derivation do not need to wait for the other story implementations.
- Within US1, T005 and T006 can run together after T004. T007 consumes both.
- Within US2, T008 and T009 can run together; after those tests are written, T010 and T011 can run together. T012 consumes both and follows T007; T013 follows T012.
- Within US3, T014-T016 can run together. T017 requires the test cases; T018 consumes T017 and is verified through the real scene. If 001 T037-T038 were already implemented, verify and reuse that work.
- Within US4, T019-T021 can run together; T022-T023 are sequential because they share `src/features/endless-run/RunPanel.tsx`. Rerun the affected tests after all presentation changes.
- Write the validation report sequentially. If NVDA or a physical device is unavailable, record Not Run, keep the affected tasks open, and continue the independent automated or available manual checks. T028 reconciles each gate against actual evidence.

## Implementation Strategy

1. **First playable increment**: Complete the frame foundation and US1 for a focused full-viewport run.
2. **Redesign MVP**: Include all three P1 stories: viewport, separate Pause/Settings, and readable, correctly projected obstacles and jumps. The viewport alone does not address the feedback about playability.
3. **Release readiness**: Complete US4, rerun automated acceptance, and close manual gates only when the redesigned build has been verified on the required setups.
