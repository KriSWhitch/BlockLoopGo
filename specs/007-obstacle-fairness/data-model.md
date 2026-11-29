# Data Model: Fair Obstacle Pacing and Openings

This feature adds no persisted data, storage migration, external API, or new public interface. The entities below describe runtime scheduling state and validation evidence. Reuse existing route certificate and scheduler types where possible.

## Visible Lead Interval

The observed time between the first qualifying rendered silhouette and the earliest required safe response or grounded passage for one solid.

| Field | Type | Rule |
|---|---|---|
| `scheduledVisibleFromMs` | finite active-run timestamp | Scheduler prediction for first visibility; not proof of actual player visibility |
| `firstVisibleFrameMs` | finite observed active-run timestamp | First actual rendered frame where the complete silhouette is fully opaque, on-playfield/unclipped, and unobscured |
| `predictedResponseDemandMs` | finite active-run timestamp | Earliest safe-response start or grounded passage/contact demand before any late-render adjustment |
| `responseDemandMs` | finite active-run timestamp | Certified response start or grounded passage; Standard active-time catch-up is bounded to preserve this demand after rendering |
| `visibleLeadMs` | non-negative duration | `responseDemandMs - firstVisibleFrameMs` |
| `lateRenderDeferralMs` | non-negative duration | `max(0, firstVisibleFrameMs - scheduledVisibleFromMs)`; the 50 ms active-frame cap ensures this cannot exceed the route's render guard |
| `tier` | Standard tier integer | One of tiers 1–5, determined from the encounter's active speed segment |
| `minimumLeadMs` | integer duration | 1000, 900, 800, 700, or 600 ms for tiers 1, 2, 3, 4, or 5, respectively |

**Validation**: `visibleLeadMs` must meet `minimumLeadMs` for every Standard obstacle type, including every solid in a compound encounter. `scheduledVisibleFromMs` is never substituted for `firstVisibleFrameMs`. Standard active-time advances by at most 50 ms per rendered frame, matching the route's additional 50 ms lead guard; excess wall-clock time during a stall is not fast-forwarded into warning, response, or collision timing. Simplified frame-clock behavior remains unchanged.

## Encounter Opening

The first three encounters selected for a fresh Standard attempt.

| Field | Type | Rule |
|---|---|---|
| `encounters` | ordered list of three placements | Each placement carries the admitted pattern identity and actual angular position |
| `patternId` | eligible pattern identifier | Must be eligible for the active Standard tier and pass whole-sequence admission |
| `relativePositionDegrees` | normalized clockwise angle | Encounter position relative to the player's starting position, in `[0, 360)` |
| `signature` | ordered identities and positions | Join the three ordered identities with each actual player-relative position rounded to the nearest 5 degrees; normalize rounded 360 to 0 |
| `attemptState` | runtime-only selection state | Reset on each fresh attempt; not persisted |
| `randomSource` | bounded random sample function | Injectable for deterministic distribution tests; production randomness remains runtime-only |

**Validation**:

- Across 20 independently initialized runs with varied controlled random samples, at least eight distinct signatures occur and no single signature occurs more than four times.
- At least three distinct ordered identity sequences occur across those 20 runs independently of position changes.
- For each encounter rank independently, positions cover at least three sectors: `[0,90)`, `[90,180)`, `[180,270)`, and `[270,360)`.
- A rounded position of 360 degrees is normalized to 0 degrees before signature or sector calculation.
- Every candidate passes the same atomic schedule admission, route, warning, response, visibility, cap, and tier progression checks as ordinary encounters.
- Rejection leaves the committed queue and pacing history unchanged.

## Playable Encounter Sequence

An ordered set of encounters that is simultaneously offered or otherwise admitted as a progression sequence.

| Field | Type | Rule |
|---|---|---|
| `encounters` | ordered list of encounter records | Maintains certified order and existing sequence-count semantics |
| `safeTrajectoryCertificate` | whole-sequence proof | At least one continuous trajectory using Jump and no-input actions clears the complete sequence |
| `visibleLeads` | per-solid intervals | Every solid meets its active tier's minimum lead |
| `visibleSolidCount` | integer at each timeline boundary | Never exceeds the existing tier-specific solid cap |

**Validation**: Adjacent encounters must allow the earlier safe response to complete and the next safe response to remain available. Closely spaced encounters may share one held jump only when the complete trajectory is certified; independent encounter certificates are not a substitute for the whole-sequence proof. Existing upcoming-encounter counts, caps, density, speed, warnings, Simplified behavior, and maximum tier remain unchanged.

## Relationships and State Changes

- A fresh Standard run selects one `Encounter Opening`.
- The opening contains three encounters and is admitted atomically as a playable sequence.
- Each encounter comprises one pattern and one or more solid obstacles; each solid has its own observed `Visible Lead Interval`.
- A candidate transitions from `proposed` to `admitted` only after all complete-sequence checks succeed. A rejected candidate does not become visible and does not mutate scheduler history.
- Simplified runs do not use the Standard opening distribution requirements and retain existing one-at-a-time accessibility semantics.
- SC-004's first-play evaluation is manual: each of 10 participants unfamiliar with the opening patterns plays one fresh attempt and must identify and safely respond to all first three encounters before their deadlines; at least 8 must succeed. Not Run remains unverified, not passing.
