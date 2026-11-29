# Feature Specification: Refine Gameplay Presentation

**Feature Branch**: `not-created (no branch hook configured)`

**Created**: 2026-11-28

**Status**: Draft

**Input**: Fix the perimeter outline that covers the live interface and the spacing in the header and Pause panel. Center the score and omit Track coverage from Pause. Smooth the ball trail, redesign both Light palettes, improve obstacle readability in Dark, and adapt the playfield proportions for phones. Move track-bound obstacles to the inner edge of the ring, make jumps less floaty while raising the maximum held jump, and introduce denser, varied obstacle sequences with a bird-like obstacle to pass underneath. The supplied screenshots illustrate the live outline and Pause layout issues.

## Clarifications

### Session 2026-11-29

- Q: Which collision time controls the pending paint bonus when several contacts are confirmed? → A: Use the earliest possible time across all confirmed contacts, not just the obstacle with the earliest confirmed time.
- Q: How long must a safe jump start window remain open? → A: At least 100 ms continuously for the recommended input, including mixed sequences at maximum speed.
- Q: Does extra travel from Resume Assistance count toward a lap or a new encounter? → A: No. Exclude the added travel from lap progress and count the renewed encounter only once; repeating assistance preserves encounter order.
- Q: Which appearance combinations must participants check in grayscale? → A: Standard Light, Light with High Contrast, standard Dark, and Dark with High Contrast.
- Q: Do short and held jumps count as different responses when checking consecutive obstacles? → A: No. Both belong to the jump-over response family; low, tall, low is three successive jump-over challenges.
- Q: Does Resume Assistance repeat the jump timing cue if it already fired before the pause? → A: Yes. Emit it once at the opening of each renewed safe start window, without counting the barrier as a new encounter.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read and Control the Game on Any Screen (Priority: P1)

A player can scan the score and controls, follow the ball on a phone, and pause and resume without the game outline or layout obscuring anything.

**Why this priority**: A readable playfield and reachable controls are prerequisites for playing on a phone and for understanding what is happening at speed.

**Independent Test**: Start, jump, pause, open Settings and return, then resume on phone portrait, phone landscape, and desktop. Repeat jump and navigation with Space, mouse, and touch as applicable.

**Acceptance Scenarios**:

1. **Given** an active run, **When** the player jumps repeatedly or moves focus between the playfield and controls, **Then** no screen-perimeter outline covers the HUD, and keyboard focus remains visible. The title, mode, score, and controls remain separated, with the score near the horizontal center.
2. **Given** a phone-sized viewport, **When** the player starts or rotates the device, **Then** the playfield makes better use of the available space and keeps the track, ball, and obstacles individually readable. The full playfield and controls remain visible, and orientation alone does not alter the run.
3. **Given** a run with nonzero track coverage, **When** the player pauses, **Then** the heading, message, score, and actions have a clear visual order, Track coverage is absent visually and from the Pause accessibility view, and explicit Resume returns to the same run with coverage intact.

---

### User Story 2 - Choose the Right Response to Each Obstacle (Priority: P1)

A player learns to jump over low and tall barriers and stay grounded under a bird-like hazard. As the run progresses, more than one obstacle can be visible, but each sequence still leaves room to respond.

**Why this priority**: Higher difficulty should demand better timing and recognition, not force a collision or make jumping feel sluggish.

**Independent Test**: Play representative sequences at entry, intermediate, and maximum difficulty. Compare brief and fully held jumps against the pre-feature build, then repeat jump-over and stay-grounded sequences on phone and desktop.

**Acceptance Scenarios**:

1. **Given** a low or tall barrier, **When** the player approaches it at any point around the ring, **Then** its solid base starts at the inner edge and extends inward. A well-timed brief jump clears the low barrier; a well-timed maximum held jump clears the tall barrier.
2. **Given** a correctly spaced mixed sequence, **When** the player jumps over a track-bound barrier and stays grounded under a bird, **Then** both clearances are possible in the same sequence. An intentionally mistimed jump into the bird's solid silhouette ends the run; grounded passage does not.
3. **Given** continued survival through the five difficulty tiers, **When** the player observes at least one full lap at each tier, **Then** the maximum visible obstacle count reaches the progression targets, mixed responses recur, and difficulty stops increasing at tier 5.
4. **Given** the same jump approach in the previous and revised builds, **When** the player performs a maximum hold, **Then** the new jump reaches higher, descends faster from a comparable height, and lands no later overall.

