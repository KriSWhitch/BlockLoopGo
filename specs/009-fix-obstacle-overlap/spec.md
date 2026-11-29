# Feature Specification: Prevent Obstacle Overlap

**Feature Branch**: `009-fix-obstacle-overlap`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "во время игры возникает проблема с тем что препятствия в виде птиц порой накладываются друг на друга, возможно и на другие препятствия (не видел, но стоит убедиться что такого нет)

у каждого препятствия словно должна быть и своя коллизия, которая не должна пересекаться с другими препятствиями

прям замечал что одна птица появляется, летит, а затем в ней же появляется вторая и они летят друг в друге, выглядит это нелепо и требует исправлений"

## Clarifications

### Session 2026-11-29

- Q: How is coverage of every obstacle pairing demonstrated? → A: Use repeated runs to verify admitted obstacles and separate directed cases to verify acceptance or rejection for every catalog pairing.
- Q: Does an existing shortfall in actual visible reaction time block acceptance? → A: Yes. Restore the full lead by safely retiming the encounter, or defer or reject it if safe retiming is not possible.
- Q: When may Standard report that it has run out of safe placements? → A: After checking alternative positions and eligible obstacle patterns within the existing deadline, not merely after all patterns fail at one position.
- Q: How does separation behave on a smaller playfield? → A: Decorative effects shrink with the playfield; resizing does not change hazard placement or contact.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See Each Obstacle Clearly (Priority: P1)

As a player, I want simultaneously visible obstacles to remain visually separate, so that a new bird or other hazard never appears to emerge from inside another obstacle and I can recognize each threat.

**Why this priority**: Obstacles drawn on top of one another look like a visual defect and make it difficult to understand the scene.

**Independent Test**: Play repeated runs at every supported difficulty and screen-size class, recording the visible outline of each active obstacle, including moving obstacles from first appearance until they leave play.

**Acceptance Scenarios**:

1. **Given** a bird is already visible and flying, **When** another obstacle becomes visible, **Then** the new obstacle's visible silhouette does not overlap the bird at any point while both are visible.
2. **Given** two obstacles of the same or different types are visible at the same time, **When** either obstacle moves or the view changes, **Then** their visible silhouettes remain separate for the full time they are both visible.
3. **Given** an obstacle crosses the track seam or appears near a screen edge, **When** another obstacle is active nearby, **Then** neither obstacle becomes visually superimposed, clipped into the other, or hidden by it.

---

### User Story 2 - Keep Obstacle Collisions Distinct (Priority: P1)

As a player, I want each obstacle to have a separate gameplay collision region, so that overlapping hazards do not behave like one confusing or unexpectedly large obstacle.

**Why this priority**: Visual separation alone is insufficient if collision regions still overlap and make the player's safe response unpredictable.

**Independent Test**: Exercise every available same-type and cross-type obstacle pairing, including moving obstacles, and compare the active collision regions throughout each pair's concurrent lifetime.

**Acceptance Scenarios**:

1. **Given** two distinct obstacles are active together, **When** their collision regions are evaluated, **Then** the regions do not intersect at any point during their concurrent lifetime.
2. **Given** a moving obstacle approaches or passes another obstacle, **When** their paths would cause their collision regions to intersect, **Then** the game does not admit or continue that overlapping arrangement.
3. **Given** several obstacles form one encounter, **When** each constituent obstacle is active, **Then** each retains its own non-overlapping collision region.

---

### User Story 3 - Preserve Fair Obstacle Sequences (Priority: P2)

As a player, I want overlap prevention to preserve the established pacing and safe response opportunities, so that fixing one visual defect does not create unfair encounters or empty stretches of play.

**Why this priority**: Preventing overlap must not make existing encounters unsafe or undermine their reaction time and cadence.

**Independent Test**: Play or simulate runs across supported difficulties and tiers while checking obstacle separation alongside the existing visibility lead, safe-response, and cadence expectations.

**Acceptance Scenarios**:

1. **Given** the first proposed Standard position would overlap an active obstacle but a later trial position in the same allowed window is safe, **When** selection runs, **Then** the game admits a valid alternative without reducing the established reaction lead or safe response.
2. **Given** no placement can satisfy obstacle separation and the existing encounter requirements, **When** the candidate is considered, **Then** it is not shown as an overlapping or unsafe obstacle; the run follows the existing failure behavior for that difficulty.
3. **Given** the player uses the existing Jump or no-input controls, **When** they encounter a valid sequence, **Then** the controls, player-obstacle collision behavior, and accessible gameplay information remain unchanged.
4. **Given** an obstacle first appears late enough to shorten the required reaction time, **When** its timing is evaluated, **Then** the player still receives the full lead after actual appearance, or the game defers or rejects the unsafe encounter.

