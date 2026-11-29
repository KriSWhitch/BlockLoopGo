# Feature Specification: Full-Screen Endless Run Polish

**Feature Branch**: `not-created (no branch hook configured)`

**Created**: 2026-11-28

**Status**: Draft

**Input**: User request: "Make the Endless Run experience full-screen and minimalist, separate gameplay, pause, and settings views, correct the circular obstacle presentation and visible jump distance so obstacles feel readable and possible to clear, use the attached screenshots as visual direction, and re-review the previous validation results and pending tasks."

## Clarifications

### Session 2026-11-28

- Q: Which actions preserve the current attempt? → A: Pause, Settings, and Resume preserve the attempt, subject to existing Resume Assistance rules. Restart starts a new attempt at zero without reloading or clearing preferences or records.
- Q: What does the minimal HUD restriction apply to? → A: It limits the status display, not the accessible Jump target or on-demand score control.
- Q: Which viewport sizes are required for acceptance? → A: 390 x 844 phone portrait, 844 x 390 short phone landscape, and 1440 x 900 desktop, in viewport pixels.
- Q: How should a barrier read at the clearance boundary? → A: The visible edges meet without overlap at the existing threshold, and overlap just below it, including on the smallest playfield. Adjust presentation, not physics.
- Q: Where does focus go when Settings or Results opens? → A: To the newly opened view's heading; Back from Settings still restores the originating Settings control or its equivalent on Pause.
- Q: How is near-threshold contact verified? → A: Check exact tangency and a small under-clearance analytically, then check a repeatable, visibly overlapping pose in the smallest required playfield. The collision threshold stays unchanged.
- Q: Where does focus go when the player opens Pause from Active? → A: To the Pause heading rather than the hidden Jump target. Back from Settings still returns focus to the Settings control.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play in a Focused Game View (Priority: P1)

A player opens the game and immediately sees a focused, full-screen play area. A compact status display supports play without competing with the circular track, player, or upcoming obstacles.

**Why this priority**: The game view is the primary experience. Clear use of the available screen makes the track and its hazards easier to follow.

**Independent Test**: Open the game at all three viewport sizes in SC-001. Confirm that the full ring, score, and essential controls fit in Ready and Active and the player can complete a run without page scrolling or layout overlap.

**Acceptance Scenarios**:

1. **Given** the game is ready, **When** the player opens it on a phone or desktop, **Then** the game occupies the available viewport with a centered, prominent circular play area and a compact status display.
2. **Given** a run is active, **When** the player views the game, **Then** gameplay remains the visual focus, the named Jump target and on-demand score control remain usable, and no expanded Pause or Settings view is displayed.
3. **Given** the viewport changes size or orientation during a run, **When** the layout adapts, **Then** the play area remains visible and the run continues without an unintended reset.

---

### User Story 2 - Pause and Change Settings Separately (Priority: P1)

A player can pause a run and manage accessibility preferences in distinct views. Moving from the pause view to settings never resumes or changes the paused run.

**Why this priority**: Separate, focused views prevent controls from crowding the play area and make pause and settings easier to understand.

**Independent Test**: Start a run, pause it, open the settings view, change a preference, return to the pause view, and resume. Confirm that the run remained frozen while the player was in settings and continues from its previous state only after explicit Resume.

**Acceptance Scenarios**:

1. **Given** a run is active, **When** the player selects Pause, **Then** gameplay freezes, the dedicated Pause view replaces gameplay, and focus moves to the Pause heading.
2. **Given** the player is on Pause or uses the Settings shortcut during play, **When** Settings opens, **Then** the attempt is paused and focus moves to the Settings heading.
3. **Given** the player changes a setting during a paused attempt, **When** they return from Settings, **Then** focus returns to the Settings control on Pause with the attempt still frozen; only explicit Resume can continue it.
4. **Given** the player opens Settings before starting a run, **When** Settings opens and the player then returns, **Then** focus first moves to the Settings heading and is restored to the Settings control on Ready; no run has started.

---

### User Story 3 - Read and Clear Circular Obstacles (Priority: P1)

A player can recognize each barrier's position and jump demand as it moves around the circular route. The visible jump communicates the same clearance that determines whether the player clears the barrier.

