# Feature Specification: Endless Run Gameplay

**Feature Branch**: `not-created (no branch hook configured)`

**Created**: 2026-11-28

**Status**: Draft

**Input**: User description: Create the first playable Block Loop Go MVP: a single-player endless circular obstacle-avoidance game with a moving ball, jumping, obstacles, a survival score, bounded difficulty, pause and restart, responsive presentation, English-only initial release, and local score persistence. Future campaign and language selection are excluded from this feature.

## Clarifications

### Session 2026-11-28

- Q: Which dedicated accessibility settings, beyond keyboard/touch input and color-independent cues, are required in this MVP? → A: Include a high-contrast, colorblind-friendly palette and a reduced-motion toggle, in addition to the baseline input and non-color cues.
- Q: Is a multi-run local leaderboard required now, or is the personal best sufficient for this MVP? → A: Include a local table of 10 records, sort by score, and request a player name for every result entered into the table.
- Q: Once the table is full, must a new score exceed all 10 saved scores, or only the 10th-place score, to qualify? → A: Only scores strictly greater than the current 10th-place score qualify; insert them in descending order and displace the previous lowest score.
- Q: Should the player perform a fixed jump with one short input or control jump height or duration by holding the input? → A: Holding the input controls jump height or duration so players can handle more varied obstacles.
- Q: What should reduced-motion mode disable while keeping the game playable? → A: Disable decorative movement, including the ball trail, fading track trace, screen shake, and nonessential transitions; preserve movement and timing required for gameplay.
- Q: Should an active run automatically pause when the player switches tabs or backgrounds the app? → A: Automatically pause the run in the background and wait for the player to explicitly resume.
- Q: Should later difficulty tiers introduce different obstacle patterns, or should the MVP use one type with only speed and frequency changes? → A: Later tiers introduce a limited set of patterns with different jump demands.
- Q: Should the MVP support a complete playable run for screen-reader users, including obstacle cues, controls, game states, and score? → A: Yes. Provide accessible controls and state/score information, with timely nonvisual warnings for upcoming obstacles.
- Q: Should Resume Assistance be a separate accessibility setting? → A: Yes. It is off by default. When enabled, it gives a fresh approach to the same obstacle only if the jump window is open and the player has not started the jump. It preserves the score and difficulty and awards no points for the extra approach time.
- Q: Which jump window determines eligibility for Resume Assistance? → A: Use the start window for the obstacle's recommended jump, the same window whose opening is signaled by the audio timing cue. Include its opening and latest valid start instants.
- Q: What minimum contrast ratios must the high-contrast palette meet for text and essential gameplay elements? → A: WCAG 2.2 AA: at least 4.5:1 for normal text and 3:1 for large text, essential graphical objects, and user-interface components.
- Q: How should devices be recorded for profiling the 60 FPS goal? → A: Profile on available physical desktop and phone devices and record device model, operating system, browser, viewport dimensions, and display refresh rate.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play an Endless Run (Priority: P1)

A player starts a run, controls a ball moving around a circular track, and jumps to avoid obstacles. The score grows while the player survives. A collision ends the run and presents the final score.

**Why this priority**: This is the core game loop and delivers the primary value of the game.

**Independent Test**: Start a run, avoid at least one obstacle, observe the score increase, then collide with an obstacle and confirm that the run ends with a final score.

**Acceptance Scenarios**:

1. **Given** the game is ready, **When** the player starts a run, **Then** the ball moves around the circular track and the run score begins increasing.
2. **Given** an obstacle is approaching, **When** the player holds the jump input for longer, **Then** the jump is higher or lasts longer, up to its defined maximum, allowing the player to clear obstacles with different jump demands.
3. **Given** the ball collides with an obstacle, **When** the collision occurs, **Then** the run ends and the final score is shown.
4. **Given** the player has reached the highest difficulty tier, **When** the run continues, **Then** speed and obstacle challenge do not increase beyond that tier's defined values.
5. **Given** the run advances beyond its starting tier, **When** new obstacles appear, **Then** the player encounters at least one additional pattern that requires a different jump response.

