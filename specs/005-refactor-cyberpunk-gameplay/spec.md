# Feature Specification: Refactor Cyberpunk Gameplay

**Feature Branch**: `main` (unchanged; no branch hook configured)

**Created**: 2026-11-29

**Status**: Draft

**Input**: Reorganize the whole project for reuse beyond Endless; introduce distinct ground and oncoming air obstacles with fair combinations; add an accessible difficulty profile, optional center notices and a Rules view; make the ball feel like it rolls and improve Light readability.

## Clarifications

### Session 2026-11-29

- Q: Can Simplified warn about a no-action encounter before the previous encounter has cleared? → A: No. Every warning follows clearance and the landing of any recommended jump; both Mid and High Aircraft still need at least 1,500 ms of notice before angular passage begins.
- Q: When may Resume Assistance renew an approach, and what may move during the added time? → A: It may renew the next warned timed encounter while the player is grounded and neutral before acting, provided it can preserve other warned approaches. The player and aircraft then move normally; only active time advances until the fresh window opens. Otherwise use ordinary Resume.
- Q: How is a saved record associated with its difficulty? → A: By the board's storage key and the completed attempt's captured profile, not by a category field on each stored row.
- Q: How are tier stability and ordinary paint progression verified? → A: Check complete laps contained in a single tier and three further laps at the ceiling; separately verify two paint cycles after reaching Standard tier 5 from a normal start.
- Q: What starts a no-action encounter's passage for warning timing? → A: The first angular touch or overlap along the ring between the aircraft and a reference grounded ball, ignoring height and actual player input.
- Q: Which gameplay movement inputs are supported? → A: Jump only, with variable hold duration. Remaining grounded means giving no input. Mid and High Aircraft are both passed from the track; no crouch action or control is in scope.
- Q: What determines the order of first warnings? → A: Jump window opening or no-action angular passage start, earliest first, with ties broken by encounter creation order. Do not offer a schedule if that order and all warning deadlines cannot both be met.
- Q: When does warning lead begin if an update runs late? → A: When the app actually publishes the warning, not at a forecast timestamp or when the screen reader finishes speaking. An update must not use up the promised lead before publication.
- Q: How is stable pacing at the ceiling verified? → A: Check actual visible counts, solids due per rolling lap, and gaps between consecutive encounters against fixed profile-specific fifth-tier bounds, including across lap boundaries.
- Q: Can a long update consume part of a jump window before its opening signal is published? → A: No. Stop at the opening until the app publishes the signal; the full window remains available, including after Resume Assistance.
- Q: Does the tier-5 pacing check start with an empty encounter history? → A: No. Count relevant earlier and already admitted encounters when checking a new admission, without cancelling encounters already promised to the player.
- Q: What happens when two distinct warnings are due in one update? → A: Publish both separately in encounter order, even when on-screen notices are disabled.
- Q: What if Resume Assistance would make the fifth-tier schedule denser despite preserving promised windows? → A: Recheck the affected encounters in ordinary play time and distance before applying assistance; use ordinary Resume if the revised schedule would breach the fifth-tier limits.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read and Clear Cyberpunk Obstacles (Priority: P1)

As a player, I want to recognize each obstacle and overcome combinations by choosing when to jump or stay on the track, not by guessing whether a gap is physically possible.

**Why this priority**: Varied but fair encounters are the main gameplay change.

**Independent Test**: Play each isolated obstacle, then play consecutive and simultaneous ground/air encounters at the fastest permitted pacing.

**Acceptance Scenarios**:

1. **Given** three building heights, **When** I approach each, **Then** I can distinguish their silhouettes without color and clear them with appropriately timed jumps of increasing height.
2. **Given** an approaching Low, Mid, or High Aircraft, **When** I choose the corresponding response, **Then** I can jump over the Low Aircraft or roll normally under Mid and High Aircraft. Their different altitudes change which airborne paths intersect them, not the grounded response.
3. **Given** a low building and a high aircraft occupying the same encounter, **When** I use the safe jump window, **Then** I can clear the building while staying below the aircraft. A pairing with no playable route is never offered.

---

### User Story 2 - Play and Learn Without Relying on Sight (Priority: P1)

As a player using a screen reader, I want readable pacing and a way to learn the obstacle names and controls without having to read the playfield.

**Why this priority**: More obstacle variety must not make nonvisual play impractical.

