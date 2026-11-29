# Feature Specification: Gameplay Pacing and Visual Refinement

**Feature Branch**: `006-gameplay-pacing`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "Make the ball's appearance less awkward by removing its triangular decoration; reduce perceived difficulty by giving obstacles more on-screen reaction time and building challenge from visible upcoming sequences and varied obstacle order; make the first encounters less predictable; and redesign the Tower silhouette so its larger structure is above its narrow support."

## Clarifications

### Session 2026-11-29

- Q: How should the first frame when an obstacle counts as visible and recognizable on the playfield be defined? → A: Count it only when its complete silhouette is rendered at full opacity, is not clipped by the playfield, and is not occluded by another object; identify obstacles by their complete silhouettes.
- Q: How should changes in spacing between the first three obstacles be bounded, and when should two openings count as different? → A: Add only 0°, 10°, or 20° to the smallest center-to-center gap among bounded scheduler placements accepted by whole-sequence certification; round actual gaps to the nearest 5° in an opening signature.
- Q: How should several closely spaced obstacles be checked when they may require one continuous held jump? → A: Certify the complete offered sequence for at least one safe continuous control trajectory using the existing Jump-only input; one held jump may clear close obstacles only when the full trajectory is proven safe.
- Q: From what baseline should the 0°/10°/20° obstacle-spacing additions be measured? → A: For each adjacent pattern pair, use the smallest center-to-center angular gap among the scheduler's bounded candidate placements that passes full-sequence trajectory certification at actual tier speed and response lead; add only 0°, 10°, or 20°, then certify the resulting whole sequence again.
- Q: Which finite set of angular gaps should be tested to determine the minimum gap accepted by whole-sequence certification? → A: Test directed clockwise gaps from 5° through 355° in 5° increments; for each adjacent pattern pair and actual tier speed and response lead, choose the smallest candidate that occurs in a fully certified offered sequence, then add only 0°, 10°, or 20°, keep the result within 5°–355°, and re-certify the complete sequence.
- Q: For each tier's upcoming-obstacle count, should a compound encounter count as one encounter or as multiple obstacles? → A: Count distinct encounters in the sequence; a compound encounter counts once, while each constituent solid is counted separately toward the visible-solid cap.
- Q: Should the specification require exact minimum visibility leads for all five Standard tiers? → A: Yes; require 800, 700, 600, 500, and 400 ms for tiers 1 through 5, respectively.
- Q: How should the performance criterion define its device and browser so it matches the verification task? → A: Run the 60-second tier-five test on any physical phone using Chrome at the specified 390 × 844 viewport, record its model and browser, and do not count an unavailable-device Not Run result as passing.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read and Plan Upcoming Encounters (Priority: P1)

As a player, I want enough time to recognize each obstacle and see how upcoming obstacles are sequenced, so challenge comes from choosing a safe response across a changing sequence rather than reacting to a late surprise.

**Why this priority**: Fair, legible pacing is the central gameplay change.

**Independent Test**: Play a fresh Standard run and each difficulty tier, measuring when obstacles first become distinguishable on the playfield, how many distinct upcoming encounters can be identified (count a compound encounter once), how many constituent solids are visible, and whether every advertised response remains safe.

**Acceptance Scenarios**:

1. **Given** a fresh Standard run at its first tier, **When** its first obstacle becomes visually distinguishable on the playfield, **Then** at least 800 ms remain before the player must begin its safe response or grounded passage.
2. **Given** a Standard run at its highest tier, **When** any obstacle becomes visually distinguishable on the playfield, **Then** at least 400 ms remain before the player must begin its safe response or grounded passage.
3. **Given** Standard difficulty at any tier, **When** the player surveys the track, **Then** the current tier's required number of distinct upcoming encounters is visible together: one at tier 1, at least two at tiers 2 and 3, and at least three at tiers 4 and 5. Each encounter is identifiable by its complete silhouette; a compound encounter counts once, and each constituent solid counts separately toward the visible-solid cap.
4. **Given** a higher Standard tier, **When** its challenge increases, **Then** it increases through the count and variety of upcoming obstacle sequences, not by reducing the safe response interval below 100 ms or the required on-screen lead.
5. **Given** any previewed sequence, simultaneous encounter, or closely spaced obstacles that may require one held jump, **When** the player follows a certified sequence of existing Jump or no-input actions, **Then** the entire offered route remains physically clearable, including any compound building-and-aircraft encounter.

### User Story 2 - See Varied Obstacle Placement (Priority: P2)

As a player, I want the first few obstacles and their spacing to vary between attempts, so learning the game does not mean memorizing one opening pattern.

**Why this priority**: Variation makes repeated attempts less predictable while certified routes preserve fairness.

**Independent Test**: Start repeated new Standard attempts under controlled conditions, compare the first three obstacle identities and relative positions, and verify each resulting route and warning remains safe. Treat each opening signature as the ordered obstacle identities and actual angular gaps rounded to the nearest 5°; for each pattern pair, evaluate directed clockwise gaps from 5° through 355° in 5° increments, use the smallest gap appearing in a fully certified sequence at the actual tier speed and response lead as its baseline, then add only 0°, 10°, or 20° and re-certify the complete sequence.