### Edge Cases

- Check every currently supported obstacle type, including birds, against itself and every other type.
- Check all constituent obstacles in a compound encounter as separate obstacles.
- Check moving obstacles over their entire concurrent active lifetime, not only at the instant they are introduced.
- Check simultaneous introductions, delayed introductions, track-seam crossings, and obstacles near the edge of the visible play area.
- A candidate that cannot be placed without overlap must not be forced into the active scene to satisfy pacing.
- Verify phone-sized and larger supported screens, including narrow landscape and resizing during flight. Screen scaling or clipping must not conceal overlap; decorative effects shrink with the field.
- Existing difficulty behavior, encounter cadence, visibility leads, safe response opportunities, accessibility behavior, and Jump-only/no-input controls remain in effect.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every distinct gameplay obstacle MUST have its own gameplay collision region. The collision regions of any two distinct obstacles active at the same time MUST NOT intersect, including obstacles of the same type, different types, and members of one compound encounter.
- **FR-002**: The visible silhouettes of any two distinct obstacles MUST NOT overlap while both obstacles are visible. This applies to every supported obstacle type and to moving obstacles throughout their full concurrent visible lifetime.
- **FR-003**: Obstacle separation MUST hold across the track seam, on late introduction, and during resizing at supported screen sizes. Decorative effects MUST shrink with the playfield without changing placements or contact.
- **FR-004**: Before an obstacle is shown, the game MUST ensure that its visible silhouette and collision region will remain separate from every concurrently active obstacle for their concurrent active lifetime. A candidate that cannot meet this requirement MUST be rejected or deferred.
- **FR-005**: Rejecting or deferring a candidate to maintain separation MUST NOT reduce established reaction leads, warnings, safe response opportunities, obstacle-density limits, or encounter cadence. Standard MUST check eligible patterns at alternative positions within the existing cadence deadline and MUST NOT treat rejection at one position as exhaustion when another trial position is still available. After exhaustion, Standard MUST use its existing accessible cadence-failure behavior; Simplified MUST retain its existing retry behavior.
- **FR-006**: The feature MUST preserve existing player-obstacle collision behavior, difficulty rules, accessibility behavior, scoring, and Jump-only/no-input controls.
- **FR-007**: Standard MUST preserve the full tier-specific lead measured from actual first visibility, as defined in [Fair Obstacle Pacing and Openings](../007-obstacle-fairness/spec.md). On a shortfall, the game MUST defer unsafe response or collision timing by at least the shortfall if that preserves the other guarantees. Otherwise it MUST defer or reject the encounter without exposing an immediately unavoidable collision. A shortfall blocks acceptance regardless of when it was introduced.

### Key Entities *(include if feature involves data)*

- **Obstacle**: A visible gameplay hazard with a type, appearance, active period, and possibly a moving path.
- **Collision region**: The gameplay area associated with one obstacle that determines contact with the player; each distinct obstacle has its own region.
- **Obstacle encounter**: A player decision opportunity that may contain one or more distinct obstacles, each of which remains individually visible and collision-separated.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across at least 100 independently initialized runs for each supported difficulty and screen-size class, there are zero intersections between collision regions of admitted obstacles over their full concurrent active lifetimes. Separately, directed cases cover every same-type and cross-type catalog pairing, checking that otherwise eligible separated placements are accepted and conflicting placements are rejected. A rejected proposal is not evidence that the pair appeared in a run.
- **SC-002**: Across the same test runs, there are zero instances of two concurrently visible obstacle silhouettes overlapping, including birds appearing within or flying through another obstacle.
- **SC-003**: Every run that continues to present encounters preserves the required reaction leads measured from actual appearance, safe response opportunities, and cadence outcomes; no candidate is admitted if it violates obstacle separation. Any confirmed lead shortfall fails this criterion until corrected.
- **SC-004**: In a review of 10 players observing encounters with concurrent obstacles, at least 9 can identify the distinct obstacles without mistaking one as appearing inside or merging with another.
- **SC-005**: The separation outcomes hold on phone-sized and larger supported screens without changing player controls or accessibility behavior.

## Assumptions

- The feature applies to every currently available obstacle type in the endless game mode, not only birds.
- Obstacle collision regions and visible silhouettes are separate concerns; both must remain distinct, even when their shapes differ.
- A compound encounter may contain multiple obstacles, but each constituent obstacle still has its own collision region and must not overlap another constituent.
- Existing player-to-obstacle collision rules and difficulty-specific handling remain unchanged; this feature governs overlap between obstacles.
