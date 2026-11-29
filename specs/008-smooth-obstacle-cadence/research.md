# Research: Smooth Obstacle Cadence

## Decisions

### 1. Measure cadence by the player's traveled angle at response demand

- **Decision**: Track each admitted encounter's response point on the unwrapped player-travel axis. Derive it from that encounter's certified `responseDemandMs` and speed path; do not schedule cadence only in milliseconds or by obstacle center.
- **Rationale**: Standard speed changes by tier, pauses and resume assistance affect active time, and patterns have different response offsets from their centers. The response-demand angle is the player-facing decision moment and gives a consistent lap measure.
- **Alternatives considered**: Center-angle spacing was rejected because encounters with different response windows would not produce evenly spaced decisions. Millisecond intervals were rejected because the same interval maps to different fractions of a lap at each tier.

### 2. Use a bounded five-lap tier cadence and evenly distribute response points

- **Decision**: For a stable tier, derive a target response-point interval as `min(350 degrees, 1800 degrees / encountersPerFiveLaps)`, where the profile targets are 5, 6, 7, 8, and 9. Resulting nominal spacings are 350, 300, about 257.14, 225, and 200 degrees. Starting at the target window's anchor, aim for a response at each successive interval; the end of the 1800-degree window is included. This yields at least the tier target within the window, while the 350-degree cap keeps the first and all consecutive gaps strictly below one lap. Every rolling 360-degree window uses `(start, end]`, and the initial run window also includes its starting position. At every tier change, rebase a fresh 1800-degree target window at that exact travel angle; only responses strictly after the anchor count toward the new tier target. Preserve all earlier committed responses for rolling constraints, but discard prior tier cadence shortfall instead of shifting targets or carrying debt.
- **Rationale**: This produces the measurable tier progression, prevents the observed multi-lap drought, and avoids a catch-up queue. The 350-degree cap provides a strict margin below one full lap at tier 1. Even spacing leaves no deliberate empty block followed by a cluster. Explicitly rebasing at transitions makes the acceptance window deterministic and prevents the prior tier's unfinished target from causing a burst. The rolling cap and route certificate keep local density and playability bounded.
- **Alternatives considered**: A fixed millisecond delay was rejected because it cannot enforce laps across changing speeds. Adding the entire tier's extra encounters at the transition was rejected because it creates a burst. Unbounded backlog catch-up after rejected candidates was rejected because it recreates the reported symptom.

### 3. Apply cadence requirements to response points, not only to queue length

- **Decision**: The admission planner evaluates each candidate's certified response point against the last committed point, the current tier target window, and all relevant rolling angular windows. Start candidate selection early enough that the certified response demand retains the tier lead plus the existing render-frame guard. At each scheduler checkpoint, examine each eligible pattern at most once in randomized order. A candidate's last admissible checkpoint is derived from its certified response demand: it must remain strictly before the angular bound (previous response angle + 360 degrees; opening response at or before 360 degrees) and its lead and warning deadlines must still be satisfiable. Commit only if warning feasibility, tier limits, route proof, target cadence, and rolling one-to-two-per-lap bounds all hold. If all eligible patterns fail, leave the schedule and cadence state unchanged and retry at later checkpoints only while at least one candidate remains admissible. Once none remains, end Standard with an explicit cadence-failure reason. Never commit a partial sequence, advance the target, relax safety, silently miss cadence, or queue missed target debt.
- **Rationale**: Queue count is lookahead inventory and can vary with visibility lead; it does not prove that the player receives decisions at a steady cadence. A finite per-checkpoint pattern pass bounds work. Candidate-specific deadlines tie retries to the actual route certificate instead of an arbitrary elapsed-time timeout. The explicit fail-closed run outcome resolves the impossible case where cadence and safety can no longer both be met; atomic admission prevents partial state from corrupting subsequent spacing.
- **Alternatives considered**: Counting every visible solid independently was rejected because compounds represent one decision point. Unlimited candidate retries in one scheduler pass were rejected because they make admission work unbounded. Continuing the run with an unsafe obstacle or a silent cadence miss was rejected; the spec chooses an explicit run end instead.