**Acceptance Scenarios**:

1. **Given** multiple fresh Standard attempts, **When** the first three encounters are compared, **Then** their obstacle order and relative spacing vary rather than repeating one fixed opening template.
2. **Given** the bounded set of valid encounter routes, **When** an opening is selected, **Then** it only uses certified patterns, preserves the tier's obstacle limits, and leaves each obstacle its full required warning, visibility lead, and response window.
3. **Given** the same controlled run conditions, **When** an opening varies, **Then** the variation changes encounter selection or spacing, not collision rules or the safe response to an individual pattern.

### User Story 3 - Read Clean Obstacle and Ball Shapes (Priority: P2)

As a player, I want the ball and Tower to have clear, intentional silhouettes, so decorative details do not look like accidental geometry or obscure what an obstacle represents.

**Why this priority**: Confusing shapes weaken recognition and make visual feedback feel unfinished.

**Independent Test**: Inspect the ball and all three building silhouettes on the playfield at supported reference sizes, in both appearance modes and with Reduced Motion.

**Acceptance Scenarios**:

1. **Given** the player ball, **When** it is shown on the track or airborne, **Then** it has no triangular surface decoration and remains distinguishable from the track without relying on motion.
2. **Given** the Tower obstacle, **When** it is seen among the Kiosk and Spire, **Then** its broader raised structure sits above a narrower lower support, not as a thin pole above a bulky lower cube.
3. **Given** the redesigned Tower, **When** its visual outline and gameplay clearance are checked together, **Then** the rendered solid and its certified collision shape agree and previously supported jump-only responses remain safe.

### Edge Cases

- At maximum player speed, verify the 400 ms on-screen lead remains available for moving aircraft as well as stationary buildings.
- At the opening tier, measure first-obstacle lead from its actual first distinguishable playfield appearance, not from a forecast timestamp or a preview shown elsewhere.
- If a randomized candidate cannot preserve certified transitions, warning order, visibility lead, safe windows, or tier caps, reject it and select another valid candidate without silently weakening a guarantee.
- Verify every offered multi-obstacle sequence has at least one safe continuous player trajectory; closely spaced obstacles may be cleared with one held jump only when the complete trajectory is certified. Never combine individually safe encounters into an unverified sequence.
- When choosing a gap addition, evaluate directed clockwise candidates from 5° through 355° in 5° increments and derive the baseline from the smallest candidate gap appearing in a sequence accepted by whole-sequence certification for that pattern pair at the actual tier speed and response lead; if no baseline exists, reject the pair.
- Verify opening variation does not postpone the first cue past its deadline or create a response demand while the previous encounter is uncleared.
- Count a compound encounter once toward the required upcoming encounter sequence, but count each of its constituent solids separately toward the visible-object cap; keep it within the supported simultaneous-response limit.
- The ball remains plainly identifiable with Reduced Motion, while its gameplay shape and contact outcome remain unchanged.
- The Tower's changed outline must not add decorative solid protrusions or create a route that is safe only at one exact timing instant.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The ball MUST no longer display a triangular surface decoration. Its appearance MUST remain distinguishable from the track in standard and Reduced Motion settings without changing its gameplay geometry.
- **FR-002**: Standard MUST make each obstacle visually distinguishable on the playfield before the earliest moment at which the player must begin its safe response or grounded passage, with a minimum lead of 800, 700, 600, 500, and 400 ms for tiers 1 through 5, respectively. An obstacle counts as visible only when its complete silhouette is rendered at full opacity, is not clipped by the playfield, and is not occluded by another object. Measure from actual rendered visibility, not a queued warning time or an off-playfield preview.
- **FR-003**: The Standard difficulty progression MUST present an identifiable upcoming sequence of distinct encounters: one encounter at tier 1, at least two at tiers 2 and 3, and at least three at tiers 4 and 5. Each encounter MUST be identifiable by its complete silhouette; a compound encounter counts once toward this sequence, while each of its constituent solids counts separately toward the existing per-tier visible-solid caps of 1, 2, 2, 3, and 3.
- **FR-004**: Standard MUST increase sequence challenge through the number and variety of upcoming encounters, including mixed obstacle order, rather than solely by shortening a single-encounter reaction interval. Every required jump MUST retain a safe continuous start interval of at least 100 ms; higher tiers MUST NOT reduce the visibility lead in FR-002. The existing speed, visible-solid, rolling-density, and encounter-spacing caps remain in force.
- **FR-005**: The first three Standard encounters MUST be selected from a bounded set of valid alternatives between fresh attempts. For each adjacent pattern pair, test directed clockwise center-to-center angular gaps from 5° through 355° in 5° increments. Define the baseline as the smallest tested gap appearing in a whole-sequence trajectory-certified placement at the actual tier speed and required response lead. The selector MUST choose only a 0°, 10°, or 20° addition to that baseline when the resulting gap remains between 5° and 355°; it MUST re-certify the complete sequence after adding it and reject any out-of-range or uncertified result. If no baseline is accepted, that pair MUST be rejected. A signature MUST consist of the ordered obstacle identities and each actual angular gap rounded to the nearest 5°. Across 20 independently initialized attempts, at least eight distinct signatures MUST occur. Every selected alternative MUST satisfy the same route, warning, response, visibility, and progression constraints as any other offered sequence.
- **FR-006**: Every offered multi-obstacle sequence MUST have at least one certified safe continuous player trajectory using the existing Jump-only input; one held jump MAY clear closely spaced obstacles only when the full sequence is proven safe. If a candidate cannot meet every route and pacing constraint, the game MUST reject or defer it and select a valid alternative; random variation MUST NOT change obstacle collision rules, response instructions, or accepted player inputs. Individual encounter certificates MUST NOT be treated as proof that their combined sequence is safe.
- **FR-007**: The Tower MUST have a broad upper structure above a narrower lower support, reversing the current impression of a thin upper stalk on a bulky lower block. The structure MUST remain distinguishable from the Kiosk and Spire by its complete silhouette, and its visible solid outline MUST match the geometry used to certify its encounters.
- **FR-008**: Existing Jump-only controls, grounded passage with no input, Standard and Simplified settings, accessibility announcements, local settings and records, and the shipped single-mode scope MUST remain intact unless explicitly changed by this specification.

