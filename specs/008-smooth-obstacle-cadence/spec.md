# Feature Specification: Smooth Obstacle Cadence

**Feature Branch**: `008-smooth-obstacle-cadence`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "сейчас препятствия иногда могут не появлятся за целый круг, а то и за 5 кругов порой, это странно, как минимум одно препятствие за круг должно быть даже на самом раннем этапе, с самой легкой сложностью

со временем когда это усложняется их становится больше, и игра чуть ускоряется опять же как и планировалось, но уже стало сильно лучше с последней итерации и играбельно, единственное что в некоторых тестовых забегах действительно почему-то и за 5 кругов ничего не было, а потом внезано появлялось, процесс должен быть более плавным и постепенно усложняться, при этом постоянно требовать от пользователя принятия решений"

## Clarifications

### Session 2026-11-29

- Q: When difficulty changes mid-run, how should the new tier's five-lap minimum be applied? → A: Start a fresh five-lap window at the exact tier-change angle and distribute the new tier's minimum across that window; do not carry cadence shortfall forward.
- Q: How should an encounter response point exactly on a lap or five-lap window boundary be counted? → A: Use (start, end] for cadence windows, so the ending boundary counts once and the starting boundary belongs to the preceding window; the initial run window includes its starting position.
- Q: If no candidate can be certified before the latest safe response point without reducing visibility lead or route safety, what should Standard do? → A: Try eligible candidates early enough to preserve certified visibility lead; the latest response point is strictly before 360 degrees after the previous point (or at/before 360 degrees from run start). If no safe candidate can meet that bound, stop the run and report a cadence failure rather than show an unsafe obstacle or silently miss cadence.
- Q: How should cadence success criteria treat a run that correctly ends because no safe encounter can be certified? → A: SC-001 and SC-002 apply only to runs that remain active through the measured opening or rolling interval; a cadence-failure termination is separately reported as a failure, never counted as a cadence pass, and must not admit an unsafe obstacle.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Keep Obstacles Coming (Priority: P1)

As a Standard player, I want to encounter at least one safely playable obstacle on every full lap, including at the beginning of a run, so that I am not left waiting through empty laps before play begins.

**Why this priority**: Long obstacle-free stretches interrupt play and make a later sudden appearance feel arbitrary. A reliable minimum cadence keeps the player engaged from the start.

**Independent Test**: Play or simulate Standard at tier 1 and later tiers while tracking player-relative angular travel and each encounter's required response point. Verify that the first encounter is available within the first full revolution and that no rolling 360-degree interval of player travel lacks an encounter.

**Acceptance Scenarios**:

1. **Given** a fresh Standard run at tier 1, **When** the player completes the first 360 degrees of track travel, **Then** at least one encounter has reached its required response point and was visible with the established tier-1 reaction lead.
2. **Given** an active Standard run at any tier, **When** any rolling 360-degree interval of player travel is examined, **Then** it contains at least one distinct encounter response point.
3. **Given** a randomized candidate would leave a complete lap without an encounter, **When** the candidate is considered, **Then** the game chooses a valid earlier alternative or otherwise preserves the minimum cadence without showing an unsafe obstacle.

---

### User Story 2 - Increase Challenge Gradually (Priority: P2)

As a player progressing through Standard, I want encounter frequency to increase in small, predictable steps as the game speeds up, so that difficulty grows without long quiet periods followed by sudden bursts.

**Why this priority**: The player should face more decisions as difficulty rises, while the improvement in reaction time and route safety from the previous pacing work remains intact.

**Independent Test**: Hold each Standard tier constant for five complete player revolutions and count distinct encounters by their required response points. Verify the minimum count for each tier, the one-encounter-per-lap floor, and the limit of two encounters in any 360-degree travel interval.

**Acceptance Scenarios**:

1. **Given** five complete revolutions at a fixed Standard tier, **When** encounter response points are counted, **Then** the minimum counts are 5, 6, 7, 8, and 9 at tiers 1 through 5, respectively.
2. **Given** the player is moving from one Standard tier to the next, **When** encounter frequency increases, **Then** the minimum five-lap target rises by one encounter per tier and encounters remain distributed across laps rather than being accumulated into a later burst.
3. **Given** the higher encounter frequency is active, **When** each encounter and the complete route are evaluated, **Then** established reaction leads, warnings, encounter spacing, visible-object limits, and at least one safe Jump/no-input response remain available.
4. **Given** the player starts or restarts in Simplified difficulty, **When** the run proceeds, **Then** its existing encounter cadence, accessibility behavior, and controls remain unchanged.

### Edge Cases

