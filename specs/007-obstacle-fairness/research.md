# Research: Fair Obstacle Pacing and Openings

## Decisions

### 1. Separate scheduled visibility prediction from observed visibility

- **Decision**: The scheduler's certified visibility time is a prediction only. Record the first rendered frame for each complete solid and measure lead from that frame to the earliest safe-response start or grounded passage. In Standard, the active simulation clock advances by no more than 50 ms per rendered frame, equal to the route certificate's render guard; longer frame stalls defer active encounter timing instead of catching up past a visibility boundary. Simplified and legacy runs retain their existing frame-clock behavior.
- **Rationale**: Scheduler timestamps and warning cues do not prove that the player could see the obstacle. The existing browser test samples canvas pixels and exposes active run time, while route certificates provide predicted response demand. Keeping these as separate values permits reproducible measurement and makes the runtime decision explicit.
- **Alternatives considered**: Treating scheduled `visibleFromMs` or cue time as observed visibility was rejected because rendering delay, clipping, opacity, or occlusion can make the obstacle unavailable to the player. Always shifting a late encounter without recertification was rejected because that could invalidate adjacent encounters or warnings. Counting the first matching pixel alone is insufficient; verify the complete silhouette.

### 2. Vary player-relative positions and ordered identities

- **Decision**: Represent each opening by the first three ordered pattern identities and each encounter's clockwise angular position relative to the player's starting position, rounded to the nearest 5 degrees. Across 20 controlled attempts, require at least eight complete signatures (no signature more than four times), at least three distinct ordered identity sequences independently of position, and at least three track sectors for each encounter rank.
- **Rationale**: The current opening selector samples pattern identities, evaluates gap candidates, and applies 0/10/20-degree corrections. Its existing signature contains pattern identities plus relative gaps, which can count openings as distinct while absolute encounter positions still cluster; likewise, position changes alone do not prove that identity order varies. Verify both dimensions independently.
- **Alternatives considered**: Reusing the relative-gap-only signature was rejected because it cannot detect repeated track locations. Random unvalidated placements were rejected because they could bypass route, timing, warning, cap, or tier progression guarantees.

### 3. Reuse whole-sequence certification as the admission boundary

- **Decision**: Keep the scheduler's atomic `admitSequence` and whole-sequence route proof as the final gate for every randomized candidate. Candidates that fail position, reaction-lead, safe trajectory, warning-order, or existing pacing constraints are rejected without partial queue/history mutation.
- **Rationale**: Existing route certification composes speed paths, safe response windows, warning plans, visible-solid caps, and tier-five pacing checks. Reusing the same admission boundary avoids a second, weaker definition of a playable opening.
- **Alternatives considered**: Certifying each pattern independently and then concatenating it was rejected because safe individual encounters do not prove a safe combined route. Relaxing established caps to gain more positions was rejected by the feature specification and Constitution IV.

### 4. Keep selection deterministic in tests and outside per-frame work

- **Decision**: Continue using an injectable random source for controlled tests and keep production selection state runtime-only. Evaluate bounded candidates during run initialization/admission, not during frame-by-frame rendering or React updates.
- **Rationale**: Deterministic random inputs make the 20-attempt distribution reproducible. The current run already selects an opening during `start()`, while rendering and movement advance separately.
- **Alternatives considered**: Persisting random seeds was rejected because attempts need no durable opening state. Selecting a new placement every frame was rejected because it would be expensive and make encounter behavior unstable.

## Existing Project Evidence

- `src/modes/endless/run/certified-run.ts`: `chooseOpening()` samples three pattern IDs, starts the first encounter at a fixed run-time offset, derives later placements from angular gaps, and defines its signature from ordered IDs and rounded gaps.
- `src/modes/endless/rules/certified-schedule.ts`: `admitSequence()` stages candidates before committing them; the shared plan checks continuity, warning publication, visibility lead/solid caps, and tier-five pacing.
- `src/modes/endless/rules/route-certificates.ts`: Existing route certificates carry visible intervals and response demands for encounter geometry and speed paths.
- `tests/unit/certified-run.test.ts`: Existing deterministic opening coverage checks eight signatures across 20 runs but does not assert angular position sector coverage or per-signature frequency.
- `tests/e2e/encounters.spec.ts`: Canvas regression coverage records obstacle-color pixels and active time across every Standard tier and phone-sized/larger viewports; unit coverage records per-solid first-render evidence.
- `specs/006-gameplay-pacing/spec.md`: The previous feature specified 800/700/600/500/400 ms leads. Feature 007 deliberately supersedes those values with 1000/900/800/700/600 ms to provide more recognition/decision time; retain the previous route, cap, and safety constraints.
- `specs/007-obstacle-fairness/spec.md`: SC-004 defines a manual 10-participant test, with each participant identifying and safely responding to all first three encounters; at least 8 must succeed, and Not Run is not a pass.

## Resolved Unknowns

No technology or product unknowns remain for planning. Position identity, quantization, signature frequency, sector coverage, observed-versus-predicted visibility, safe late-frame deferral, revised tier leads, participant evaluation, and player controls are specified by Feature 007.