**Independent Test**: Enable Simplified in Accessibility, open Rules, then play keyboard-only with a screen reader and center notices hidden.

**Acceptance Scenarios**:

1. **Given** a run in Simplified, **When** obstacles approach, **Then** announcements identify them in order, timing signals stay distinct, and I face only one actionable obstacle at a time with a wider response window.
2. **Given** center notices are disabled, **When** the next obstacle approaches, **Then** no notice appears on the playfield but the screen reader still announces the obstacle and timing.
3. **Given** I open Rules from Settings during a paused attempt, **When** I read the obstacle guide and go back, **Then** focus returns to Rules in Settings and my attempt remains paused and unchanged.

---

### User Story 3 - See the Ball Roll and Read the Light Theme (Priority: P2)

As a player, I want visible rolling and acceleration, plus a Light theme in which the ball, track, and main actions remain easy to tell apart.

**Why this priority**: Motion and legibility communicate game state before any control input.

**Independent Test**: Compare rolling at two speeds with and without Reduced Motion, then inspect controls and playfield in both Light variants.

**Acceptance Scenarios**:

1. **Given** standard motion, **When** the ball speeds up, **Then** its surface marking rotates faster in the direction of travel; it freezes on Pause. Reduced Motion removes the decorative rotation while retaining a readable static marking.
2. **Given** either Light variant, **When** I move between gameplay and Settings, **Then** the ball remains distinct from the track and primary action labels are readable on their fills, including while focused.

---

### User Story 4 - Reuse Shared Game Features Without Endless (Priority: P2)

As a maintainer, I want to know what owns each project concern and reuse common game behavior without carrying along Endless rules or screens.

**Why this priority**: The reorganization must reduce coupling, not just rename the catch-all directory.

**Independent Test**: Trace the ownership of shipped components and rules, then exercise shared controls, settings, and playfield behavior with a minimal test consumer that does not load Endless-specific behavior.

**Acceptance Scenarios**:

1. **Given** the reorganized project, **When** I look for a view, shared type, gameplay rule, or local preference, **Then** it has a clear home and no mode folder serves as the general-purpose home for those concerns.
2. **Given** an independent test consumer of the shared features, **When** it uses them without Endless, **Then** it does not depend on Endless progression, scoring, or screens, and no new mode is shipped.

### Edge Cases