---

### User Story 3 - See the Ball and Hazards Clearly (Priority: P2)

A player can use either Light variant without bright surfaces blending together, recognize hazards in Dark, and follow a smoother trail without mistaking it for a hazard.

**Why this priority**: The ball, track, progress, and obstacle types need to be distinguishable at a glance, regardless of theme, contrast, or motion preference.

**Independent Test**: Compare all four theme and contrast combinations in Settings and gameplay, including in grayscale. Watch a complete jump on phone and desktop with Reduced Motion off and on.

**Acceptance Scenarios**:

1. **Given** standard Light or high-contrast Light, **When** the player opens Pause or Settings and returns to a run, **Then** the light palette separates the surfaces and essential objects without depending on hue alone, and the high-contrast option provides measurably stronger text contrast.
2. **Given** Dark with either contrast setting, **When** any obstacle is shown against the playfield, painted track, or unpainted track as applicable, **Then** the solid shape remains visible and the required response is distinguishable by shape and position.
3. **Given** standard motion and an active jump, **When** the ball takes off, reaches its apex, and lands, **Then** the trail stays behind the ball, follows that path continuously, and fades without visible jumps in position or flickering. Reduced Motion removes the trail without changing the outcome of the same jump.

### Edge Cases

- Check keyboard focus, touch taps, and held mouse presses during repeated jumps and while toggling Pause or Settings. Controls must not also trigger a jump.
- Rotating or resizing during a jump or with multiple obstacles visible must not move hazards relative to the ball in game terms, lose earned score or coverage, or create a viewport-dependent hit.
- Check outward-facing screen positions and the ring's wrap point for both ground and bird hazards. A graze, a clean pass, or overlap with the trail or a decorative boundary alone is not a collision.
- Check transitions at tier boundaries, including a previous-tier obstacle still visible; the new cap still applies and already-visible obstacles must not pop out just because a tier changed.
- When two confirmed collision time ranges overlap, check a paint completion between their earliest possible times. It must not earn a bonus. Repeated Resume Assistance on the same barrier must not count as another encounter or add lap progress.
- Pausing mid-jump freezes the run and its visible trail. Settings changes apply without advancing play. Restart clears the current run's trail and coverage without changing locally saved preferences or records.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The perimeter decoration or playfield focus treatment MUST NOT overlap or obscure any HUD content or control in Ready or Active. The playfield and navigation controls MUST retain an unobscured, visible keyboard focus indication. Jumping with touch or mouse MUST NOT leave a persistent screen-perimeter highlight.
- **FR-002**: The header MUST group the game title and mode together, display the labelled noninteractive score within 5% of the header width from its horizontal center, and leave the controls in a separate group. In Ready and Active, distinct header groups MUST have at least 8 viewport pixels of clear separation and remain clear of the playfield. Pause, Resume, and Settings MUST retain accessible names and touch targets of at least 44 by 44 viewport pixels.
- **FR-003**: Pause MUST display a heading, status message, score, and actions in that reading order, with at least 8 viewport pixels of vertical separation between successive groups and at least 16 viewport pixels of panel inset. Pause MUST NOT show or expose a Track coverage readout. Coverage MUST remain available in Active and unchanged on pause or return from Settings.
- **FR-004**: On both supported phone orientations, the track MUST be at least 12 viewport pixels thick, the ball at least 14 viewport pixels in diameter, and each solid obstacle at least 12 viewport pixels wide along the ring at its widest point. Relative to the viewport's shorter dimension, the ball and each obstacle MUST be proportionally larger on phone than on desktop. Phone layout MUST reflow the HUD around the full playfield with those size minimums, rather than uniformly shrinking the desktop presentation. The visible ball, entire ring, and hazard silhouettes MUST fit without clipping, HUD overlap, or page-level scrolling in Ready and Active. Viewport changes MUST preserve gameplay positions, timing, and outcomes.
- **FR-005**: Standard Light and high-contrast Light MUST use a light background, a distinct foreground surface for Pause and Settings, and a consistent set of cues for the ball, hazards, and track progress. In all four appearance combinations, text MUST meet 4.5:1 contrast against its background; focus indicators, control icons, panel boundaries, and essential playfield boundaries MUST meet 3:1 against adjacent surfaces, including where hazards appear on painted or unpainted track. In High Contrast, primary text (headings, score, and control labels) MUST meet 7:1; in Light, its contrast MUST be greater than for the same text in standard Light. Obstacle identity and track progress MUST remain distinguishable without hue. Existing appearance preferences MUST remain independently selectable and persist locally.
- **FR-006**: With standard motion, the trail MUST follow the recent visible ball path along the track and through takeoff, apex, and landing. It MUST fade toward its tail, with no gaps or backward snaps during steady play. It MUST freeze on Pause, reset on restart, disappear under Reduced Motion, and never affect collisions, coverage, or timing.
- **FR-007**: The existing low and tall barriers MUST start at the inner edge of the ring and extend toward its center, with distinct solid silhouettes. Each tier that uses a bird-like obstacle MUST present it detached inward from the ring with space for the grounded ball to pass. Each response type MUST be recognizable by shape and track-relative position, including in grayscale.
- **FR-008**: The ball MUST descend more quickly from a comparable height while reaching a higher apex at maximum hold, without lengthening the maximum jump's overall airtime (see SC-003). Jump height MUST remain bounded, and releasing earlier MUST still allow a lower jump. At every tier, a well-timed brief jump MUST clear the low barrier and a well-timed maximum hold MUST clear the tall barrier. Mouse and touch press/release and Space MUST continue to support both jump lengths.
- **FR-009**: Solid ball and obstacle silhouettes MUST agree with contact outcomes for all three types, including contact between displayed moments. Only confirmed overlap deeper than one millionth of the track radius ends a run. At or below that tolerance, a miss, a graze, a visual decoration, or uncertain contact MUST NOT end the run. The same trajectory MUST have the same outcome on phone and desktop.
- **FR-010**: Progression MUST permit and show concurrent visible hazards with maximum simultaneous counts of 1, 2, 2, 3, and 3 at tiers 1 through 5 respectively. Tier 1 MUST use low and tall barriers only. From tier 2 onward, every rolling 360 degrees of ordinary travel within one tier MUST offer both jump-over and stay-grounded challenges, and no more than two successive obstacles may belong to the same response family. Low and tall barriers both belong to jump-over; a bird belongs to stay-grounded. Extra travel granted by Resume Assistance does not count toward those 360 degrees. A renewed approach is the same encounter and does not count again in the sequence. The speed ceiling and the five existing survival-based tiers MUST remain unchanged; no speed, density, or spacing escalation may occur after reaching tier 5.
- **FR-011**: Every offered sequence MUST provide a safe sequence of the existing actions and a continuous start window of at least 100 ms for each required jump using its recommended input. All starts within that window MUST allow safe passage in the sequence, including both tall-barrier-to-bird and bird-to-tall-barrier at maximum speed. The first warning MUST be issued no later than the opening of the window and at least 200 ms before its latest safe start. Visual and existing nonvisual warnings MUST identify the next required response in encounter order, even when several obstacles are visible. Resume Assistance MUST renew the same eligible barrier approach with a fresh warning and full window, without reordering pending encounters or changing score, difficulty, or coverage, even when used repeatedly. The jump timing cue MUST fire once when each renewed window opens, even if it already fired before the pause. Resume Assistance MUST NOT require a jump for a bird.
- **FR-012**: The feature MUST preserve existing pause, explicit resume, keyboard and screen-reader access, and local score and settings behavior. Only safe grounded movement MUST paint the ring. Coverage bonus amounts, collision precedence, and repeatability MUST remain as specified in [Refine Circular Gameplay](../003-refine-circular-gameplay/spec.md). When several hazards have confirmed fatal contact, the pending bonus MUST be awarded only if the ring was completed strictly before the earliest possible contact time across all those hazards, even if a different hazard has the earliest confirmed contact time. The denser top-tier patterns MUST still permit completing two paint cycles after reaching tier 5 through ordinary play.

