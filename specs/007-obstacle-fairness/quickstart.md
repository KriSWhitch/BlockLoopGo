# Quickstart: Validate Fair Obstacle Pacing and Openings

## Prerequisites

- Node.js and the repository dependencies are installed.
- Run commands from the repository root.
- Use a controlled injected random source in tests; do not seed or persist production random state.

## Validation scenarios

### 1. Actual reaction time across tiers

1. Start a fresh Standard run for each tier and include every supported stationary, moving, and compound obstacle type.
2. Record the first canvas frame with each complete silhouette fully opaque, unclipped, and unobscured.
3. Compare that frame's active run time with the certified earliest safe-response start or grounded passage.
4. Repeat with a delayed update/frame and on a phone-sized and a larger supported viewport.

**Expected**: Every measured lead is at least 1000/900/800/700/600 ms at Standard tiers 1/2/3/4/5. The scheduler visibility timestamp is only a prediction. If the actual frame is late, defer unsafe response/collision timing by the shortfall only if all affected encounters and warnings remain certified; otherwise defer/reject the candidate. A queued visibility timestamp or warning cue does not count as visual proof.

In Standard, the active simulation clock accepts at most 50 ms of elapsed time per rendered frame, matching the certificate's 50 ms lead guard. Longer frame stalls do not fast-forward encounter timing past the next rendered frame; discarded wall-clock time is not counted as player reaction time. Simplified and legacy runs retain their existing frame-clock behavior. Confirm the first-frame evidence records the complete solid ID and that `visibleLeadMs` remains at or above that solid's `minimumLeadMs`.

### 2. First-three opening distribution

1. Create 20 independently initialized Standard attempts with a deterministic set of varied random samples.
2. Record the ordered pattern identities and each encounter's clockwise angular position relative to the starting position.
3. Round positions to the nearest 5 degrees and normalize 360 degrees to 0 for signatures.
4. For each of the three encounter ranks, classify positions in `[0,90)`, `[90,180)`, `[180,270)`, and `[270,360)` sectors.

**Expected**: At least eight distinct signatures, no signature more than four times, at least three distinct ordered identity sequences independently of position, and at least three sectors represented for each encounter rank. Every attempt's three-encounter opening passes whole-sequence certification; rejected candidates do not mutate the queue or pacing history.

### 3. Complete sequence safety and regressions

1. Exercise close and compound obstacles, moving aircraft, track-seam crossings, and transitions between tiers.
2. Verify each offered sequence has at least one complete safe Jump/no-input trajectory.
3. Verify tier leads, encounter counts, solid caps, warning order, and existing difficulty maxima.
4. Repeat relevant scenarios in Simplified and with accessibility announcements.

**Expected**: No sequence relies on combining individually safe encounters without a valid continuous route. Jump remains the only player-controlled movement; staying grounded is no input. Simplified and accessibility behavior remain unchanged.

### 4. First-play comprehension

Recruit 10 participants unfamiliar with the opening patterns. Give each participant one fresh Standard attempt and no coaching about the opening. Before each of the first three encounter deadlines, record whether the participant correctly names the encounter type and chooses a safe response under the existing Jump/no-input rules. Count a participant as successful only if both actions are correct and timely for all three encounters.

**Expected**: At least 8 of 10 participants succeed. An unavailable or unrun evaluation is **Not Run**, remains unverified, and does not pass SC-004.

## Commands

```powershell
npm run test:unit
npx playwright test
npm run typecheck
npm run build
```

Focus unit coverage in `certified-run`, `certified-schedule`, `encounter-feasibility`, and `simplified-encounters`; browser checks in `encounters.spec.ts` should record the complete first-visible silhouette and actual active-run timestamp.

Document viewport, tier, obstacle type, visible-frame time, response-demand time, and resulting lead for manual/browser measurements. Report unavailable manual evaluations as **Not Run**; do not count them as a pass.