---

### User Story 2 - Pause and Resume a Run (Priority: P2)

A player pauses an active run when needed and resumes it without losing the current run.

**Why this priority**: A reliable pause flow is important for a game that must work across devices and interruptions.

**Independent Test**: Start a run, pause it, wait, and confirm the score and obstacle state remain unchanged; resume and confirm play continues.

**Acceptance Scenarios**:

1. **Given** a run is active, **When** the player pauses, **Then** movement, obstacle progression, and scoring stop.
2. **Given** a run is paused, **When** the player resumes, **Then** play continues from the paused position and timing unless Resume Assistance is enabled and the pause occurred within the start window for that obstacle's recommended jump, with no jump already started for that obstacle. In that case the same obstacle allows a fresh approach, with the score and difficulty preserved and no points awarded for the extra approach time.
3. **Given** a run has ended, **When** the player restarts, **Then** a new run begins with a fresh current score.
4. **Given** a run is active, **When** the player switches tabs or backgrounds the app, **Then** the run pauses and remains paused when the player returns until explicitly resumed.

---

### User Story 3 - Review the Local Top Ten (Priority: P3)

A player can review the 10 highest scores saved in the same browser. When a completed run is eligible for the table, the player explicitly enters the name shown with that score.

**Why this priority**: A local ranked table gives players a replay goal without requiring accounts or a backend.

**Independent Test**: Complete runs, enter names for eligible scores, and confirm the local table is ranked and remains available after reload when browser storage is supported.

**Acceptance Scenarios**:

1. **Given** fewer than 10 records are stored, **When** a run ends, **Then** the player can enter a name and add the result to the table.
2. **Given** the table has 10 records and a run score exceeds the 10th-place score, **When** the player submits a non-empty name, **Then** the result is inserted in descending score order and the previous lowest record is removed.
3. **Given** the table has 10 records and a run score is equal to or below the 10th-place score, **When** the game-over state appears, **Then** the table remains unchanged and no name is requested.
4. **Given** local browser storage is unavailable, **When** the player starts a run, **Then** gameplay remains available and the game communicates that results may not persist.

---

### User Story 4 - Play with a Screen Reader (Priority: P2)

A player using a screen reader can operate the game and receive nonvisual information needed to follow the run, including upcoming obstacles, game state, score, and local records.

**Why this priority**: Without timely nonvisual obstacle cues, visual-accessibility settings alone do not make the game playable for screen-reader users.

**Independent Test**: Using a supported screen reader and keyboard, start and complete a run while confirming controls, state changes, obstacle warnings, and score information are available without relying on visual-only cues.

**Acceptance Scenarios**:

1. **Given** a screen-reader user is playing an active run, **When** an obstacle reaches its warning point, **Then** the game announces its pattern and required jump response before the player must act.
2. **Given** the run starts, pauses, resumes, or ends, **When** its state changes, **Then** the new state is announced and the current or final score is available to the screen reader.
3. **Given** the local Top 10 is displayed, **When** a screen-reader user reviews it, **Then** each record's rank, player name, and score are available in order.

### Edge Cases