### Key Entities *(include if feature involves data)*

- **Upcoming encounter sequence**: An ordered list of distinct certified encounters and their individually identifiable visible solids; each encounter retains its own pattern identity, placement, response demand, and certificate. A compound encounter is one sequence item, while its constituent solids are counted individually toward the visible-solid cap. The entire offered list must share at least one safe continuous player trajectory.
- **Visible lead interval**: The elapsed time from the first frame where an obstacle's complete silhouette is fully opaque, unclipped, and unobscured on the playfield to its earliest required response or grounded passage.
- **Encounter opening**: The first three patterns and their relative gaps selected for a fresh attempt; each adjacent-pair gap uses the smallest accepted directed clockwise candidate from 5° to 355° in 5° increments for that pattern pair at the actual tier speed and response lead, plus one of the bounded angular additions in FR-005. Re-certify the full sequence after each addition; each signature uses FR-005's 5° rounding rule.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across every supported obstacle type, measured playfield visibility lead beginning at the first frame with the complete, full-opacity, unclipped, unobscured obstacle silhouette is at least 800, 700, 600, 500, and 400 ms at Standard tiers 1 through 5, respectively.
- **SC-002**: At all five Standard tiers, the player can identify the required number of distinct upcoming encounters simultaneously from their complete silhouettes: one at tier 1, two at tiers 2–3, and three at tiers 4–5. A compound encounter counts once toward this number, its constituent solids count separately toward the existing visible-solid caps, and every solid silhouette remains individually unobscured.
- **SC-003**: At least eight distinct first-three encounter signatures, using FR-005's ordered identities and 5°-rounded angular gaps, occur across 20 independently initialized Standard attempts; every signature completes the same route and timing checks.
- **SC-004**: Every tested timed action retains at least a 100 ms safe continuous start interval; every offered multi-obstacle sequence, including any held-jump response across closely spaced obstacles, has a certified safe continuous trajectory; no higher tier violates its required visibility lead or an existing difficulty cap.
- **SC-005**: Rendered ball samples contain no triangular surface decoration in either motion setting; the Tower's broad upper structure and narrower lower support are distinguishable from the Kiosk and Spire by their complete silhouettes at all three reference viewports.
- **SC-006**: During a 60-second Standard tier-five run on a physical phone using Chrome at the 390 × 844 viewport with three visible solids, at least 95% of rendered frame intervals are no longer than 16.7 ms. Record the phone model and browser version; if no physical phone is available, mark the check Not Run and do not count it as passing or declare the performance criterion validated.

## Assumptions

- This feature refines the existing Endless game; it does not add a new mode, movement input, online service, or record category.
- Existing certified collision, warning, aircraft-motion, Simplified accessibility, and Standard tier-cap rules remain authoritative except where this specification explicitly adds a longer on-screen lead or varied opening selection.
- “Visible lead” means the time from the first frame rendering the obstacle's complete silhouette at full opacity, without clipping or occlusion, on the playfield until the earliest response or grounded passage it demands. A separate upcoming-sequence preview does not count toward this lead.
- “At the start” means the first Standard tier and its first encounter; its required 800 ms lead is deliberately longer than the 400 ms maximum-tier minimum.
- Random variation is bounded by the already supported obstacle patterns and safe-route rules; no guarantee is made that arbitrary obstacle orders will be accepted.
- Tower artwork may change, but its certified movement response and maximum difficulty bounds do not change unless separately specified and validated.
