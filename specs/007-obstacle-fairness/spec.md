# Feature Specification: Fair Obstacle Pacing and Openings

**Feature Branch**: `007-obstacle-fairness`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "Ensure obstacles do not appear right in front of the player, make the first few obstacle positions genuinely varied between attempts, and make Standard difficulty playable by giving enough time to react."

## Clarifications

### Session 2026-11-29

- Q: If a delayed frame shifts an obstacle's actual appearance, what must happen to preserve the full reaction interval after it appears? → A: Treat scheduled visibility as a prediction and rendered visibility as the measured start; defer the encounter's unsafe response/collision timing by any shortfall so the full tier lead remains available, or reject/defer the candidate if that shift would violate another certified encounter or warning.
- Q: Across 20 attempts, how many different ordered obstacle identity sequences must appear to prove that identities as well as positions vary? → A: At least three distinct ordered identity sequences, in addition to the requirements for eight full opening signatures and sector coverage.
- Q: How should success in the 10-player first-play evaluation be scored, and does an unrun evaluation count as a pass? → A: Each participant plays one fresh attempt and must identify all first three encounter types and choose a safe response before each deadline; SC-004 passes only if at least 8 of 10 participants succeed, and Not Run does not count as passing.
- Q: What minimum visible reaction leads should Standard tiers 1 through 5 require? → A: Require 1000, 900, 800, 700, and 600 ms respectively, adding 200 ms to each prior target so players have more time to recognize an obstacle and choose a response while difficulty continues to grow through encounter variety.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See Obstacles in Time to React (Priority: P1)

As a player on the ordinary Standard difficulty, I want to recognize an obstacle early enough to choose a safe response, so that a run is decided by my choices rather than by an obstacle appearing too late.

**Why this priority**: The current experience can make an otherwise avoidable collision feel unavoidable, preventing players from learning or enjoying the game.

**Independent Test**: Play fresh Standard runs through all five tiers and measure from the first actually distinguishable on-playfield silhouette to the earliest safe-response start or grounded passage. Treat schedule visibility as a prediction only; measure the start from the actual canvas frame and repeat for every obstacle type, including moving obstacles and encounters following another obstacle.

**Acceptance Scenarios**:

1. **Given** a fresh Standard run at tier 1, **When** the first obstacle becomes distinguishable on the playfield, **Then** at least 1000 ms remain before its earliest required safe-response start or grounded passage.
2. **Given** a Standard run at any tier, **When** any obstacle first becomes distinguishable on the playfield, **Then** the remaining lead is at least 900, 800, 700, or 600 ms at tiers 2, 3, 4, or 5 respectively.
3. **Given** an obstacle whose planned introduction is delayed by a late update or missed frame, **When** its complete silhouette is first actually rendered, **Then** unsafe response/collision timing is deferred by any lead shortfall or the candidate is rejected/deferred if this would conflict with another certified encounter or warning.
4. **Given** a sequence containing multiple obstacles, **When** the player follows a safe sequence of Jump or no-input actions, **Then** there is a safe response for every encounter and no obstacle is introduced before its required lead.

---

### User Story 2 - Learn the Game Without Memorizing Its Opening (Priority: P1)

As a player starting repeated runs, I want the first three encounters to vary in identity and position, so that success depends on recognizing the current sequence instead of memorizing a small set of recurring locations.

**Why this priority**: Repeated openings that use nearly the same few positions make obstacle generation predictable and undermine replayability.

**Independent Test**: Start 20 independently initialized Standard attempts with controlled, varied random inputs. Record the first three encounter identities and their positions relative to the player's starting position, rounded to the nearest 5 degrees; verify the distribution and confirm every opening remains safely playable.

**Acceptance Scenarios**:

1. **Given** 20 independently initialized Standard attempts, **When** the first three encounters are compared by ordered identity and player-relative angular position, **Then** at least eight distinct opening signatures occur and no single signature occurs more than four times.
2. **Given** the same 20 attempts, **When** encounter identities and positions are compared, **Then** at least three distinct ordered identity sequences occur and each encounter rank appears in at least three of the four 90-degree sectors around the track.
3. **Given** a candidate opening with different identities or positions, **When** it is selected, **Then** its complete sequence retains the required reaction leads, warnings, tier limits, and at least one safe player response path.
4. **Given** a candidate opening that cannot meet those constraints, **When** it is evaluated, **Then** it is not shown to the player and does not leave a partially committed sequence.

### Edge Cases