- A jump begins too early or too late to clear an obstacle; the outcome follows the same collision rules as any other run.
- The player pauses while an obstacle is approaching; the obstacle and run state remain frozen until resume.
- The player switches tabs or backgrounds the app during a run; the game pauses and does not resume automatically when foregrounded.
- The viewport changes size during a run; the play area remains usable and the current run is not unintentionally reset.
- The player restarts immediately after game over; the previous final score is not added to the new run.
- The browser cannot save local data; the player can still play, while persistence is unavailable.
- The game reaches its highest difficulty tier; progression remains capped for the rest of that run.
- The run reaches the pattern limit; later tiers do not introduce additional obstacle patterns.
- The player holds the jump input beyond its maximum; jump height or duration does not increase further.
- Reduced motion is enabled; decorative movement is suppressed while the game remains playable with unchanged gameplay timing.
- The player submits an empty name for a qualifying score; the result is not added until a non-empty name is provided.
- A new score equal to the 10th-place result does not qualify for a full table.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The game MUST let a player start, pause, resume, and restart an endless run without reloading the page. Resume MUST preserve the paused position and timing by default. With Resume Assistance enabled, if paused within the start window for the obstacle's recommended jump before starting a jump for that obstacle, Resume MUST repeat the warning and give a full start window on a fresh approach to the same obstacle without rewinding the player, score, or difficulty. This window runs from the opening signaled by the audio timing cue through the latest valid start for the recommended jump, inclusive. Resume MUST NOT reset a jump already in progress or reopen a missed window.
- **FR-002**: During an active run, the player character MUST travel continuously around a closed circular track.
- **FR-003**: The player MUST be able to trigger a jump to avoid obstacles that appear on the circular route. Holding the jump input MUST increase jump height or duration, up to a defined maximum, so the player can respond to different obstacle demands.
- **FR-004**: A collision between the player and an obstacle MUST end the current run and show its final score.
- **FR-005**: The score MUST increase with time survived in active play, excluding extra time added by an assisted approach, and MUST remain unchanged while the run is paused.
- **FR-006**: The game MUST use no more than five difficulty tiers. When scheduling the next encounter, the game MUST apply the tier indicated by the score at that point. Crossing a threshold MUST NOT change the speed, timing, or pattern of an already scheduled encounter. The MVP MUST use at least two and no more than three obstacle patterns, with at least one pattern introduced after the starting tier and requiring a different jump response. Speed, obstacle frequency, and pattern variety MUST stop increasing at the fifth tier. The thresholds, per-tier values, and pattern definitions MUST be specified before implementation.
- **FR-007**: The game MUST provide touch input on touch-capable devices and keyboard input on keyboard-capable devices for the primary jump action. Both input types MUST support holding to increase jump height or duration up to the same defined maximum. The available controls MUST be discoverable before or during play.
- **FR-008**: The game MUST present a usable play area on phone-sized and larger screens without obscuring essential game information.
- **FR-009**: Essential gameplay information MUST NOT rely on color alone.
- **FR-010**: The interface and all user-facing text in this feature MUST be in English. The feature MUST NOT add a Russian interface, language selector, campaign, or level-selection mode.
- **FR-011**: The game MUST show the current score and a locally saved table of up to 10 records. Saving failure MUST NOT prevent a run from starting or continuing.
- **FR-012**: The settings MUST include a high-contrast palette suitable for players with color-vision deficiencies, a reduced-motion toggle, and a separate Resume Assistance toggle available to all players and off by default. The high-contrast palette MUST meet WCAG 2.2 AA contrast minimums: at least 4.5:1 for normal text and at least 3:1 for large text, essential graphical objects, and user-interface components. Essential gameplay information MUST remain distinguishable without color when any setting is changed. Reduced motion MUST suppress the ball trail, fading track trace, screen shake, and nonessential transition animations without changing player or obstacle movement, jump behavior, or gameplay timing. Selected accessibility settings MUST persist locally across reloads when browser storage is available.
- **FR-013**: The game MUST sort local records from highest to lowest and request a non-empty player name for every result accepted into the table. While fewer than 10 records exist, a completed run MAY be entered regardless of score. Once the table is full, a result MUST qualify only if its score is strictly greater than the 10th-place score; the game MUST insert it in descending order and remove the previous lowest record. A score equal to or below the 10th-place score MUST NOT be added.
- **FR-014**: The visual direction SHOULD be minimal and polished as non-gating art direction. A ball trail and a circular-track trace that fades as the ball completes a lap are desired visual treatments. Visual polish is not an acceptance gate; these treatments MUST NOT reduce gameplay readability.
- **FR-015**: If the player switches away from the game or backgrounds the app during an active run, the game MUST pause movement, obstacle progression, and scoring. Returning to the game MUST show the paused state and MUST require an explicit player action to resume.
- **FR-016**: The game MUST provide screen-reader-accessible controls, run state, current score, final score, and local leaderboard records. During active play, each obstacle warning MUST announce the obstacle pattern and required jump response before the point at which the player must act. State changes and new record events MUST be announced without announcing every score increment.

