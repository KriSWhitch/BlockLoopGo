# Research: Refine Gameplay Presentation

Phase 0 findings are based on the existing source, tests, and feature 003 validation record. Numerical design examples below are starting points, not measured implementation results.

## Responsive layout and focus

**Decision**: Keep the React `RunPanel`, the accessible `JumpControl` button and the client-only Phaser host. Use a Tailwind header grid with equal side tracks and an independent center score. Reflow the HUD and supporting text for compact landscape, and size the playfield from the remaining usable space, including safe-area insets. Keep keyboard focus on Jump but draw its indicator around a bounded instruction or marker inside the playfield. Remove the coverage row from the Pause DOM without changing the model.

**Rationale**: The oversized jump button picks up the global `:focus-visible` perimeter when focused after Start/Resume or by pointer interaction. The button still provides a full touch target and usable keyboard semantics. A centered grid group prevents fluctuating title or score widths from shifting the score beside Settings.

**Alternatives considered**: Removing jump focus would regress keyboard access; absolute score positioning can overlap side groups. Uniformly scaling the desktop layout preserves the reported mobile problem.

**Evidence**: [JumpControl](../../src/features/endless-run/JumpControl.tsx), [RunPanel](../../src/features/endless-run/RunPanel.tsx), [global styles](../../src/app/globals.css), [accessibility tests](../../tests/e2e/accessibility.spec.ts).

## Solid geometry and phone size budget

**Decision**: Share a single set of normalized ball and convex hazard shapes between drawing and contact, fitted by a uniform scale and translation into the responsive playfield. Use one canonical geometry across viewports; solve the phone minimums by improving available layout space and tuning the shared normalized dimensions, not by inflating only rendered solids. Use the grounded ball orbit as the reference radius. Ground obstacles have a base tangent to the inner edge of the drawn track and extend inward; a detached winged silhouette provides a visibly safe ground lane.

**Rationale**: The old ball radius of `0.04` would require a 175 px projected radius to reach 14 px in diameter, before adding track thickness and space for the HUD. As a starting budget, a 132 px reference orbit with `0.055` ball radius, `0.092` track thickness and at least `0.092` solid tangential width yields 14.52, 12.14 and 12.14 px respectively. With the track starting at the outer edge of the grounded ball, the resulting outer diameter is about 303 px before separators, leaving about 87 px of vertical budget in 390 px landscape. Prove the actual bounding boxes and viewport-relative ratios with real HUD content before freezing dimensions. Use non-colliding outlines only as decoration; they do not count toward solid size floors.

**Alternatives considered**: Viewport-specific collision sizes break replay equivalence; visual-only solid clamps produce apparent hits that the solver does not agree with. A single convex bird is simpler than a compound collider. If a detailed wing mark is decorative, it must not look like additional solid area.

**Evidence**: [playfield geometry](../../src/features/endless-run/playfield-geometry.ts), [GameScene](../../src/features/endless-run/GameScene.ts), [continuous contact](../../src/features/endless-run/continuous-contact.ts).

## Jump and contact

**Decision**: Keep the existing piecewise-linear motion spans and split ascent and descent rates. Start tuning with 240 ms minimum ascent, 508 ms maximum ascent, ascent rate `0.0008` and descent rate `0.00105` normalized radii/ms. Derive and verify low/tall cue windows after tuning the shapes; do not copy the old windows. Run continuous contact against every relevant hazard in each motion span, before scoring or paint commits, and use the earliest confirmed contact.

**Rationale**: The baseline maximum hold is 460 ms of ascent plus 460 ms of descent, with apex `0.368`. This candidate gives apex `0.4064` (+10.43%), approximately 350.5 ms to descend from the baseline height (-23.8%), and about 895 ms total airtime. It leaves margin against rounding and retains linear-span interpolation and conservative solver bounds. These derivatives establish jump targets only, not obstacle clearance. A ground path must miss the bird while a reproducible airborne path must hit it.

**Alternatives considered**: A nonlinear gravity curve would require new motion interpolation and contact bounds; tuning the existing symmetric rate alone narrows both phases and changes timing on ascent. Endpoint-only contact would miss between-frame collisions.

