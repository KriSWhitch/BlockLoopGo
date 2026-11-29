---
description: "Implementation tasks for Refine Circular Gameplay"
---

# Tasks: Refine Circular Gameplay

**Input**: Design documents in `specs/003-refine-circular-gameplay/`

**Prerequisites**: [Plan](./plan.md), [specification](./spec.md), [research](./research.md), [data model](./data-model.md), [UI contract](./contracts/game-ui.md), [quickstart](./quickstart.md)

**Tests**: The specification requires independent scenario, deterministic gameplay, accessibility and responsive acceptance checks; use the existing Vitest and Playwright projects.

**Organization**: Implement and verify one user story at a time after the shared foundation. [P] marks independent work on distinct files within the indicated batch.

## Format: `[ID] [P?] [Story] Description`

## Path Conventions

Task paths are relative to the repository root. Field citations point to canonical definitions in the [data model](./data-model.md). Follow the repository's Next.js guidance in `AGENTS.md`; keep runtime state client-only, UI copy English-first, and DOM styling in Tailwind.

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 Confirm the toolchain and installed browser projects in `package.json` and `playwright.config.ts`. Run `npm run typecheck` and `npm run test:unit` before changes; create `specs/003-refine-circular-gameplay/validation-results.md` and record the actual baseline separately from the feature checks. Do not repair unrelated baseline failures in this feature.

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T002 Add deterministic motion-boundary and update-partition regressions in `tests/unit/motion-spans.test.ts` for short/held jumps, immediate input release, apex and landing, paused time, assisted exclusion, and tier boundary splits; use the existing run timing, not wall-clock delays.
- [X] T003 Extract authoritative piecewise travel in `src/features/endless-run/motion-spans.ts` and wire it into `src/features/endless-run/run.ts` without changing the existing jump bounds, scoring or cue schedule at this stage. Expose ordered spans to support pre-commit contact and coverage consumers. Canonical fields in [data-model.md](./data-model.md): `Motion span.active start/end time`, `Motion span.forward unwrapped angle`, `Motion span.radial motion phase and endpoints`, `Motion span.tier`, and `Motion span.whether travel is scoring-eligible`. Run the new motion cases and the existing run/pause/cue regressions before starting story implementation.

## Phase 3: User Story 1 - Read the Game and Settings in Either Theme (Priority: P1)

**Goal**: Preserve an identifiable Settings panel and readable gameplay in all four independent theme/contrast combinations.

**Independent Test**: Open Settings from Ready and Active, toggle both preferences independently, verify focus and panel boundaries on three viewports, then reload and check persistence without resetting the paused run.

### Tests for User Story 1

 Extend `tests/unit/settings.test.ts` and `tests/unit/storage.test.ts` for legacy records, invalid and missing theme, independent values, round-trip persistence and unavailable storage.
- [X] T004 [P] [US1] Extend `tests/unit/settings.test.ts` and `tests/unit/storage.test.ts` for legacy records, invalid and missing theme, independent values, round-trip persistence and unavailable storage.
- [X] T005 [P] [US1] Add browser contract tests in `tests/e2e/appearance.spec.ts` for the four combinations, three required viewport sizes, Settings boundary without shadows, measured DOM and existing Canvas contrast roles, persistence and pause/focus behavior. Use FR-003 for the thresholds and extend the playfield assertions in T028 after all visual roles exist.

### Implementation for User Story 1

- [X] T006 [P] [US1] Extend `src/features/endless-run/settings.ts` and the existing adapter in `src/features/endless-run/storage.ts` as needed, preserving other valid preferences and the current storage failure behavior. Canonical fields in [data-model.md](./data-model.md): `Appearance preferences.theme`, `Appearance preferences.highContrast`, `Appearance preferences.reducedMotion`, and `Appearance preferences.resumeAssistance`.
- [X] T007 [P] [US1] Define the four opaque palette token sets, panel outline and focus treatments in `src/app/globals.css`. Include distinct tokens for the neutral ring, painted arc, ball and obstacle, checked against adjacent surfaces rather than only the page background.
- [X] T008 [US1] Add the named Dark/Light choice in `src/features/endless-run/AccessibilitySettings.tsx`, centralize copy in `src/features/endless-run/copy.ts`, and apply the resolved palette across Ready, Active, Pause, Settings and Results through `src/features/endless-run/RunPanel.tsx` and `src/features/endless-run/GameScene.ts`. Preserve the mounted run, local records and existing reduced-motion precedence.