**Why this priority**: Obstacle alignment and believable jump feedback are necessary for fair, understandable gameplay.

**Independent Test**: Exercise both barrier patterns at multiple positions around the track. Use a short jump for the low barrier and the maximum intended hold for the tall barrier; confirm the visible movement matches the collision outcome.

**Acceptance Scenarios**:

1. **Given** either barrier appears at any point around the track, **When** the player approaches it, **Then** it visibly sits on the circular route and its shape is consistently aligned with that route.
2. **Given** a low barrier approaches, **When** the player makes the recommended short jump, **Then** the player visibly clears it and the run continues.
3. **Given** a tall barrier approaches, **When** the player makes the recommended maximum-height jump, **Then** the player visibly clears it and the run continues.
4. **Given** the player makes an insufficient jump, **When** the barrier is reached, **Then** the displayed overlap and the game-over outcome agree.
5. **Given** the player holds the jump input beyond its maximum, **When** the barrier is reached, **Then** the jump does not grow beyond its defined maximum.
6. **Given** either barrier at aligned contact in the smallest required playfield, **When** the jump reaches the existing clearance threshold, **Then** the visible edges meet without overlap; just below the threshold they overlap.

---

### User Story 4 - Keep the Game Accessible and Reliable (Priority: P2)

A player can continue to use supported keyboard, touch, and screen-reader interactions after the visual redesign. A reviewer can distinguish verified automated results from the remaining physical-device and assistive-technology checks.

**Why this priority**: Presentation changes must not reduce access to gameplay or conceal outstanding release checks.

**Independent Test**: Complete the established keyboard, touch, screen-reader, settings, pause/resume, scoring, and leaderboard checks after the redesign. Review the validation record to confirm it identifies which checks were automated and which were performed on real devices.

**Acceptance Scenarios**:

1. **Given** the player uses a keyboard or touch input, **When** they play, pause, resume, or change settings, **Then** controls remain discoverable, operable, and consistent with the existing game rules.
2. **Given** high contrast or reduced motion is enabled, **When** the redesigned screens are shown, **Then** essential game information remains distinguishable and gameplay timing is unchanged.
3. **Given** a run ends in a collision, **When** Results opens and the player selects Restart, **Then** focus initially moves to the Results heading and Restart begins a new attempt at zero without reloading or clearing preferences or saved records.
4. **Given** an automated or manual check has not been run, **When** validation results are recorded, **Then** it remains clearly marked as not run rather than being inferred from another check.

### Edge Cases

