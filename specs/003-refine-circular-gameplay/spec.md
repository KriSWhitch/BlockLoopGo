# Feature Specification: Refine Circular Gameplay

**Feature Branch**: `not-created (no branch hook configured)`

**Created**: 2026-11-28

**Status**: Draft

**Input**: Improve low-vision contrast and the settings panel, offer dark and light palettes, animate the ball's trail, make obstacle collisions match what players see, simplify the controls and score display, and reward complete track painting. Use the two supplied screenshots as visual references. Confirmed during specification: only grounded travel paints the track.

## Clarifications

### Session 2026-11-28

- Q: What distinguishes a near-tangent collision from safe contact? → A: Only confirmed overlap deeper than one millionth of the track radius ends the run; uncertainty alone is not a collision.
- Q: How must repeatable painting be verified at tier 5? → A: Finish two paint cycles after reaching tier 5 through normal survival progression, without forcing the tier, injecting coverage, or bypassing collisions.
- Q: Who must pass the first-use check? → A: At least four of five participants must pass, including at least two participants with low vision.
- Q: Is the ring-completion bonus awarded when its order relative to a confirmed fatal collision cannot be resolved? → A: No. Once the collision time is narrowed to within 0.01 ms, the bonus is awarded only if the ring is confirmed complete strictly before the collision.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read the Game and Settings in Either Theme (Priority: P1)

A player, including a player with low vision, can choose a light or dark palette and still see where the Settings panel ends, which control has focus, and what matters on the playfield.

**Why this priority**: High contrast should make the game easier to read without flattening the interface into an indistinguishable background.

**Independent Test**: Open Settings from Ready and during a run, switch between both themes with high contrast on and off, navigate by keyboard, and reopen the game to check persistence.

**Acceptance Scenarios**:

1. **Given** a fresh browser session with no saved preferences, **When** the game opens, **Then** the dark theme is used and Settings offers both Dark and Light.
2. **Given** either theme, **When** high contrast is toggled, **Then** the Settings panel remains distinguishable from its surroundings without relying on shadows, and text, controls, focus, and essential playfield elements meet FR-003.
3. **Given** Light and high contrast were selected in Settings during a run, **When** the player returns to Pause, resumes, and later reopens the game in the same browser, **Then** the settings apply on all views and persist without resetting the paused run or saved records.

---

### User Story 2 - Trust Obstacle Contact and Follow the Ball (Priority: P1)

A player can tell the low and tall obstacles apart, see whether the ball clears them, and follow the trail as the ball takes off and lands.

**Why this priority**: A run should end for visible contact, not for passing through seemingly empty space.

**Independent Test**: At ordinary and maximum speeds, stage both obstacle types around the track and compare a clear miss, exact tangency, visible overlap, and a direct hit. Observe one full jump with and without reduced motion.

**Acceptance Scenarios**:

1. **Given** either obstacle on the track, **When** the player approaches it, **Then** its solid silhouette visibly sits on the ring and differs from the other obstacle by shape, not just color.
2. **Given** a ball approaching either obstacle, **When** their solid silhouettes overlap beyond the FR-006 tolerance, **Then** the run ends; a graze within tolerance or a miss does not end it. The intended short jump still clears the low obstacle and the intended maximum jump still clears the tall one.
3. **Given** a run at the highest tier, **When** the ball crosses an obstacle's position between two displayed moments, **Then** confirmed overlap beyond the FR-006 tolerance still ends the run, and a clean jump still clears.
4. **Given** a jump in progress, **When** the player watches takeoff, flight, and landing, **Then** the animated trail follows the recent visible path of the ball rather than sliding along the track; reduced motion suppresses the trail without changing the jump or collision result.

---

### User Story 3 - Play With Fewer On-Screen Controls (Priority: P2)

A player jumps directly on the playfield or with Space, uses familiar icons for game controls, and reads the current score as a statistic rather than mistaking it for a button.

**Why this priority**: The game should make room for the playfield while keeping essential inputs discoverable and accessible.

**Independent Test**: On a phone and desktop, start, jump, pause, open Settings, return, and resume using touch, mouse, and keyboard where supported. Repeat with a screen reader and request the current score.

**Acceptance Scenarios**:

1. **Given** an active run, **When** the player clicks or presses the playfield, taps or presses it on touch, or presses Space, **Then** that input jumps with the existing short/held behavior, without a separate visible Jump button. The active playfield has an accessible name and jump instructions.
2. **Given** an active or paused run, **When** the player uses the Pause/Play or gear icon, **Then** the control performs its named action without jumping; returning from Settings keeps the run paused until explicit Resume.
3. **Given** a player inspecting the HUD, **When** they read the score or request it through the accessible score readout, **Then** they get the same current total. The visible display is a labelled number with no button styling or click behavior.

---

### User Story 4 - Earn Repeatable Bonuses for Painting the Ring (Priority: P2)

A player paints a continuous neutral track by rolling over it, closes gaps left by jumps on later laps, and earns a larger bonus at higher difficulty tiers.