- Check contact at the circular seam, on either side of the player, and between displayed frames. A decoration, trail, or tolerant graze is not a solid hit.
- A moving aircraft can change the forecast encounter order before a warning is sent. Once a warning is issued, later spawns and tier transitions must not invalidate its safe window or reverse the warned order.
- A long update must not consume guaranteed warning time before the warning is published. If an uncommitted schedule cannot meet its deadline, defer or reject it instead of recording a warning as if it was published earlier.
- Reject a building/aircraft pairing whose gap only works at a single instant, whose height cannot accommodate the ball, or whose exit makes the next encounter impossible. Do not treat individually clearable obstacles as proof that their combination is clearable.
- Pausing freezes the player, aircraft, and timing. Clear held inputs on pause or focus loss without converting an ineligible pause into an eligible one. Ordinary Resume preserves the frozen approach. A grounded aircraft pass must not acquire a timing signal because of Resume Assistance.
- Changing difficulty while paused affects the next new attempt only. Changing notice visibility does not affect the current attempt, accessibility output, or timing.
- On a narrow landscape phone or with Reduced Motion, neither the visual effects nor the optional notice can cover the controls, aircraft, or ball.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Reorganize the project by ownership across gameplay rules, mode-specific behavior, presentation, input, settings, and local records. The whole project MUST be reviewed; documents, assets, and tests MUST remain discoverable alongside their responsibilities or in clearly named dedicated areas. Do not replace `endless-run` with another catch-all for common functionality.
- **FR-002**: Components, gameplay rules, and reusable type declarations MUST have separate, discoverable homes. Named component props and shared gameplay or settings types MUST not be declared inside component definitions or their view files; type definitions MUST not depend on rendered components. Shared controls, playfield and ball behavior, collision primitives, preferences, and accessibility presentation MUST be usable without Endless. Endless retains ownership of its own progression, scoring rules, and screen flow. An independent test consumer is in scope; shipping a second mode is not.
- **FR-003**: The obstacle catalog MUST contain three ground classes, provisionally named **Kiosk**, **Tower**, and **Spire**, and one aircraft family with three track-relative height variants: **Low Aircraft**, **Mid Aircraft**, and **High Aircraft**. Each building MUST start at the inner edge of the ring and have a distinct outline and height, not just a recolored version of another building. Aircraft MUST have a recognizable detached silhouette and readable altitude relative to the track. Use original cyberpunk-inspired styling; decorative details do not count as solid.
- **FR-004**: Jump MUST be the only player-controlled movement action. A short, intermediate, and maximum-height jump MUST respectively clear the three buildings when timed as described in Rules. Low Aircraft MUST be jumpable; Mid and High Aircraft MUST both be safely passable by the ordinary grounded ball without input. Their different heights MUST yield distinct airborne clearance: at least one matched jump approach that hits Mid Aircraft MUST pass below High Aircraft. Jump MUST work by keyboard, mouse, and touch; navigating other controls MUST NOT trigger a jump.
- **FR-005**: An aircraft MUST travel along the ring against the player's direction whenever the run is active. Standard MUST use two distinct nonzero speeds relative to the track, capped at 0.10 turns per second. Aircraft MUST never reverse, advance during Pause, or change speed mid-encounter. Simplified MUST use only the slower speed. Contact MUST match the visible solid outlines at all supported viewports, including moving-obstacle contact or a seam crossing between displayed moments.
- **FR-006**: Standard MUST support consecutive mixed encounters and simultaneous ground/air passage with at least one supported low-building/high-aircraft pairing. Every offered pattern, including its transitions to and from other patterns, MUST have a route through using only supported inputs, reachable from a safe exit of the preceding encounter. For every newly required timed action on that route, all starts in a continuous interval of at least **100 ms** MUST work with the recommended input. A warning MUST be issued no later than interval opening and at least **200 ms** before the latest safe start. All warning leads in both profiles are measured from actual app publication; a long update MUST NOT consume guaranteed lead before publication. Do not offer a pattern if it cannot meet the full route, window, and warning guarantees at its current pacing.
- **FR-007**: Standard MUST retain five survival-based difficulty tiers, a player speed cap of **0.32 turns per second**, and visible counts capped at **1, 2, 2, 3, 3** across those tiers. Only buildings are offered in tier 1. Later tiers MUST mix jump and grounded-passage challenges over time, including aircraft and compound encounters by tier 5, with at most two obstacles requiring passage in one simultaneous encounter. Once tier 5 is reached, visible density, speed, and spacing MUST not further intensify.
- **FR-008**: Accessibility settings MUST offer **Standard** (default) and **Simplified**. Simplified MUST use isolated encounters with no overlapping response demands, a player speed capped at **0.23 turns per second**, and all six obstacle variants introduced as the run progresses. Each required jump MUST have a safe start interval of at least **500 ms**; warn at least **1,500 ms** before it opens. Every subsequent warning, including for Mid and High Aircraft, MUST wait until the previous encounter has cleared and any jump taken as its recommended response has landed. Space certified encounters to meet both clearance and warning lead. For a no-action encounter, warnings MUST precede the start of **angular passage** by at least **200 ms** in Standard and **1,500 ms** in Simplified. Angular passage starts when the angular spans of a reference grounded ball and the aircraft first touch or overlap on the ring, ignoring radial clearance and actual player input. This reference does not imply a collision or an action cue. Simplified MUST not grow harder after tier 5.
- **FR-009**: Selected difficulty MUST persist locally, apply at the next new attempt, and be shown in Ready and Results. Simplified MUST keep a separate local records category. Existing records remain Standard, and changing difficulty must not move or discard records, change the current attempt, or mix rankings.
- **FR-010**: Accessibility settings MUST offer a persistent **On-screen obstacle notices** toggle, enabled by default. Visible center notices and spoken obstacle announcements MUST use the obstacle names without instructions such as “tap,” “press,” or “hold.” A compound encounter MUST identify both obstacles in the same warning. First warnings for distinct encounters MUST follow the time of jump-window opening or, when no action is required, the start of angular passage, earliest first. Break ties by encounter creation order. If that order and every warning deadline cannot both be met, defer or reject the uncommitted schedule; do not sort by deadline instead. A renewed warning under FR-015 does not change the order of first warnings. A separate, accessible timing signal without an input instruction MUST identify the opening of a required response window; a no-action encounter does not trigger a response signal. The visual toggle MUST NOT suppress nonvisual announcements, change cue timing, or affect difficulty.
  - Every timed approach, including a renewed approach, MUST retain its full safe window after the app publishes the opening signal. Active time MUST NOT pass the opening before publication. If multiple distinct warnings are due together, publish each separately in encounter order without losing any nonvisual warning when on-screen notices are disabled.