### Key Entities *(include if feature involves data)*

- **Run**: One attempt at the endless game, with a lifecycle of ready, active, paused, and ended, and a score for that attempt.
- **Player Character**: The ball moving around the circular track and jumping to avoid obstacles.
- **Obstacle**: A challenge placed on the circular route that can end a run if it collides with the player. Obstacles belong to one of the MVP's limited patterns, which differ in the jump response they require.
- **Local Score Record**: One qualifying completed run's score and submitted player name, saved in the browser's local Top 10 table.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On both phone-sized and larger-screen layouts, a player can complete the start, play, pause, resume, game-over, and restart flow without reloading the page.
- **SC-002**: In a run with no collision, the score increases during active play except during the extra time added by an assisted approach. The score stays unchanged while paused and throughout that extra time, then continues increasing during normal active play.
- **SC-003**: The game has at most five difficulty tiers, and repeated play beyond the fifth tier produces no further increase in speed or obstacle challenge.
- **SC-010**: The run introduces at least two distinct obstacle patterns with different jump demands, never uses more than three patterns, and introduces no new patterns after the fifth difficulty tier.
- **SC-011**: A player using a supported screen reader and keyboard can identify controls, run state, current/final score, leaderboard entries, and the required response to each obstacle before the jump decision point without relying on visual-only cues.
- **SC-004**: The local table contains no more than 10 records, is ordered from highest to lowest, shows a player name for each record, and remains available after a reload when browser storage is available.
- **SC-005**: A player can identify whether the game is ready, active, paused, or ended without relying on color alone.
- **SC-006**: On touch-capable and keyboard-capable devices, a longer jump input produces a higher or longer jump than a short input, and further holding beyond the defined maximum does not increase it.
- **SC-007**: With reduced motion enabled, decorative movement effects are absent while player movement, obstacle timing, and difficulty behavior remain unchanged.
- **SC-008**: When browser storage is available, selected accessibility settings remain selected after reloading the game.
- **SC-009**: When the game is backgrounded during an active run, score and obstacle progression remain unchanged until the player returns and explicitly resumes.
- **SC-012**: For 60 FPS profiling on available physical desktop and phone devices, validation results record each device's model, operating system, browser, viewport dimensions, and display refresh rate.

## Assumptions

- The initial MVP is for one player using one browser profile; online rankings and shared accounts are excluded.
- Touch and keyboard are both included as primary jump input methods, with their visible mapping finalized during planning.
- Holding the jump input changes jump height or duration, with a finite maximum; the exact response curve and cap will be finalized during planning.
- The score increases with time survived during active play; exact scoring pace is a balancing decision.
- Five difficulty tiers provide a finite initial progression cap. Score thresholds and each tier's speed and obstacle values will be selected and documented before implementation.
- The MVP includes a baseline obstacle pattern and one or two later variations, for a maximum of three patterns total.
- The initial persistence target is a local table of 10 named records. Once full, only a score strictly greater than the current 10th-place score qualifies; ties do not qualify.
- Accessibility settings include a high-contrast palette and reduced-motion toggle, in addition to keyboard/touch input and non-color cues.
- Reduced motion suppresses decorative effects but does not alter gameplay motion or timing; accessibility settings are saved locally when browser storage is available.
- Backgrounding the game automatically pauses an active run; returning does not resume play until the player explicitly chooses to continue.
- Screen-reader support includes controls, state changes, score, leaderboard records, and timely obstacle warnings; supported assistive-technology combinations will be confirmed during planning.
- The ball trail and fading track trace are visual goals; clarity and accessible gameplay take precedence.
- This specification does not prescribe a rendering technique, storage API, or component structure.