- The first obstacle of a fresh run must meet its full lead; no forecast timestamp or off-playfield preview counts as visible.
- Include moving obstacles, compound encounters, track-seam crossings, and sequences that span a tier transition.
- Closely spaced small obstacles may be passed with one continuous held jump only when the entire trajectory is safe; otherwise the sequence must provide a different safe spacing or order.
- A late update must not consume the promised reaction lead before the player can see the obstacle; measure the lead from actual rendering, then defer unsafe response/collision timing or reject/defer the candidate if the schedule cannot safely shift.
- Random variation must not cause an obstacle to overlap the player, appear inside its response window, exceed the existing visible-solid cap, or create a route with no safe action.
- Verify phone-sized and larger supported screens; a clipped, transparent, or obscured silhouette does not count as a visible obstacle.
- Simplified difficulty, accessibility announcements, and the existing Jump-only/no-input controls remain unchanged.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Standard difficulty MUST provide a minimum actual on-playfield visible lead of 1000, 900, 800, 700, and 600 ms at tiers 1 through 5, respectively, measured from the first actual rendered frame to the earliest safe-response start or grounded passage. An obstacle counts as visible only when its complete silhouette is fully opaque, unclipped, and unobscured on the playfield.
- **FR-002**: Scheduled visibility MUST be treated as a prediction, not proof of actual visibility. Measure the required lead from the first frame in which the obstacle meets FR-001, not from a scheduled timestamp, warning cue, or off-playfield preview. The lead applies to stationary and moving obstacles and to every encounter in an offered sequence.
- **FR-003**: If the actual first-visible frame is later than predicted, the game MUST defer that encounter's unsafe response/collision timing by the lead shortfall so the full tier target remains available after actual appearance. If this shift would violate another certified encounter, warning order, or safe route, the game MUST defer or reject the candidate without exposing an immediately unavoidable collision-active obstacle.
- **FR-004**: The first three Standard encounters MUST vary across fresh attempts by both ordered encounter identity and player-relative angular position. An opening signature consists of these three ordered identities and their three clockwise positions relative to the player's starting position, rounded to the nearest 5 degrees; a rounded 360-degree position MUST normalize to 0 degrees.
- **FR-005**: Across 20 independently initialized attempts using varied controlled random inputs, at least eight distinct opening signatures MUST occur, no one signature may occur more than four times, at least three distinct ordered encounter-identity sequences MUST occur independently of position changes, and each encounter rank's positions MUST cover at least three of four 90-degree track sectors: 0 to under 90, 90 to under 180, 180 to under 270, and 270 to under 360 degrees.
- **FR-006**: Every offered multi-encounter sequence MUST have at least one safe complete response using the existing Jump-only input, with remaining grounded represented by no input. Closely spaced obstacles may share one held jump only if that complete trajectory safely clears every obstacle. Individual obstacle safety MUST NOT be treated as proof that the combined sequence is safe.
- **FR-007**: Spacing between consecutive encounters MUST allow the player to complete a safe response to the earlier encounter and retain a safe response to the next one. The game MUST reject or defer any sequence that fails this complete-sequence condition.
- **FR-008**: Standard difficulty MUST build challenge through the number and variety of upcoming encounters without reducing the tier-specific visible leads in FR-001. Existing limits on upcoming encounters, visible solids, obstacle density, and maximum difficulty remain in force.
- **FR-009**: Randomized openings MUST preserve the same obstacle collision rules, safe response instructions, warning order, and accessibility behavior as other certified encounters. Simplified difficulty and the existing player controls MUST remain unchanged.
- **FR-010**: The requirements MUST be satisfied on phone-sized and larger supported viewports; a silhouette outside the playfield, clipped by its boundary, transparent, or hidden behind another object MUST NOT satisfy a visibility requirement.

### Key Entities *(include if feature involves data)*

- **Visible lead interval**: The measured time from the actual first frame where a complete, fully opaque, unclipped, unobscured obstacle silhouette appears on the playfield to the earliest safe-response start or grounded passage. Scheduled visibility is a separate prediction and never substitutes for this observed start.
- **Encounter opening**: The first three ordered encounters of a fresh Standard attempt, described by their identities and angular positions relative to the player's starting position.
- **Opening signature**: A stable comparison of the ordered identities and player-relative positions for an encounter opening, with positions rounded to the nearest 5 degrees.
- **Playable encounter sequence**: An ordered set of encounters with sufficient spacing and at least one safe complete player response, including any continuous held jump used across close obstacles.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across all five Standard tiers and all supported obstacle types, every lead measured from the actual first-visible frame meets or exceeds the tier target of 1000, 900, 800, 700, or 600 ms; a late update either defers unsafe response/collision timing by the shortfall or causes the candidate to be rejected/deferred.
- **SC-002**: Across 20 independently initialized attempts, at least eight distinct first-three opening signatures occur, no signature occurs more than four times, at least three distinct ordered encounter-identity sequences occur, and each encounter rank spans at least three 90-degree track sectors as defined in FR-005.
- **SC-003**: Every generated opening and tested multi-encounter sequence has at least one safe complete response; zero tested sequences require an unavailable action or combine individually safe obstacles into an unsafe route.
- **SC-004**: In a first-play evaluation, each of 10 participants unfamiliar with the opening patterns plays one fresh attempt and must correctly identify the types of all first three encounters and choose a safe response before each encounter's deadline without relying on a memorized position sequence. At least 8 participants MUST complete all three encounters correctly. An unavailable or unrun evaluation is **Not Run** and does not satisfy this criterion.
- **SC-005**: All required lead and opening-variation outcomes hold on both phone-sized and larger supported viewports, without changing Simplified behavior or player controls.

## Assumptions

- Standard is the ordinary difficulty profile and has five progression tiers; its revised tier-specific lead targets are 1000/900/800/700/600 ms, allowing challenge to increase through encounter variety instead of relying on shorter reaction intervals.
- Player movement remains Jump only, with no input meaning remain grounded; this feature does not introduce new controls.
- Existing caps on encounter counts, visible solids, density, and maximum difficulty remain valid constraints and are not raised by this feature.
- A fresh attempt may use runtime randomness, while verification may control random inputs to reproduce a broad distribution.
- This feature addresses obstacle timing, position variation, and whole-sequence playability; it does not change obstacle art, themes, scoring, or other game modes.
