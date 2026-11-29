# Feature Specification: Accessibility Visual Refinement

**Feature Branch**: `main` (unchanged; no branch hook configured)

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "Repair Resume Assistance and on-screen obstacle notices, and redesign the Light theme palette for readability."

## Clarifications

### Session 2026-11-29

- Q: Which assisted-resume trials count toward acceptance? → A: Cover every currently supported jump-required encounter in both difficulty profiles at least once, with at least 10 eligible trials overall.
- Q: Which accessibility preference defaults need explicit regression coverage? → A: Resume Assistance is off by default and On-screen obstacle notices are on by default, with both preferences persisting when local storage is available.
- Q: How is the existing 60 FPS target measured? → A: Sample a foreground production build for 60 seconds after a 5-second warm-up in desktop Chromium and mobile Chromium, using fixed reference viewports and no CPU throttling. At least 95% of frames must meet the 16.7 ms frame budget and none may exceed 100 ms.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Resume From a Safe Approach (Priority: P1)

A player who pauses during an upcoming jump can resume with enough room and time to respond, rather than returning to an obstacle that is already too close.

**Why this priority**: Resume Assistance currently feels ineffective and can leave the player at the same unsafe approach point.

**Independent Test**: Pause during an eligible, already-announced jump approach with Resume Assistance enabled. Resume and verify a safe renewed approach to the same obstacle, with the full response opportunity and no lost run progress.

**Acceptance Scenarios**:

1. **Given** Resume Assistance is enabled and the player pauses during an eligible announced jump approach before acting, **When** the player resumes, **Then** the run returns to a safe point before the same obstacle, repeats its warning, and provides the full response opportunity without an immediate collision.
2. **Given** the player resumes with assistance, **When** the safe approach is repeated, **Then** the score, difficulty, painted progress, and completed-lap rewards remain unchanged, and the repeated segment earns no points or duplicate rewards.
3. **Given** the setting is off or the pause is not eligible for assistance, **When** the player resumes, **Then** the ordinary resume behavior occurs without an unintended setback or schedule change.
4. **Given** a safe renewed approach would disrupt another already-promised warning or response opportunity, **When** the player resumes, **Then** ordinary Resume is used and the existing encounter schedule is preserved.

---

### User Story 2 - Understand Obstacles Before They Are Close (Priority: P1)

A player who relies on on-screen or spoken cues learns what is coming early, then receives a distinct, concise signal when it is close or a response window opens.

**Why this priority**: Late or unclear notices leave players with less time to understand and respond to an encounter.

**Independent Test**: Play isolated and combined encounters with notices enabled, then disabled, and verify the early notice, near or action-opening signal, and nonvisual announcements in both difficulty profiles.

**Acceptance Scenarios**:

1. **Given** an encounter is approaching, **When** its early warning is published, **Then** a short notice identifies every obstacle and the required response before the near signal.
2. **Given** a timed jump encounter is approaching, **When** its safe response window opens, **Then** the timing cue also indicates that the obstacle is close without reducing the available response window or adding a duplicate alert.
3. **Given** an encounter requires no jump, **When** it reaches the established point of angular passage, **Then** a near signal confirms that it is close without implying that the player should jump.
4. **Given** a compound encounter is approaching, **When** either stage is announced, **Then** the cue identifies both obstacles and remains understandable and brief.
5. **Given** On-screen obstacle notices are disabled, **When** an encounter approaches, **Then** visual notices are hidden while spoken obstacle and timing information remains available and correctly ordered.

---

### User Story 3 - Read the Light Theme Clearly (Priority: P2)

A player using either Light appearance can distinguish the ball, track, obstacles, interface text, and controls without relying on muddy colors or pale outlines.

**Why this priority**: Poor contrast makes essential gameplay elements difficult to locate and distinguish.

**Independent Test**: Inspect both Light appearance variants on phone and desktop layouts, measure contrast, and identify the ball, painted and unpainted track, and every obstacle.

**Acceptance Scenarios**:

1. **Given** either Light appearance is selected, **When** the player views the playfield, **Then** the ball and obstacles are distinct from each other and the track, with dark, visible outlines against the light surroundings.
2. **Given** the track is partly painted, **When** the player views it, **Then** painted and unpainted sections are easy to tell apart and the painted section does not appear nearly black.
3. **Given** either Light appearance is selected, **When** the player reads interface text or focuses a control, **Then** text and focus remain clearly visible against their adjacent surfaces.
4. **Given** a Dark appearance is selected, **When** this feature is applied, **Then** its existing palette remains unchanged.

---

### Edge Cases

- Resume is requested while the player is already jumping, has passed the latest safe start, has no upcoming timed obstacle, or is paused during a no-action encounter.
- The resume countdown is cancelled, the player changes settings while paused, or another warning is already promised.
- Several warnings or a compound encounter are due together, or an update is delayed and warning publication occurs late.
- On-screen notices are disabled while a screen reader is active.
- Text, object outlines, or focus indicators overlap or lose contrast in phone portrait, phone landscape, or desktop layouts.
- A player with color-vision deficiency must still distinguish essential gameplay elements without hue alone.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Accessibility preferences MUST retain their existing defaults and persist when local storage is available. Resume Assistance MUST remain off by default. On-screen obstacle notices MUST remain enabled by default.
- **FR-002**: Resume Assistance MUST apply only when enabled and when the next already-announced encounter requires a jump, the player is grounded and neutral, no jump has started for that encounter, and its safe start opportunity has not passed.
- **FR-003**: For an eligible assisted resume, the player MUST return to a safe approach point before the same encounter. The encounter MUST receive a fresh early warning and the full safe response opportunity. The player MUST NOT resume with the obstacle already at an unsafe distance.
- **FR-004**: An assisted resume MUST preserve the current run, score, difficulty, painted progress, and previously earned lap rewards. Replaying the approach MUST NOT award survival points, paint progress, or duplicate rewards.
- **FR-005**: An assisted resume MUST NOT reorder, retime, or remove other already-promised encounters or their warning and response opportunities. If a safe setback cannot preserve these promises and existing pacing limits, the game MUST use ordinary Resume without changing the schedule.
- **FR-006**: Ineligible pauses and Resume Assistance disabled MUST retain ordinary resume behavior. Assistance MUST NOT create a jump opportunity for an encounter that requires no action, reset a jump already in progress, or reopen a response opportunity that has passed.
- **FR-007**: Early obstacle notices MUST be published early enough to preserve the established warning lead, measured from actual publication. They MUST identify all obstacles in the encounter and communicate the appropriate response in brief, plain English.
- **FR-008**: Each encounter MUST provide a near signal distinct from its early notice. For a required jump, the existing timing cue MUST also serve as the near signal at the opening of the safe response opportunity. It MUST NOT shorten that opportunity or create a duplicate alert. For a no-action encounter, a near signal MUST indicate closeness at the established start of angular passage without instructing the player to jump.
- **FR-009**: Notices and signals MUST use plain, concise wording understandable to players unfamiliar with game terminology. Each cue MUST contain no more than eight words. Compound encounters MUST identify both obstacles. Early notices MUST communicate the needed response, and near signals MUST communicate closeness or that the response opportunity has opened.
- **FR-010**: Disabling On-screen obstacle notices MUST hide visual notices only. It MUST NOT suppress or reorder spoken obstacle announcements, near signals, or timing cues, and MUST NOT change encounter timing or difficulty.
- **FR-011**: The standard Light and Light High Contrast palettes MUST be substantially redesigned. The ball MUST use a clear, distinct color rather than a muddy gray, brown, or magenta appearance. The ball and obstacles MUST have dark, visible outlines rather than white outlines against the light playfield. Painted track MUST be clearly distinguishable from unpainted track without appearing nearly black.
- **FR-012**: In both Light variants, normal text MUST meet at least 4.5:1 contrast. Primary text in High Contrast MUST meet the project's enhanced target of at least 7:1. Essential graphical elements and control boundaries MUST meet at least 3:1 contrast against adjacent surfaces. Keyboard focus MUST be clearly visible and its indicator MUST contrast by at least 3:1 between focused and unfocused states.
- **FR-013**: Essential gameplay objects and track states MUST remain distinguishable without relying on hue alone. The redesigned palette MUST keep the ball, painted and unpainted track, obstacles, and controls visually distinct.
- **FR-014**: Both Light variants MUST remain usable in phone portrait, phone landscape, and desktop layouts without clipping or overlap of essential playfield objects, notices, text, controls, or focus indicators. The existing Dark palettes MUST remain unchanged.
- **FR-015**: User-facing cue text MUST remain in English and must not introduce instructions that conflict with the supported jump-only controls.