- **FR-011**: Settings MUST include a separate **Rules** view explaining the controls, all six named variants and their recommended responses, how to read a compound warning, what the timing signal means, and how Standard and Simplified differ. It MUST be fully readable with keyboard and screen reader, and usable in phone portrait and landscape. Returning MUST restore Settings focus and preserve the underlying Ready or Paused state without resuming play.
- **FR-012**: The ball MUST have a visible asymmetric surface marking. With standard motion its rotation MUST follow travel direction and increase in rate as the ball moves faster. Pause MUST freeze the marking and trail; restart resets them. Reduced Motion MUST remove continuous decorative rotation, trail, and speed-linked animation without removing the static marking or changing any gameplay outcome.
- **FR-013**: Improve both Light palettes using a coordinated light surface, distinct ball, and clearly readable primary action fills and labels. Choose label color by contrast, not by assuming white or black is always correct. In all four theme/contrast combinations, preserve at least **4.5:1** for text, **7:1** for primary text in High Contrast, and **3:1** for focus, control and essential playfield boundaries against their actual adjacent surfaces. This includes both painted and unpainted track, the ball on track and during jumps, and every hazard variant. Essential distinctions MUST remain recognizable without hue.
- **FR-014**: Preserve the responsive layout and input conventions from [Refine Gameplay Presentation](../004-refine-gameplay-presentation/spec.md) except for the explicitly replaced obstacles, pacing, and warnings. Test the full ring at **390 x 844**, **844 x 390**, and **1440 x 900**; new essential controls MUST have accessible names, visible unobscured focus, and at least **44 x 44** viewport-pixel targets. A resize MUST NOT change the encounter, window, or contact result. The practice of showing no Track coverage on Pause remains unchanged.
- **FR-015**: Preserve explicit Resume, the score and paint lifecycle, the local recovery of existing settings and records, and safe grounded paint and collision precedence from [Refine Circular Gameplay](../003-refine-circular-gameplay/spec.md) and [Refine Gameplay Presentation](../004-refine-gameplay-presentation/spec.md). Resume Assistance is eligible only for the next already-warned encounter requiring a jump, while the player is grounded, has no held input, and has not jumped for that approach, no later than its last safe start. Resume Assistance MUST renew that encounter with the same identity, a fresh warning meeting the profile lead, the full safe window, and exactly one timing signal at its opening. It MUST NOT change other already-warned encounters or their promised order or windows. In the added approach, the player and aircraft move at their normal current rates and buildings remain stationary; active time advances but score, coverage, difficulty and ordinary travel do not, until the renewed window opens. If no valid renewal meets these rules, use the ordinary Resume countdown and preserve the frozen approach. Standard MUST still permit completing two paint cycles after reaching tier 5 through ordinary play.

  - Before applying Resume Assistance, verify that the affected fifth-tier rolling density and encounter spacing remain valid in ordinary play time and distance, excluding the added approach. If they do not, use ordinary Resume without changing the existing schedule.

### Key Entities *(include if feature involves data)*

- **Obstacle Variant**: A named building height or aircraft altitude, with a solid outline, motion relative to the track, and a recommended player response.
- **Encounter**: One or two obstacles encountered together, their warning and safe response intervals, and transitions to neighboring encounters; renewed approaches retain the same identity.
- **Difficulty Profile**: Standard or Simplified, determining eligible encounters, pacing, and records category for an attempt.
- **Accessibility Preferences**: Saved difficulty, optional center notices, contrast, and Reduced Motion settings. The Rules view explains their player-facing effects.
- **Run Record**: A locally saved result belonging to the board selected by the completed attempt's captured profile. The board identity distinguishes the categories; individual stored records do not carry a difficulty field. Existing records belong to Standard.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every shipped source area has one documented owner. An independent test consumer uses the shared controls, playfield, and preferences without loading Endless scoring, progression, or screens. The existing game remains the only shipped mode.
- **SC-002**: At ordinary and maximum permitted pacing, verify all six variants in isolation and the allowed patterns and their transitions, including each order of building and aircraft and at least one simultaneous low-building/high-aircraft pass. Check both endpoints of each advertised start interval and verify the full continuous interval meets the profile thresholds. Demonstrate rejection of a too-small gap and a feasible pair whose exit cannot reach the next window. Verify warning order when deadline order differs, and measure the remaining lead from actual publication after a long update. Replaying a between-frame hit or seam crossing at different update cadences yields the same contact outcome for the same active trajectory.
  - In both profiles, exercise an update that would otherwise cross both ends of a jump window. Verify publication at the opening with the entire window still available, for an ordinary approach and again after Resume Assistance.