### Key Entities *(include if feature involves data)*

- **Obstacle**: A low barrier, tall barrier, or bird-like hazard, with a solid shape, track-relative placement, and expected player response.
- **Encounter Sequence**: Ordered obstacles sharing the playfield, with visual and nonvisual warnings and enough time to respond.
- **Difficulty Tier**: One of five survival-based stages that determine pace and how many visible obstacles the player may face.
- **Appearance Preferences**: Locally remembered theme, contrast, and motion settings.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At 390 x 844, 844 x 390, and 1440 x 900 viewport pixels, verify all header, focus, touch-target, and Pause spacing rules and zero overlaps or clipping during Ready, Active, Pause, and return from Settings. Check that the coverage readout is absent visually and from the Pause accessibility view but returns with the same value before gameplay advances. At both phone sizes verify the object size and proportion thresholds in FR-004 and that a mid-jump rotation does not change the result of the same input sequence.
- **SC-002**: At all three reference sizes, all four appearance combinations meet every contrast threshold in FR-005, including the three hazard silhouettes against their actual adjacent surfaces. In the separate grayscale check on phone, at least four of five participants, including at least two participants with low vision, correctly identify the ball, painted versus unpainted track, and the required response to each hazard in all four combinations: standard Light, Light with High Contrast, standard Dark, and Dark with High Contrast. At least four of five rate the revised Light palette easier to read than the baseline in both contrast settings in a side-by-side comparison without version labels.
- **SC-003**: At the same speed and reference track diameter, a maximum held jump reaches at least 10% higher than the pre-feature build, takes at least 10% less time to descend from the old maximum height to the track, and does not increase total airtime. On phone and desktop at ordinary and maximum speed, a correctly timed brief jump clears low barriers, a maximum hold clears tall barriers, a grounded ball clears birds, and confirmed solid overlaps end the run. Include a wrap crossing and a hit between displayed moments.
- **SC-004**: In a representative 60 Hz recording for both phone and desktop, examine a full jump from takeoff to landing and observe zero visible trail gaps, backward snaps, or brightness reversals along the tail. Verify the trail freezes on Pause, clears on restart, and is absent under Reduced Motion with the same jump and collision result.
- **SC-005**: Observe at least one full lap played entirely in each tier; the maximum concurrent visible obstacle counts are exactly 1, 2, 2, 3, and 3 respectively in those laps. Check both response orders (barrier-to-bird and bird-to-barrier), including at maximum speed, for the continuous 100 ms safe start window and both warning timing rules in FR-011. With overlapping confirmed contact ranges whose earliest possible and earliest confirmed times come from different hazards, verify that completion before the earliest possible time earns the bonus and completion at that time or later does not. After reaching tier 5 through normal survival, complete two paint cycles without forcing the tier, injecting coverage, or bypassing collisions; verify no difficulty escalation during those cycles or in the next three full laps of the same run.
- **SC-006**: On phone and desktop, verify jumping works with each supported input, focusing or activating controls never triggers a jump, and Pause resumes only after an explicit action. With a screen reader, verify named controls, the on-demand score, and distinct approach warnings for both response families. Assist the same eligible barrier twice, pausing after the timing cue but before jumping each time. Verify that each renewed approach has a fresh warning, the full window, and exactly one timing cue at its opening. Subsequent warnings stay in order, and neither added approach increases score, coverage, or ordinary lap progress or counts as a new encounter. After reload, verify that the saved theme, contrast, and motion settings still apply.

## Assumptions

- The existing endless mode is the only mode in scope. No new accounts, remote scores, theme switches, or control schemes are introduced.
- The screenshots guide the layout fixes; the accepted gameplay behavior in [Refine Circular Gameplay](../003-refine-circular-gameplay/spec.md) remains the baseline except where explicitly changed here. Jump and Light readability comparisons use the same pre-feature build.
- One bird-like hazard is in scope as the first new response type; additional hazards are deferred. The five-tier cap is inherited; the per-tier counts and warning lead time are initial acceptance targets for a playable progression.
- Phone measurements refer to the usable content area in viewport pixels, and physical phone and desktop checks supplement the reference viewport tests.