### Key Entities *(include if feature involves data)*

- **Accessibility Preferences**: The persisted Resume Assistance and On-screen obstacle notices choices, with their existing defaults.
- **Obstacle Notice**: A concise early cue identifying upcoming obstacles and their response, followed by a distinct near signal.
- **Assisted Resume**: A resumed attempt that returns to a safe approach before the same eligible obstacle while preserving earned run progress.
- **Appearance Variant**: A combination of Light or Dark appearance and standard or High Contrast presentation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Complete at least 10 eligible assisted-resume trials. Cover every current jump-required encounter in each difficulty profile at least once. The current matrix is Standard: Kiosk, Tower, Low Aircraft, Spire, and the Kiosk + High Aircraft compound encounter; Simplified: Kiosk, Tower, Low Aircraft, and Spire. Standalone Mid Aircraft and standalone High Aircraft encounters require no action and are excluded; the Kiosk + High Aircraft compound remains included because Kiosk requires a jump. If future profiles or encounters increase the number of matrix entries beyond 10, test every entry once. In each trial, pause after the warning is published and request Resume while the player is grounded and neutral, before jumping and before the safe response opportunity closes. Every trial provides a safe renewed approach and the full response opportunity without a resume-caused collision. Score, difficulty, painted progress, and earned lap rewards remain unchanged in every trial.
- **SC-002**: For every isolated and compound encounter in both difficulty profiles, the early cue precedes the near signal, the established warning lead is preserved from actual publication, and the near signal does not reduce the safe response opportunity.
- **SC-003**: Every cue is no more than eight words. With visual notices disabled, no visual notice appears and all spoken early-warning and near/action-opening information remains present and ordered.
- **SC-004**: Both Light variants meet the required text and graphical contrast ratios. In a review with five players, at least four can identify the ball, painted track, unpainted track, and every obstacle within five seconds without relying on hue alone.
- **SC-005**: On phone portrait, phone landscape, and desktop reference layouts, no essential playfield item, notice, control, label, or focus indicator is clipped or obscured. Existing Dark palettes are unchanged.
- **SC-006**: In a foreground production build, after a 5-second warm-up and during a 60-second active Standard run with Light High Contrast and on-screen notices enabled, at least 95% of sampled animation-frame intervals are no longer than 16.7 ms and none exceeds 100 ms. Run on the same unthrottled host in desktop Chromium at 1440 × 900 and mobile Chromium at 390 × 844. Record the host, browser project, viewport, and measurements. The mobile Chromium result is an emulated viewport check, not a physical-device guarantee.

## Assumptions

- The user has explicitly requested a safe setback for an eligible assisted resume. This replaces the earlier no-player-rewind behavior in `specs/005-refactor-cyberpunk-gameplay/spec.md` for eligible assisted resumes only.
- A safe setback is an encounter-relative return before the same obstacle, not a restart of the attempt. Earned score, difficulty, painted progress, and completed-lap rewards remain intact.
- Existing obstacle patterns, difficulty limits, jump-only controls, warning order, and safety rules remain in force unless this specification explicitly changes the assisted-resume position or cue wording.
- The existing distinction between standard and High Contrast appearances remains. This feature changes both Light palettes and preserves both Dark palettes.
- Visual notices and screen-reader output continue to be independent. Turning off visual notices does not disable nonvisual accessibility information.
