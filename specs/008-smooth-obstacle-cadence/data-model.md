# Data Model: Smooth Obstacle Cadence

This feature adds no persisted data, migration, external API, or new public interface. Cadence records are runtime state for a single Standard attempt; reuse the current schedule and route-certificate objects.

## Standard Tier Cadence Target

| Field | Type | Rule |
|---|---|---|
| `tier` | integer | Standard tier 1 through 5 |
| `encountersPerFiveLaps` | integer | 5, 6, 7, 8, or 9 at tiers 1 through 5 |
| `travelWindowDegrees` | integer | 1800 degrees, equivalent to five full player revolutions |
| `targetSpacingDegrees` | finite positive angular distance | `min(350, travelWindowDegrees / encountersPerFiveLaps)`; 350, 300, 257.142…, 225, or 200 degrees |

**Validation**: Targets are bounded to the five Standard tiers and do not alter speed, visibility leads, response windows, or the existing visible-solid and density limits. Stable-tier target spacing is always below 360 degrees and ranges from 200 to 350 degrees. Each target window is 1800 degrees, with response points counted in `(start, end]`; the initial run window includes its starting position. Admission independently enforces the rolling one-to-two-per-lap limits, including during tier transitions.

## Encounter Response Point

An admitted encounter's earliest required safe-response start or grounded passage/contact demand, represented on the player's unwrapped forward-travel axis.

| Field | Type | Rule |
|---|---|---|
| `encounterId` | unique runtime identifier | References one committed encounter; a compound encounter has one ID and counts once |
| `responseDemandMs` | finite active-run timestamp | Existing certified response demand |
| `responseTravelDegrees` | finite unwrapped angle | Player angle along the certificate speed path at `responseDemandMs` |
| `tier` | integer | Tier at response demand, from the certificate's speed path |
| `solidCount` | positive integer | Number of constituent solids; used for existing visual-density constraints, not cadence count |

**Validation**: Points are strictly ordered along the run's forward-travel axis. Consecutive points are less than 360 degrees apart, and no rolling 360-degree interval may contain more than two points. The first point is no later than 360 degrees of travel from run start. Pauses or excluded active time do not create traveled angle.

## Cadence Schedule State

Runtime planner state that determines where the next response point is due.

| Field | Type | Rule |
|---|---|---|
| `tier` | integer | Current Standard tier 1–5 |
| `tierWindowStartTravelDegrees` | finite unwrapped angle | Exact angle at which the current tier became active; zero for a fresh run |
| `tierWindowEndTravelDegrees` | finite unwrapped angle | `tierWindowStartTravelDegrees + 1800` |
| `lastCommittedResponseTravelDegrees` | finite unwrapped angle or null | Latest committed point; null before the opening |
| `nextTargetTravelDegrees` | finite unwrapped angle | Next desired response point, derived from tier target and current cadence phase |
| `cadencePhaseDegrees` | finite angle | Runtime phase used to distribute targets without a backlog burst |
| `committedPoints` | ordered list of `Encounter Response Point` | Only admitted route-certified encounters |
| `cadenceFailure` | boolean | True only when no eligible candidate remains before the cadence/lead deadline and the Standard run must end explicitly |

**Validation**:

- Fresh Standard runs reset cadence phase and committed points.
- Stable-tier targets produce at least 5/6/7/8/9 response points in `(tierWindowStartTravelDegrees, tierWindowEndTravelDegrees]` at tiers 1–5, respectively, and distribute them throughout the window.
- A tier change preserves committed points for rolling constraints, sets the new tier window start to the exact transition angle, resets cadence phase at that anchor, and counts only later response points toward the new tier minimum. Previous tier shortfall is discarded.
- Every rolling 360-degree interval has at least one and at most two response points. Consecutive response points are strictly less than 360 degrees apart.
- Candidate selection starts early enough for the selected certificate to preserve its tier visibility lead and render-frame guard. For one scheduler checkpoint, each currently eligible pattern is evaluated at most once in randomized order.
- A candidate may be retried only while its certified response demand can remain strictly before `lastCommittedResponseTravelDegrees + 360` and its visibility lead and warning deadlines remain satisfiable. For the opening, its response demand must remain at or before 360 degrees from run start. The latest admissible checkpoint is candidate-specific and is the last checkpoint satisfying both its angular bound and certificate lead/warning deadlines.
- If no eligible candidate remains admissible, set `cadenceFailure` and end the Standard run; do not commit an unsafe route, silently miss cadence, or defer indefinitely. A failed attempt before that deadline does not mutate committed points, target phase, queue, or pacing history and cannot create accumulated catch-up debt.
- A proposal commits only after the existing atomic schedule admits the complete candidate sequence with valid warnings, tier lead, visible caps, density checks, and safe route proof.

## Relationships and State Changes

- One Standard run owns one `Cadence Schedule State`; a restart creates a fresh state.
- Each committed encounter yields one `Encounter Response Point`.
- A compound encounter contributes one response point but all of its solids remain in the existing visible-solid and rolling-density calculations.
- A cadence candidate transitions from `proposed` to `committed` only after route/schedule admission succeeds. Failed attempts leave committed state unchanged; retries use the same due target and stop when no candidate-specific deadline remains.
- Standard run lifecycle transitions from `active` to `ended` with a cadence-failure reason if all safe candidates miss their admissible checkpoints; the reason is surfaced through the existing accessible status/results flow. Simplified never enters this state.
- Simplified runs do not create or consult Standard cadence state.