**Why this priority**: Visible coverage makes progress understandable and rewards surviving long enough to finish the ring, without rewarding unsafe collisions or skipped jumps.

**Independent Test**: Safely jump over an obstacle, return to the resulting gap and roll over it, then finish the ring. Compare completions at different tiers and verify two cycles after reaching tier 5 from tier 1 as described in SC-005.

**Acceptance Scenarios**:

1. **Given** a new run, **When** the ball rolls on the track and then jumps over unpainted track, **Then** only the grounded arc is painted. The airborne gap persists across the lap boundary until covered by grounded travel.
2. **Given** one uncovered arc remains, **When** the ball passes over it airborne or rolls over a previously covered arc, **Then** no bonus is awarded. When safe grounded travel closes the final uncovered arc, the total gains exactly one bonus for the current tier and the painted ring resets.
3. **Given** the player completes two paint cycles in one run, **When** the second completes at a higher tier, **Then** the second bonus is larger, both bonuses count toward the final score, and neither bonus changes when difficulty advances.
4. **Given** a partially painted ring, **When** the player pauses, changes appearance, rotates the device, or uses Resume Assistance, **Then** those actions do not add or clear coverage. Restart starts with an empty ring and a score of zero.

### Edge Cases

- Check both obstacles at takeoff, apex, and landing, and across the ring's wrap point. Decorative highlights, the trail, and track markings are not part of either collision shape.
- A gameplay press interrupted by pause, leaving the view, or touch cancellation cannot stay held or produce a delayed jump on return. Space activates a focused button rather than also jumping.
- Opening Settings from Ready does not start a run. Opening from Active pauses first. Keyboard focus moves to the destination heading on entry to Pause, Settings, or Results; Back from Settings restores focus to the originating or equivalent gear.
- A jump over already painted track does not erase it. Crossing the lap boundary does not reset progress. Finishing a ring while rolling allows subsequent travel to start the next cycle without waiting for another lap.
- If fatal contact and last-arc completion are simultaneous or their order cannot be distinguished at the FR-012 time resolution, the collision takes precedence. Bonuses already earned stay in the final score.
- Pause, backgrounding, and the extra unscored approach granted by Resume Assistance do not add paint or award a bonus. Resuming a paused midair jump does not paint until grounded travel resumes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The game MUST provide Dark and Light themes in Settings, default to Dark for players with no saved theme, apply the selected palette across all game views, and remember it in the same browser. High Contrast MUST be a separate, independently saved preference and MUST work with both themes.
- **FR-002**: The Settings panel MUST have a persistent outline or distinct surface boundary against its surroundings in all four theme/contrast combinations, including when shadows are absent.
- **FR-003**: Across all four appearance combinations, text MUST meet at least 4.5:1 contrast against its background; focus indicators, control icons, the Settings boundary, and essential playfield edges MUST meet at least 3:1 against adjacent surfaces. In High Contrast, primary text (score, headings, and control labels) MUST meet at least 7:1. Obstacle identity and painted/unpainted progress MUST also be distinguishable without hue.
- **FR-004**: With standard motion, the game MUST display a fading trail behind the ball along its recent visible path, including the arc of takeoff and landing. The trail MUST freeze on pause if visible, clear on restart, have no effect on gameplay, and be suppressed when Reduced Motion is enabled.
- **FR-005**: The game MUST render existing low and tall obstacles as distinct, track-anchored solid silhouettes, distinguishable by shape under grayscale. Decorative elements MUST be visually subordinate to those silhouettes.
- **FR-006**: The game MUST end a run at the first confirmed overlap of the solid ball and obstacle silhouettes beyond a tolerance of one millionth of the track radius, including between displayed moments. Overlap exactly at or below tolerance, tangency, separated silhouettes, decorative-only overlap, and unresolved numerical uncertainty MUST NOT end the run. The tolerance MUST NOT vary with viewport size or refresh rate. The existing bounded jump inputs and intended short/maximum clearances MUST remain.
- **FR-007**: On the Active playfield, the game MUST accept mouse press/release, touch press/release, and Space for the existing short and held jump behavior. It MUST NOT display a standalone Jump button. The playfield MUST remain keyboard and screen-reader operable, with discoverable jump instructions. Non-gameplay controls and interrupted inputs MUST NOT trigger jumps.
- **FR-008**: Pause, Resume, and Settings MUST use recognizable Pause, Play, and gear icons with corresponding accessible names, visible keyboard focus, and touch targets at least 44 by 44 viewport pixels. Existing freeze, explicit resume, and view focus transitions MUST remain intact.
- **FR-009**: The HUD MUST show the current total as a compact, noninteractive labelled statistic. The game MUST retain an on-demand accessible score readout without announcing every score increment.
- **FR-010**: The track MUST appear as one continuous neutral gray ring for unpainted coverage. Safe grounded travel MUST paint each newly traversed arc in the current cycle. Airborne travel MUST neither paint uncovered arcs nor erase paint. Coverage MUST persist across lap boundaries, and completion MUST be possible repeatedly through safe play, including at the highest tier. A change in luminance, pattern, or another non-hue cue MUST distinguish covered and uncovered track; a labelled coverage percentage MUST be accessible without announcing every update.
- **FR-011**: On fully covering the ring, subject to the collision precedence rule in **FR-012**, the game MUST add one bonus to the current total and final score, briefly acknowledge it visually and nonvisually, and reset all paint for a new cycle in the same run. The bonus MUST be 10, 20, 30, 40, or 50 points for completion in tiers 1 through 5, respectively. Repeated traversal of already painted track MUST NOT earn another bonus before a new cycle completes.
- **FR-012**: Paused or backgrounded runs and extra time granted by Resume Assistance MUST NOT create coverage or bonus points. Restart MUST clear current-run paint and bonuses without clearing saved settings or records. When a fatal collision is confirmed, narrow its possible time to an interval at most 0.01 ms wide. Award the pending bonus only if the last arc was completed strictly before the earliest possible collision time. Completion at either boundary, within the interval, or after it MUST NOT award a bonus. Prior bonuses MUST stay in the final score. This rule MUST NOT turn unconfirmed overlap into a collision under FR-006.
- **FR-013**: Existing survival scoring and tier progression MUST remain unchanged; paint bonuses count toward the displayed and final total and local leaderboard qualification, but MUST NOT advance difficulty. Difficulty MUST still stop at tier 5, with no speed or obstacle challenge increases beyond it.
- **FR-014**: Ready and Active MUST show the full ring, score, and essential controls without clipping, overlap, or page-level scrolling at the supported phone portrait, phone landscape, and desktop sizes. Existing observable obstacle timing cues and screen-reader access to gameplay, results, and records MUST remain available.