### 4. Preserve Standard lead and Simplified behavior

- **Decision**: Cadence changes only Standard scheduling. Reuse the 1000/900/800/700/600 ms Standard visibility certification, existing warning ordering, route proofs, visible-solid caps, and tier-five pacing checks. Keep Simplified selection and frame-clock semantics unchanged.
- **Rationale**: The user's feedback says the preceding fairness iteration made Standard playable; this feature should address empty laps without undoing that work or changing the accessibility-oriented mode.
- **Alternatives considered**: Reducing reaction lead or applying Standard cadence to Simplified was rejected as outside scope and contrary to existing requirements.

### 5. Separate cadence success from fail-closed termination

- **Decision**: Evaluate opening and rolling cadence success only in runs that remain active through the measured travel window. If every safe candidate misses its certified cadence/lead deadline, end Standard and announce cadence failure accessibly; count that run as a failed cadence run, never as a pass for the active-run criteria.
- **Rationale**: A safety-preserving run termination must not be misreported as meeting the obstacle cadence. Keeping success and failure-path acceptance separate makes both outcomes testable without encouraging unsafe obstacle admission.
- **Alternatives considered**: Counting a correct fail-closed termination as a cadence pass was rejected because no required response point was delivered. Continuing without an obstacle was rejected because it silently violates the cadence floor.

## Existing Project Evidence

- `src/modes/endless/run/certified-run.ts`: `admitNext()` currently advances an attempt counter after successful admission and bases spacing on elapsed milliseconds/reference time plus a three-phase offset. It can therefore delay or fail admissions without a player-angle cadence invariant. `clock.ordinaryAngle` records continuous scored player travel and is already used by the run snapshot/pacing history. `chooseOpening()` already bounds randomized opening search at 128 attempts; ongoing admissions currently select one pattern at a time, so cadence fallback must explicitly traverse the finite eligible pattern set.
- `src/modes/endless/rules/certified-schedule.ts`: `commitCandidates()` stages candidates and commits the queue/history only after `plan()` and tier-five checks succeed. The certificate exposes the response demand and speed path needed to calculate a decision point.
- `src/modes/endless/rules/route-certificates.ts`: Route certificates map each response demand to a tier speed segment and certify visibility lead, response window, collision clearance, and grounded transition.
- `src/modes/endless/types/endless.ts`, `src/modes/endless/run/certified-run.ts`, `src/modes/endless/screens/copy.ts`, and `src/modes/endless/screens/RunPanel.tsx`: Existing run state and accessible status-copy flow can surface an explicit Standard cadence-failure end reason without changing obstacle collision semantics.
- `src/modes/endless/rules/encounters.ts`: Tier-five density already uses player-angle anchors for rolling 360-degree windows, providing a precedent for lap-based limits.
- `src/modes/endless/rules/profiles.ts`: Standard has five bounded tiers, visibility leads of 1000/900/800/700/600 ms, visible-solid caps of 1/2/2/3/3, and tier-five density/spacing limits. Simplified has its own profile.
- `tests/unit/certified-run.test.ts` and `tests/unit/certified-schedule.test.ts`: Existing deterministic run and transactional admission tests can be extended to verify five-lap counts, `(start, end]` boundaries, tier-window rebasing, rolling intervals, finite alternative selection, candidate-specific retry deadlines, no-retry-after-deadline run termination, and failed-candidate atomicity.
- `tests/e2e/encounters.spec.ts`: Existing browser coverage exercises actual obstacle visibility and cue behavior; add scenarios observing initial Standard cadence, preserving first-visible lead, and exposing the explicit cadence-failure end status in an injected all-candidates-rejected case.

## Resolved Unknowns

No material technology or product unknowns remain. Lap units, fixed-tier cadence targets, rolling-window endpoints, compound counting, tier-transition rebasing, finite candidate alternatives, certificate-derived retry deadlines, separate active-run success and fail-closed criteria, safety admission, and unchanged Simplified behavior are defined in Feature 008 and its clarifications.
