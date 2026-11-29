# Data Model: Prevent Obstacle Overlap

All data is transient. Extend existing placement and certificate logic rather than adding persistent records or a second set of game objects.

| Entity | Fields and relationships | Invariants |
|--------|--------------------------|------------|
| Placed obstacle | Existing solid ID, catalog variant, reference angle/time, angular rate and owning encounter; visibility start/end on the active clock. | Each distinct solid has a distinct ID within a proposed queue. Pose inputs and bounds are finite; start precedes end. Normalize only for evaluating rotation, not for clock or lifetime arithmetic. |
| Collision region | One evaluated polygon per placed obstacle at a given active time, in normalized track coordinates. | Same region used for existing player-contact evaluation. Two concurrently active solids must not intersect or touch. |
| Visual footprint | The evaluated polygon plus a conservative renderer budget covering outward draw extent and raster tolerance. | Encloses the visible silhouette and collision polygon across supported projections. Renderer changes must stay within the same budget or trigger recertification of the bound before release. |
| Pair clearance result | Two distinct placements, their shared lifetime from the later start to the earlier end, and an outcome: separated, conflict, or unproven. | Intervals are half-open; zero shared duration needs no test. A non-empty interval must be proven clear throughout, not only at sampled poses. Conservative proof may include the closing endpoint. Conflict and unproven both disqualify the proposal. |
| Encounter and queue proposal | One existing route certificate per encounter; one or more individually placed solids; proposed visibility extensions, warning timings, and pacing/cadence reservations. | Separation applies both within and between encounters. Every existing warning, lead, route, visible-cap and pacing constraint still applies. |

## Lifecycle

1. **Proposed**: Build the candidate(s) and calculate the final visibility intervals, with neighboring placements included. A schedule change re-enters this step using the proposed new geometry and intervals.
2. **Certified and committed**: A successful proposal passes both existing route/scheduling checks and pair separation. Apply its changes together. An unsuccessful proposal leaves the published queue and existing reservations intact, apart from normal passage of time and the existing retry or failure state.
3. **Active and visible**: Evaluate each committed placement on the active clock. Pause freezes that clock. Render reports supply evidence of actual appearance; they are not collision certificates or permission to expose an uncertified placement.
4. **Retired**: Stop evaluating that solid for contact and drawing at its existing end of life. Retirement does not alter cooldown, cue, or scoring rules.
