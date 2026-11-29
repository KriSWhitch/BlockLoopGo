# Data Model: Gameplay Pacing and Visual Refinement

This feature adds no persisted data and requires no migration. The following are logical runtime entities and invariants; implementation should reuse existing TypeScript types where possible.

## Standard Tier Pacing

| Field | Type | Rule |
|---|---|---|
| `tier` | integer | Standard tier 1 through 5 |
| `minimumVisibleLeadMs` | integer | Tier targets: 800, 700, 600, 500, 400 ms respectively |
| `upcomingEncounterCount` | integer | 1 distinct encounter at tier 1; at least 2 at tiers 2–3; at least 3 at tiers 4–5; a compound encounter counts once |
| `visibleSolidCap` | integer | Existing Standard profile: 1, 2, 2, 3, 3 |

These are configuration/acceptance values, not player data. Simplified continues to use its existing one-at-a-time accessibility semantics and is not assigned the Standard sequence requirements.

## Upcoming Encounter Sequence

An ordered, bounded view of distinct future encounters and their individually identifiable constituent solids currently visible on the playfield.

| Field | Type | Rule |
|---|---|---|
| `tier` | integer | Tier governing the active view and visibility cap |
| `encounters` | ordered list of admitted encounter records | Every record carries its own `patternId`, placement, and individual route certificate; each pattern must be profile-eligible |
| `solids` | ordered list of `ScheduledObstacle` | Derived from the encounter records; each solid includes its identity, variant, placement, and certified visible interval |
| `safeTrajectoryCertificate` | certificate for the complete ordered encounter sequence | Proves at least one safe continuous trajectory using existing Jump/no-input actions for the entire offered sequence |
| `visibleFromMs`, `visibleUntilMs` | finite active-time values | The interval begins on the first frame when the complete silhouette is fully opaque, unclipped, and unobscured; this frame must meet the tier's lead target, and visibility ends no later than certified clearance |
| `responseDemandMs` | finite active-time value | Earliest required action-window opening or grounded passage/contact demand for that solid |
| `visibleLeadMs` | non-negative duration | `responseDemandMs - firstCompleteSilhouetteFrameMs`; at least the tier target |

Validation: every displayed solid belongs to an admitted encounter certificate; the complete offered sequence has at least one safe continuous trajectory, and any close-obstacle held jump is allowed only when included in that proof. Count each distinct encounter once toward the tier's required sequence count, including a compound encounter; count every constituent solid separately toward the visible cap, which must not be exceeded at any timeline boundary. Measure lead from the first frame with the complete silhouette fully opaque, unclipped, and unobscured, never from cue publication.

## Certified Encounter Opening

A complete candidate sequence for the first three Standard encounters in a fresh attempt.

| Field | Type | Rule |
|---|---|---|
| `encounters` | ordered list of three pattern placements | Each encounter carries its own `patternId`; each pattern is eligible at its tier and admitted by the same scheduler as ordinary encounters |
| `relativeAngularGaps` | ordered list of actual directed clockwise angular gaps | For each adjacent pattern pair, test candidate gaps from 5° through 355° in 5° increments; the baseline is the smallest candidate appearing in a whole-sequence-certified placement at the actual tier speed and response lead. Add exactly one selector correction from `{0°, 10°, 20°}` only if the result remains in 5°–355°, then re-certify the full resulting sequence |
| `signature` | ordered obstacle identities plus normalized angular gaps | Round each actual relative gap to the nearest 5° before comparison; only differing ordered identities or rounded gap values create a distinct signature |
| `randomSource` | function returning a bounded sample | Injectable for tests; production source is in-memory and independent between attempts |
| `attemptState` | runtime-only selection state | Reset on a new attempt; never persisted |

Validation: candidate generation is finite and bounded to eligible pattern orders and the three gap corrections; each placement obeys profile rate ranges; the full queue passes whole-sequence trajectory certification, route continuity, warning order/deadlines, minimum safe interval, tier lead, visible caps, and tier-five progression checks before it is committed. A rejected candidate must not partially mutate the committed schedule.

## Certified Tower Shape and Ball Appearance

These remain visual/catalog properties rather than new gameplay entities.

- **Tower**: one polygon in `OBSTACLE_CATALOG`; that same polygon supplies scene rendering and route collision certification. Its lower support is narrower than its upper structure.
- **Ball**: rendered as the existing circular player with the triangular surface decoration removed. Circular collision/contact geometry is unchanged. Any replacement static mark must be non-triangular and must preserve visible distinction under Reduced Motion and every palette.