- **SC-003**: Play at least one 360-degree lap completed entirely within each Standard tier and each Simplified endpoint tier. Observe no Standard cap violation and no concurrent response demands in Simplified. For each profile, fix fifth-tier bounds before replay: player speed, visible-solid cap, maximum number of obstacle solids due in any rolling 360 degrees, and minimum ordinary time between consecutive encounters (using the FR-010 encounter times). Over the first full fifth-tier lap and three additional full laps, verify actual speed, visible counts, rolling counts, and encounter gaps against the same bounds, including across lap joins. Count both solids in a compound; do not count assisted repeats as new encounters. In a separate replay, reach Standard tier 5 from an ordinary start and earn two full paint bonuses without injecting progress.
  - At the tier 4 → 5 transition in both profiles, verify that new admissions respect the fifth-tier bounds using relevant prior and already admitted encounters as context. Defer or reject a conflicting new encounter without cancelling or changing already promised encounters.
- **SC-004**: In a keyboard-only screen-reader session with the playfield hidden, a player using Rules can clear each of the six isolated Simplified variants on a guided replay without a visual prompt. Verify the Mid and High Aircraft warnings follow prior clearance and any recommended jump's landing and lead angular passage by at least 1,500 ms; verify the 200 ms Standard lead and the same timing rule across the ring seam in both profiles. Neither isolated grounded pass emits an action cue. For the same eligible encounter, pause after each timing signal but before acting and successfully renew twice; verify unchanged identity, neighbor order and ordinary progress, the full window, and one fresh warning and timing signal per renewal. Separately verify ordinary Resume when no valid renewal is possible. Turning off visual notices produces zero center notices and no missing spoken cue. Confirm saved preferences, the difficulty boundary between attempts, and separate rankings after reload.
  - In a browser, observe two separate, ordered publications to the app's accessibility output for two Standard warnings due in the same update, with on-screen notices both enabled and disabled. This checks app delivery separately from actual screen-reader speech.
  - In both profiles, test a fifth-tier renewal that preserves promised order and unaffected windows but would shorten an ordinary-time gap below its minimum. Verify ordinary Resume with the original schedule unchanged.
- **SC-005**: At all three reference sizes, verify no essential HUD or playfield clipping, overlap, or page-level scrolling in Ready and Active, and verify all new controls are reachable, visibly focused, and meet the target-size minimum. In all four palettes, verify the FR-013 ratios on adjacent surfaces. In an unlabeled old/new comparison, at least four of five participants prefer the revised Light palette for reading the primary actions and locating the ball in both Light variants.
- **SC-006**: At phone and desktop sizes, compare standard motion at two steady speeds: faster travel produces more visible rotations over equal time, Pause shows no rotation, and Reduced Motion shows none while preserving the same contact result. Returning from Rules keeps the same paused position, score, and coverage and restores the Rules control's focus.

## Assumptions

- Use the dinosaur runner as a reference for the mix of responses, not as a source of assets or a reason to change to a linear track. The working art direction is a restrained cyberpunk city: small infrastructure, a mid-height tower, a distinctive spire, and oncoming aircraft at different altitudes. Final artwork and exact physics tuning belong in planning and validation.
- The circular track, ball travel direction, English interface, local-only data, and single shipped Endless mode stay in scope. No campaign, mode selector, accounts, remote scores, or replacement rendering technology is requested.
- Simplified is a difficulty setting, not a way to turn off collisions. Its slower isolated encounters preserve the same obstacle names, responses, and Rules as Standard.
- The new obstacle, scheduling, and warning contracts supersede the corresponding legacy details of feature 004. Its receipt of manual acceptance is not assumed; shared regressions and physical-device, screen-reader, and participant evidence must be verified for this feature.