## Phase 4: User Story 2 - Trust Obstacle Contact and Follow the Ball (Priority: P1)

**Goal**: Make visible contact authoritative, keep cues aligned and follow the ball's actual path with a decorative trail.

**Independent Test**: Compare both obstacles at normal and tier-5 speeds using misses, tangencies, visible overlaps and contact between updates. Observe a full jump in both motion modes without needing bonus scoring.

### Tests for User Story 2

- [X] T009 [P] [US2] Extend `tests/unit/playfield-geometry.test.ts` and add `tests/unit/continuous-contact.test.ts` for both shapes, scale-invariant projection, edge/vertex tangency, near misses, boundary probes at `ε/2`, `ε`, and `2ε`, direct hits, and clear endpoints with interior overlap. Cover cardinal positions and the angle seam at ordinary and tier-5 speeds; replay the same trajectories under different update partitions per the [contact acceptance probes](./research.md#continuous-circle-to-obstacle-contact).
- [X] T010 [P] [US2] Extend `tests/unit/encounters.test.ts`, `tests/unit/run.test.ts` and `tests/unit/cues.test.ts` for schedule/visible angle alignment, checkpoint promotion, geometric retirement, assisted reprojection, update partition invariance and both recommended clearances. Stage candidate safe tier-5 travel using the real run; this is a prerequisite check, not proof of two awarded cycles.
- [X] T011 [P] [US2] Extend `tests/e2e/playfield.spec.ts` with visual contract cases for matching contact outcomes at the smallest playfield and for a trail through takeoff, apex and landing on phone and desktop. Check pause, restart and reduced motion without changing the jump outcome.

### Implementation for User Story 2

- [X] T012 [P] [US2] Define the shared normalized ball geometry and distinct, convex solid silhouettes in `src/features/endless-run/playfield-geometry.ts`, with viewport projection separate from model dimensions. Create `src/features/endless-run/continuous-contact.ts` for conservative chronological search using the [normalized penetration threshold, stopping rule and separate time precision](./research.md#continuous-circle-to-obstacle-contact). Unresolved overlap is nonfatal and must not prevent checking later intervals. Canonical field in [data-model.md](./data-model.md): `Obstacle encounter.convex solid outline`.
- [X] T013 [P] [US2] Derive the encounter angle from the authoritative current angle, time and speed in `src/features/endless-run/encounters.ts`, and use the same projection when eligible assistance retimes it in `src/features/endless-run/cues.ts`; keep scheduled spacing, pattern sequence and cues. Canonical fields in [data-model.md](./data-model.md): `Obstacle encounter.pattern`, `Obstacle encounter.scheduled center`, `Obstacle encounter.warning and timing state`, and `Obstacle encounter.derived track angle`.
- [X] T014 [US2] Integrate T012 and T013 with the pre-commit motion path in `src/features/endless-run/run.ts` and `src/features/endless-run/game-events.ts`. End at the first confirmed penetration beyond tolerance before committing later travel; keep the existing tier checkpoint independent from geometric retirement. Draw each contact-capable obstacle from warning through passage using its shared silhouette in `src/features/endless-run/GameScene.ts`. Verify recommended jumps before building paint on this path.
- [X] T015 [US2] Add bounded history and active-time fade in `src/features/endless-run/trail.ts` and connect it to committed poses and reprojection in `src/features/endless-run/GameScene.ts`. Canonical fields in [data-model.md](./data-model.md): `Trail.normalized player poses`, `Trail.active timestamps`, and `Trail.associated with one run`. Freeze on pause, clear on restart, and suppress and clear for Reduced Motion.
- [X] T016 [US2] Update `tests/fixtures/tier-five.ts`, `tests/fixtures/playfield.ts` and `tests/e2e/tier-five.spec.ts` to use real aligned encounters for safe gameplay, with isolated synthetic poses only for boundary rendering. Confirm real safe ground intervals for the tier-five schedule in [research.md](./research.md#grounded-only-completion-feasibility), then run the US2 tests. If the proposed safe timing fails, reconcile shared shape/contact geometry with the recommended jump before starting T025; do not mock away collisions or change the tier cadence.

## Phase 5: User Story 3 - Play With Fewer On-Screen Controls (Priority: P2)

**Goal**: Keep full jump access with no visible standalone Jump button, use conventional icons, and show plainly informational score.

**Independent Test**: Start, tap/hold, Pause, enter Settings, return and Resume using supported mouse, touch and keyboard paths. On the Active view, read the plain total and request it independently with assistive technology.

### Tests for User Story 3

- [X] T017 [P] [US3] Extend `tests/e2e/run.spec.ts` for direct playfield mouse/touch tap and hold, Space, one input owner, cancellation/lost capture, and no delayed jump after leaving and returning to Active. Distinguish the full-playfield semantic target from an unwanted visible standalone button.
- [X] T018 [P] [US3] Extend `tests/e2e/pause.spec.ts` and `tests/e2e/accessibility.spec.ts` for icon names and hit targets, heading/focus return, Space on focused controls, no jump from navigation, visible noninteractive score, and the on-demand readout of the current total without increment announcements.

### Implementation for User Story 3

- [X] T019 [P] [US3] Replace the standalone control with a named playfield target in `src/features/endless-run/JumpControl.tsx`. Keep bounded press/release ownership across pointer capture and Space; handle cancellation, lost capture, blur, background and exit from Active. Add a native assistive activation fallback without duplicating pointer or Space jumps.
- [X] T020 [P] [US3] Create reusable Pause, Play and gear button artwork and accessible button sizing/focus in `src/features/endless-run/GameIconButton.tsx`; only the button, not its artwork, exposes a name.
- [X] T021 [US3] Wire the full playfield target, Start/Resume/Restart focus, named icon actions, and heading/gear focus restoration in `src/features/endless-run/RunPanel.tsx`. Replace the visible Score button with a labelled statistic and an independent `Read current score` action revealed on keyboard focus. Use live run data at activation and the explicit announcement channel in `src/features/endless-run/Announcements.tsx`; update instructions in `src/features/endless-run/copy.ts`.

## Phase 6: User Story 4 - Earn Repeatable Bonuses for Painting the Ring (Priority: P2)

**Goal**: Fill the neutral ring only through safe, grounded eligible travel; count each completed cycle exactly once without affecting difficulty.

**Independent Test**: Make a safe jump, observe its gap surviving a lap boundary, then close it by rolling through it. Compare each tier's reward and finish two cycles after reaching tier 5 from tier 1 normally. Verify that only earned bonuses enter Results and the qualifying local record.

### Tests for User Story 4

- [X] T022 [P] [US4] Add `tests/unit/paint-cycle.test.ts` and `tests/unit/run-paint.test.ts` for seam and jump gaps, later revisits, duplicates, reset and leftover travel, all tier rewards, assist exclusion and pause/restart. Test completion strictly before, simultaneous with, after, and unresolved within the final collision-time bracket, including equality at either endpoint and different update partitions. Verify that only completion strictly before the bracket awards a bonus, resets the cycle, and emits completion; previously earned bonuses remain. Add a deterministic run starting at tier 1 that reaches tier 5 by normal survival scoring, then completes two paint cycles without collision, forced tier, or injected coverage. Verify no difficulty increase beyond tier 5; a fixture starting at tier 5 does not satisfy this gate.
- [X] T023 [P] [US4] Add `tests/e2e/track-paint.spec.ts` for the UI contract: neutral ring and distinct painted arcs, readable coverage without per-update announcements, repeated same-tier completion feedback, resize/Settings/background invariance, and a qualifying stored total that includes earned bonuses.

### Implementation for User Story 4

- [X] T024 [US4] Implement continuous seam-aware interval union, chronological last-gap completion, reset and leftover travel in `src/features/endless-run/paint-cycle.ts`. Canonical fields in [data-model.md](./data-model.md): `Paint cycle.covered intervals`, `Paint cycle.covered length`, `Paint cycle.derived progress`, and `Paint cycle.same-run cycle count`.
- [X] T025 [US4] Feed only committed eligible grounded spans from T014 into T024 in `src/features/endless-run/run.ts` and add coverage/completion data to `src/features/endless-run/game-events.ts`. Apply FR-012 precedence using the lower endpoint of the [final confirmed collision-time bracket](./research.md#continuous-circle-to-obstacle-contact) rather than an estimated collision time. Preserve the existing survival-only tier checkpoints; use the final total when submitting through `src/features/endless-run/score-submission.ts` without changing record schema. Canonical fields in [data-model.md](./data-model.md): `Score ledger.survivalPoints`, `Score ledger.bonusPoints`, `Score ledger.total`, `Score ledger.final immutable total`, and `Score ledger.existing local record`. Pass T022's two-cycle check after normal progression before rendering work.
- [X] T026 [US4] Paint the ring and its uncovered gaps in `src/features/endless-run/GameScene.ts` using the shared palette and committed intervals, avoiding per-frame React paint updates. Use the same geometry after rotation, no color-only coverage cue, and no rounded paint caps that hide gaps.
- [X] T027 [US4] Expose readable labelled coverage and brief completion feedback in `src/features/endless-run/RunPanel.tsx`, `src/features/endless-run/Announcements.tsx` and `src/features/endless-run/copy.ts`. Announce each cycle, including identical consecutive rewards, independently from obstacle cues. Ensure Active score, Results and saved record agree on total.

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T028 Extend `tests/e2e/appearance.spec.ts` and `tests/e2e/playfield.spec.ts` with the final four-palette contrast and grayscale checks, including icon/focus/panel, obstacle silhouettes, ball, neutral and painted track. Check the three required viewport sizes without clipped controls or a scrollable game area.
- [X] T029 Run the full type, unit, browser and static build checks in `specs/003-refine-circular-gameplay/quickstart.md`, verify that the static build does not expose development fixtures, and enter actual results in `specs/003-refine-circular-gameplay/validation-results.md`.
- [ ] T030 Perform the physical phone and desktop checks, NVDA/Firefox checks (normal and tier-five), frame profiling against the 60 FPS target, and the five-participant first-use check in SC-004. Require at least four passes overall and at least two passes by participants with low vision. Record device/browser details and separate Pass, Fail or Not Run status per check in `specs/003-refine-circular-gameplay/validation-results.md`; never substitute automation for unavailable manual evidence.

## Dependencies & Execution Order

### Phase Dependencies

`Setup -> Foundation -> story work -> Polish`. Begin the geometry and safe-run work early; do not build paint integration until T014 and T016 establish real safe travel. Tests within a story can be authored against its documented contract before its implementation.

### User Story Dependencies

```text
Foundation --> US1 (independent appearance slice)
           --> US2 (independent gameplay geometry and trail slice)
           --> US3 (independent input and HUD slice)
US2 core + T016 --> US4 domain + deterministic gate (T024-T025)
US4 domain + US1 palette --> US4 ring rendering (T026)
US4 domain + US3 HUD --> US4 coverage and feedback (T027)
US1 + US2 + US3 + US4 --> final verification
```

### Within Each User Story

Write the specified tests first. Complete model and domain tasks before integrating their views; then verify the independent test before advancing. Serialize edits to shared files: T008, T014 and T015, T021, and T026-T027 touch overlapping presentation surfaces.

### Parallel Opportunities

Use the [P] batches below. Theme/storage work that does not touch the renderer can run alongside pure geometry work after the foundation. Do not run overlapping integration edits in parallel.

## Parallel Examples

| Story | Independent batches |
| --- | --- |
| US1 | T004 and T005 (storage vs. browser tests); T006 and T007 (settings vs. palette), then T008. |
| US2 | T009, T010 and T011 (geometry, scheduling and browser tests); T012 and T013 (shape/search vs. placement), then T014. |
| US3 | T017 and T018 (jump vs. view and accessibility tests); T019 and T020 (playfield input vs. icon button), then T021. |
| US4 | T022 and T023 (domain vs. browser tests), then T024-T027 in order. |

## Implementation Strategy

### MVP First (User Story 1 Only)

Complete Setup and Foundation, then ship a separately testable appearance slice: themes, contrast, readable Settings boundaries, and browser persistence.

### Incremental Delivery

Finish US2 before scoring integration, preserving the existing jump and cue cadence. Land US3 as the input/HUD slice. Complete US4 only after proving both real tier-five coverage cycles. Finish with cross-browser, accessibility, usability and physical performance acceptance.

### Parallel Team Strategy

After the shared motion spine is stable, assign pure geometry, settings/palette and input work to separate owners. Coordinate edits in `src/features/endless-run/RunPanel.tsx`, `src/features/endless-run/GameScene.ts` and `src/features/endless-run/run.ts` at the named integration points.

## Notes

New gameplay helpers remain within `src/features/endless-run/`; no new runtime packages, endpoints, or persistence mechanism are planned. Requirements and success checks are authoritative in [spec.md](./spec.md); record evidence through [quickstart.md](./quickstart.md).

## Phase 8: Convergence

- [X] T031 Keep the full ring and its outer gameplay silhouettes clear of the Ready and Active HUD, including the state badge that intersects the ring at 844 x 390. Coordinate `RunPanel.tsx` and `playfield-geometry.ts` without changing normalized gameplay coordinates; assert geometric separation from essential overlays in all three required viewports per FR-014, SC-001, and T028 (contradicts).
- [X] T032 Separate the solid obstacle silhouette from painted track with a boundary that meets 3:1 against adjacent surfaces in all four palettes, without expanding the collision silhouette. Measure the rendered boundary on painted and unpainted track and verify both shapes and progress remain distinguishable in grayscale per FR-003, FR-005, SC-001, and T028 (contradicts).
- [X] T033 Deliver a distinct accessible obstacle warning for every cue, including consecutive identical low-barrier warnings with working audio and an ordinary Resume warning replay. Verify live-region updates are independent of score and completion announcements and preserve the timing marker behavior per FR-014 and SC-004 (contradicts).
- [X] T034 Exercise real contact outcomes at the smallest playfield and run threshold and partition probes for both silhouettes at cardinal positions and the seam at ordinary and tier-five speed. Verify the trail against expected takeoff, apex, and landing poses on phone and desktop and check pause, restart, and equivalent Reduced Motion gameplay per SC-002, SC-003, T009, and T011 (partial).
- [X] T035 Add run-level acceptance coverage for completion strictly before, at either endpoint, within, and after the closed collision bracket across update partitions. Assert earned bonuses, cycle reset and event behavior, final and saved totals, and no paint changes while backgrounded or awaiting explicit Resume per SC-006, T022, and T023 (partial).
- [ ] T036 After the relevant fixes, finish the outstanding T030 release evidence: physical phone and desktop interaction and frame profiling, NVDA/Firefox runs at both difficulty checkpoints, and the five-participant first-use check. Record actual outcomes in `validation-results.md`; keep unavailable checks open and do not substitute automation per SC-004, plan: physical validation, and T030 (missing).
- [X] T037 Verify actual jump start, release, and height for primary mouse, touch, and Space; verify competing inputs have one owner, pointer cancellation and lost capture release it, view exit cannot replay a press, and Space on navigation produces no jump per FR-007, T017, and T018 (partial).