**Evidence**: [motion spans](../../src/features/endless-run/motion-spans.ts), [cue windows](../../src/features/endless-run/cues.ts), [run](../../src/features/endless-run/run.ts), [prior contact and paint contract](../003-refine-circular-gameplay/spec.md).

## Encounter scheduling, cues, and assisted resume

**Decision**: Use a deterministic bounded generation horizon with ordered angular slots, explicit reveal/pass intervals, and separately scheduled warnings. Start prototyping with alternating jump and bird responses from tier 2, alternating low/tall on jump slots. Candidate center spacing is `0.4` turns at tiers 2-5, with visibility lead about `0.52` turns for a cap of two and `0.85` for a cap of three; validate using real trailing extents. Tier 1 keeps one visible barrier and introduces low before tall. Keep the existing tier triggers and speeds, then prove reveal counts, rolling lap mix, warning order, and clearances at steady tiers and transitions before freezing tables.

**Rationale**: The old 4-6 second spacing exceeds several lap durations; longer reveals alone cannot supply both responses every lap. At `0.4` turns per slot, the same response returns every `0.8` turns, below a full geometric lap, and tier 5 has 1,250 ms between centers. If `P` is the maximum trailing visible duration in turns and `L` the reveal lead, a candidate cap `N` is achieved when `(N-1) * spacing < L + P < N * spacing`; use exact pairwise boundaries for unequal silhouettes. A complete lap is a rolling 360-degree traversal of ordinary play at a single tier, not a paint completion. The candidate shifts barrier positions across successive laps instead of forcing jumps over the same arcs each lap; repeatable painting must still be demonstrated with the production schedule and solver.

**Decision**: Drive warnings from the next uncleared encounter, not from visibility. Derive continuous safe start windows of at least 100 ms and grounded bird clearance intervals against adjacent pairs using the production contact solver. Warn by the opening and at least 200 ms before the latest safe start, without interrupting the previous actionable cue. Keep placed hazard IDs and angular positions through tier changes; recalculate time projections for the new speed, with safe transition pairs. Do not evict visible hazards to enforce a cap. An eligible next barrier gets a fresh warning and full window; shift the pending approach as one group without changing encounter IDs or order. Repeat assistance without adding ordinary lap progress, score, paint, or tier advancement. Do not offer it for a bird or a started jump.

**Alternatives considered**: Independent random spawns or retiming just the next barrier can create impossible pairs, duplicated warnings, or priority reversals. Carrying unadjusted old wall-clock times across a speed change can desynchronize rendering and contact. A fixed per-lap arrangement can make some paint arcs permanently unreachable.

**Evidence**: [encounters](../../src/features/endless-run/encounters.ts), [cues](../../src/features/endless-run/cues.ts), [motion tests](../../tests/unit/motion-spans.test.ts), [paint tests](../../tests/unit/run-paint.test.ts).

## Palettes and trail

**Decision**: Keep the existing CSS custom properties shared by the DOM and Phaser. Tune standard Light for quieter surfaces and stronger hierarchy; use the independently selected High Contrast tokens for stricter primary text. Audit all four combinations using the actual adjacent surfaces, including obstacle separators on both states of the ring. Keep a bounded trail sampled from authoritative spans; render contiguous, overlapping or joined geometry with a monotonic width/opacity taper and a live head joined to the current projected ball.

**Rationale**: Theme/contrast settings already persist locally, and tests already provide a contrast harness. Actual rendered contrast and grayscale shapes matter more than token-to-token comparisons that are not visible adjacencies. A bounded trail does not add state to the simulation; shared projection and an explicit current head avoid resize drift and newest-point gaps. Pause freezes active time; Reduce Motion clears/skips the optional trail without changing game time.

**Alternatives considered**: A color-only hazard code fails grayscale checks. A second wall-clock animation or long history risks pause drift, variable-frame gaps and unnecessary allocation.

**Evidence**: [global palette styles](../../src/app/globals.css), [appearance tests](../../tests/e2e/appearance.spec.ts), [trail sampler](../../src/features/endless-run/trail.ts), [GameScene](../../src/features/endless-run/GameScene.ts), [browser storage](../../src/features/endless-run/storage.ts).