### Key Entities *(include if feature involves data)*

- **Appearance Preferences**: Locally remembered theme, high-contrast setting, and existing reduced-motion preference.
- **Obstacle**: A low or tall hazard with a visible solid silhouette, an approach cue, and a contact outcome.
- **Paint Cycle**: Grounded coverage of the ring within a single run, from an empty ring to a full ring that earns one bonus.
- **Run Score**: Survival points plus earned paint bonuses; a completed run's total is used for local records.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At 390 x 844, 844 x 390, and 1440 x 900 viewport pixels, all four appearance combinations meet FR-003 in Settings and gameplay; Ready and Active have no clipped or overlapping essential content or page-level scroll. Theme and contrast each survive a reload.
- **SC-002**: For both obstacle types, at four cardinal positions plus a crossing of the ring's wrap point, at normal and tier-5 speeds, direct hits and confirmed shallow overlaps beyond tolerance end the run, including cases with clear displayed endpoints. Tangency, small gaps and overlap at or below tolerance do not end it. Replaying the same trajectory with different update partitions gives the same outcome. The recommended short and maximum jumps still clear the corresponding obstacle.
- **SC-003**: In a complete jump sequence, the trail follows the ball through takeoff, apex, and landing at phone and desktop sizes; when reduced motion is enabled it is absent and the same jump clears or collides identically.
- **SC-004**: A participant passes the first-use check by finding Settings, identifying the score as informational, and pausing and resuming within 30 seconds without prompting. At least four of the five participants MUST pass, and at least two of those who pass MUST be participants with low vision. Separate checks confirm all three jump inputs, no jump from navigation, and named controls, obstacle warnings, score, and completion feedback with a screen reader.
- **SC-005**: A safe jump leaves a visible gap that survives a lap boundary; grounded revisits can close it. At each of the five tiers a complete cycle awards exactly the specified bonus, clears coverage once, and permits another cycle. In one run starting at tier 1, reach tier 5 through normal survival scoring and then complete two paint cycles without colliding, forcing the tier, or injecting paint. Continued play never increases difficulty beyond tier 5.
- **SC-006**: Verify pause, backgrounding, Settings, assisted resume and restart produce no unintended paint gains, bonuses or resets. For a confirmed fatal collision, check completion strictly before, exactly simultaneous with, and after the collision, plus completion within the final timing interval when order remains unresolved. Only completion strictly before the interval earns a bonus, with the same result under different update partitions. The final score and qualifying record retain previously earned bonuses.

## Assumptions

- The screenshots guide the compact score display, familiar icons, and circular composition; exact palettes, artwork, and a separate progress bar are not prescribed.
- Only grounded travel paints the track, as confirmed by the player. Gaps remain available for later laps, and the ring need not be completed within a single lap.
- The new bonus schedule affects rewards and records only. The existing two obstacle patterns, five-tier progression, survival points, jump limits, and local Top 10 behavior are retained. The visible-contact rule intentionally supersedes the earlier requirement to leave collision thresholds unchanged; other movement and balance changes are out of scope.
- The separate visible Jump button and button-like score presentation are intentionally replaced. Accessible jump and on-demand score access are retained; Ready and Results keep their existing Start and Restart actions.
- This feature depends on the existing endless run and its Pause, Settings, accessibility, and local records flows. No campaign, account, remote synchronization, or language selector is included.