- The viewport is narrow, short, resized, or rotated while a run is active.
- The player opens Settings from Pause and returns without resuming or losing the paused state.
- The player tries to activate Jump while navigating between gameplay, pause, and settings.
- A barrier appears near the top, bottom, left, or right of the circular route.
- The player uses high contrast or reduced motion while viewing either barrier pattern.
- The player makes a maximum jump that clears a tall barrier, or a shorter jump that does not.
- The game is backgrounded during a run or while a run is paused.
- A screen reader is active while the player moves between the separate views.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The game MUST use the available viewport for the play experience on phone-sized and larger screens. The play area MUST remain visible without page-level scrolling to reach essential game information or controls.
- **FR-002**: The active game view MUST keep gameplay visually prominent. Its compact heads-up display (HUD) MUST be limited to the current score, essential run status, and compact Pause and Settings entry controls. This limit MUST NOT remove the discoverable, accessible Jump target or on-demand score control. The view MUST NOT show expanded pause or settings options while active. The supplied images are visual direction for a restrained background and clear circular playfield; they are not required to be copied exactly.
- **FR-003**: Pause MUST open a dedicated Pause view and freeze movement, obstacle progression, and scoring. Resume MUST explicitly continue the same attempt, subject to the existing Resume Assistance rules. Restart from Results MUST start a new attempt at zero without reloading the page or clearing settings or saved records.
- **FR-004**: Settings MUST be a separate view from both active gameplay and pause. Opening Settings from a paused run MUST leave that run paused, and returning MUST restore the pause view before gameplay can resume.
- **FR-005**: Each barrier MUST be visibly placed on the circular route and presented consistently with its position around the track. The player MUST be able to recognize both the barrier and its approach without relying on color alone.
- **FR-006**: The low and tall barrier patterns MUST remain distinguishable by shape or other non-color cues and continue to communicate their different jump demands.
- **FR-007**: The visible player jump MUST correspond to the clearance used to determine collision outcomes. At the recommended timing, the intended short jump MUST clear the low barrier and the intended maximum jump MUST clear the tall barrier. At aligned contact, the ball and barrier edges MUST meet without overlap at the existing clearance threshold and visibly overlap just below it, including in the smallest required playfield. The visual correction MUST NOT change jump physics or collision thresholds.
- **FR-008**: Keyboard and touch MUST continue to support the primary jump action with the existing bounded-input behavior. Navigation controls MUST NOT accidentally trigger a jump.
- **FR-009**: High contrast, reduced motion, screen-reader announcements, score access, and local settings persistence MUST remain available and usable in the separate views. When the player selects Pause during play, focus MUST move to the Pause heading. On entry to Settings or Results, focus MUST move to that view's heading. Back from Settings MUST restore focus to the Settings control in the destination view. Visual changes MUST NOT alter gameplay timing or remove essential nonvisual information.
- **FR-010**: The feature MUST preserve the existing endless-run scope and behavior, including score progression, bounded difficulty, leaderboard records, and explicit pause/resume behavior. It MUST NOT add a campaign, level-selection mode, account, or remote score service.
- **FR-011**: Validation MUST record results for the redesigned experience separately from the prior baseline and distinguish automated checks, actual screen-reader use, and physical-device profiling. Evidence from one category MUST NOT be presented as a substitute for another.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At all three required viewport sizes (width x height in viewport pixels: 390 x 844, 844 x 390, and 1440 x 900), the game fills the available viewport. The full ring, score, and essential controls are visible without clipping, overlap, or page-level scrolling in Ready and Active.
- **SC-002**: In all tested transitions between gameplay, pause, and settings, only the intended primary view is shown. A run remains paused throughout Settings and resumes only after explicit player action.
- **SC-003**: At eight evenly spaced positions around the track, both barrier patterns remain visibly on the route and retain a consistent orientation and recognizable shape.
- **SC-004**: In deterministic gameplay checks, the recommended short jump clears the low barrier, the recommended maximum jump clears the tall barrier, and an insufficient jump produces a visible collision consistent with the run outcome. For both barriers, verify exact tangency at the unchanged clearance threshold and overlap at a small under-clearance analytically. In the smallest required playfield, verify the rendered boundary poses using a repeatable under-clearance large enough to show overlap.
- **SC-005**: Keyboard and touch users can Start and Jump, then Pause, visit Settings, and Resume the same attempt without reloading. Separately, after Game Over, Restart begins a fresh attempt at zero without reloading, preserving settings and saved records.
- **SC-006**: Every previously automated acceptance scenario for gameplay, accessibility, settings, persistence, and leaderboard behavior continues to pass after the redesign.
- **SC-007**: The updated validation record identifies outcomes for normal-pace and highest-tier screen-reader play, and 60 FPS profiles on available physical desktop and phone devices, including relevant device and software details. Any check not performed remains marked as not run.

## Assumptions

- The supplied screenshots are visual references for a minimal, immersive circular game screen; they do not prescribe exact text, colors, or artwork.
- Pause and Settings are distinct views. Settings can be opened from Ready or Pause; the Active shortcut pauses first and Back returns to Pause. Gameplay does not continue while either non-game view is open.
- Existing score, difficulty, obstacle timing, jump balance, leaderboard, and accessibility rules remain in force. Any proposed balance change is separate from the visual correction.
- The prior validation report records 50 unit tests and 54 browser tests passing, with two expected desktop touch skips, plus passing type-check and production build. These results validate the previous baseline only, not this redesign.
- The previous manual NVDA/Firefox checks and physical desktop/phone performance profiles were recorded as not run. They remain open acceptance gates and must not be marked complete without actual evidence.
- The scope is a visual and interaction polish of the existing endless game, not a new game mode or backend.