- The first encounter must not be postponed until after the player completes the first full revolution at the lightest Standard tier.
- A “lap” means 360 degrees of the player's actual forward travel around the track; timing in seconds alone does not define a lap because speed changes by tier.
- A tier change starts a fresh five-revolution cadence window at its exact travel angle; the new tier's target applies throughout that window, and cadence shortfall from the previous tier is discarded rather than accumulated.
- Cadence windows count response points in (start, end], assigning a boundary response to only the window ending at that point; the initial run window includes its starting position.
- Count a compound encounter once as a player decision opportunity; count each of its constituent solids separately against existing visible-solid limits.
- Every rolling 360-degree interval must contain at least one encounter response point, including intervals that straddle a tier transition.
- Any single 360-degree interval may contain no more than two encounter response points, preventing additional cadence from becoming a sudden cluster.
- Random rejection, delayed admission, a held jump, or a missed frame must not create a multi-lap drought followed by a catch-up burst.
- Candidate selection must begin early enough for its route certificate to preserve the tier-specific actual visibility lead. Retry eligible alternatives only while their certified response point can remain strictly less than 360 degrees after the preceding response point; for the opening, the response must remain at or before 360 degrees from run start.
- If no safe candidate can satisfy the cadence bound and visibility lead, stop the Standard run and report a cadence failure; never show an uncertified obstacle, reduce the lead, silently miss the cadence, or create a catch-up burst.
- Simplified difficulty, accessibility announcements, and Jump-only/no-input controls remain unchanged.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Standard MUST present at least one encounter response point in every rolling interval of 360 degrees of player travel. Cadence windows count response points in (start, end], so an ending-boundary response counts once and a starting-boundary response belongs to the preceding window. Encounter response points MUST NOT be separated by 360 degrees or more.
- **FR-002**: The first Standard encounter MUST reach its required response point within the player's first 360 degrees of travel from the start of the run, counting the initial run window as including its starting position. Its obstacle MUST meet the established Standard tier-1 actual-visibility lead and remain safely playable.
- **FR-003**: When a Standard tier is held constant for five complete player revolutions, the minimum number of distinct encounter response points MUST be 5 at tier 1, 6 at tier 2, 7 at tier 3, 8 at tier 4, and 9 at tier 5. Each successive tier MUST raise this minimum by exactly one encounter per five revolutions. When Standard changes tiers, a new five-revolution target window MUST begin at the exact player-travel angle of the tier change. Only response points after that angle count toward the new tier's minimum, which MUST be distributed across that window without carrying any cadence shortfall forward; response points are counted in (start, end] in both fixed-tier and transition windows.
- **FR-004**: No rolling 360-degree interval of Standard player travel MUST contain more than two encounter response points. Additional encounters required by higher-tier targets MUST be distributed across the five revolutions and MUST NOT be deferred and released as a backlog burst.
- **FR-005**: The cadence requirements MUST be met without reducing the tier-specific actual visibility leads, warning time, safe response windows, existing visible-solid and density limits, or complete-sequence route safety.
- **FR-006**: Every counted encounter MUST provide at least one safe response using existing Jump/no-input controls. A compound encounter counts once toward encounter cadence and each of its individual solids continues to count toward visible-object limits.
- **FR-007**: Standard MUST begin candidate selection early enough for each selected route certificate to preserve its tier-specific actual visibility lead. If a candidate is rejected, the scheduler MUST evaluate eligible alternatives at subsequent checkpoints only while a certified response point can still be placed strictly less than 360 degrees after the preceding response point; the opening response point MUST remain at or before 360 degrees from run start. If no candidate can satisfy both this cadence bound and the certified lead/route-safety requirements, the run MUST stop and report a cadence failure rather than show an unsafe obstacle or silently miss cadence.
- **FR-008**: Simplified difficulty, accessibility behavior, obstacle collision rules, and accepted player controls MUST remain unchanged.

### Key Entities *(include if feature involves data)*

- **Encounter response point**: The point in the player's forward travel at which an encounter's earliest required safe response or grounded passage is due. It counts once toward cadence regardless of how many solids are part of that encounter.
- **Player lap interval**: A rolling interval of 360 degrees of forward player travel, counted as (start, end] except for the initial run window, which includes its starting position; it is independent of elapsed time or current difficulty tier.
- **Tier cadence target**: The minimum number of encounter response points in five complete player revolutions while a specific Standard tier is active; targets increase from five at tier 1 to nine at tier 5.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In every tested Standard tier-1 run that remains active through the first 360 degrees of player travel, the first encounter response point occurs within that distance, and its complete obstacle silhouette is visible for at least 1000 ms before the earliest safe response demand.
- **SC-002**: In every tested Standard run that remains active through a rolling 360-degree interval, that interval contains at least one encounter response point, including randomized runs and intervals spanning a tier change.
- **SC-003**: In five-revolution tests at fixed tiers 1 through 5, encounter counts meet or exceed 5, 6, 7, 8, and 9 respectively, with no more than two encounters in any rolling 360-degree interval.
- **SC-004**: In repeated runs using varied random inputs, 100% of encounters meet their existing tier lead and complete-route safety requirements; no rejected or delayed candidate causes a full-lap drought or catch-up burst.
- **SC-005**: The cadence changes do not alter Simplified behavior, accessibility announcements, or player controls.
- **SC-006**: When no candidate remains that can satisfy both the cadence bound and certified lead/route safety, Standard ends and reports cadence failure through the accessible run status; no unsafe obstacle is admitted. Such a termination is a failed cadence run and MUST NOT be counted as passing SC-001 or SC-002.

## Assumptions

- This feature addresses Standard encounter cadence only; the player's report of improved playability means the existing visibility leads and route-safety policy should be retained, not redesigned.
- Tier cadence targets are minimums measured during five complete revolutions at a fixed tier. A real run may transition tiers before completing five revolutions at one tier.
- The selected 5–9 encounters per five revolutions target adds one required decision opportunity at each tier, providing gradual and measurable progression; at least one per revolution remains mandatory at every tier.
- Encounter frequency is a floor, not a guarantee of an exact count. Existing safety and visible-object limits continue to cap what may be presented at once.
- A full lap is based on actual player travel, so the criteria remain comparable as the game accelerates.
