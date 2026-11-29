# Research: Gameplay Pacing and Visual Refinement

## Decisions

### D1. Measure the lead from first visible playfield rendering to the certified response demand

- **Decision**: The relevant start time is the first frame where a solid's complete catalog silhouette is rendered at full opacity on the playfield, without clipping or occlusion. Its end time is the earlier of the certified action-window opening and the earliest certified grounded passage or contact that requires action. Require at least 800 ms at Standard tier 1, 400 ms at tier 5, and use the explicit monotonic target `[800, 700, 600, 500, 400]` ms for tiers 1–5.
- **Rationale**: `RouteCertificate` already exposes `responseEntryMs`, action-window timing, and per-solid `visibleFromMs`/`visibleUntilMs`; the run only emits solids inside their certified visibility interval. `entryMs` is currently bounded by the warning deadline, so warning publication time alone is not proof of actual lead. A candidate must not be admitted unless its actual rendered visibility interval satisfies its tier target.
- **Alternatives considered**: Counting a warning/cue or a separate preview as visibility was rejected because FR-002 explicitly requires actual playfield rendering. Reusing the current `entryMs` unchanged was rejected because it can be too late to guarantee the specified tier lead. A constant 800 ms lead at all tiers was not selected; the specification defines descending minimum targets of 800, 700, 600, 500, and 400 ms for tiers 1–5.

### D2. Treat the on-ring queue as the upcoming sequence; do not create a second preview system

- **Decision**: Use distinct certified encounters currently rendered on the playfield as the upcoming sequence. Maintain a bounded scheduling lookahead sufficient to expose one, two, or three encounters by Standard tier (1; 2–3; 4–5); a compound encounter counts once toward this sequence while each constituent solid counts separately toward the existing per-tier cap at every visibility boundary.
- **Rationale**: The specification excludes off-playfield previews from its lead guarantee and requires a tier-specific count of distinct encounters, while separately limiting the number of visible solids. Each compound encounter counts once toward the sequence count, and each constituent solid counts toward the visible-solid cap. Existing `plan()` already validates warning ordering, route compatibility, and overlapping solid counts. Extending that shared mechanism avoids a parallel presentation path that could disagree with the game scene or certified timeline.
- **Alternatives considered**: A HUD/forecast list was rejected as a replacement for the on-ring queue because it could satisfy neither actual visibility lead nor the playfield sequence requirement. A general procedural pattern system was rejected as unnecessary and would enlarge the certification surface.

### D3. Randomize only complete, bounded certified openings

- **Decision**: Build candidate first-three encounter sequences from eligible Standard patterns and certified placements. For each adjacent pattern pair, test directed clockwise center-to-center angular gaps from `5°` through `355°` in `5°` increments. The baseline is the smallest tested gap appearing in a whole-sequence-certified placement at the actual tier speed and response lead. Add exactly `0°`, `10°`, or `20°` only if the resulting gap remains in `5°`–`355°`, then certify the complete resulting sequence again; normalize actual gaps to the nearest `5°` for signature comparisons. Select among complete candidates using an injectable random source; use a production random source for independent attempts. Admit an opening only if the schedule accepts every candidate and all transitions, warning deadlines/order, lead intervals, safe windows, visibility caps, and tier-five pacing checks pass. If a candidate fails, reject it and try another finite candidate or defer admission; never relax constraints.
- **Rationale**: `createCertifiedRun` currently chooses patterns and phase offsets cyclically, while `createCertifiedSchedule` already provides the authoritative route admission and multi-approach checks. Deterministic injection makes diversity and safety tests repeatable without persisting a seed or adding a service.
- **Alternatives considered**: Unbounded random placement was rejected because arbitrary gaps or pattern combinations are not certified. Persisted seeds were rejected because they add storage/schema behavior without serving a requirement. Changing collision or input rules to make a candidate fit was rejected by FR-006.

### D4. Keep visual shape and certified shape in the existing catalog

- **Decision**: Change the Tower's single outline in `OBSTACLE_CATALOG` and have both rendering and route proof continue to consume that outline. Remove the ball's triangle in `GameScene` without changing the circular gameplay/contact geometry; if static identification needs reinforcement, use a small non-triangular mark and verify both motion settings and palettes.
- **Rationale**: `evaluatePlacedObstacle` and `certifyRoute` both derive obstacle points from the same catalog, so changing only artwork would create a collision/rendering mismatch. The current ball is rendered as a circle, with its triangular surface mark added only by `GameScene`; the mark is not part of collision geometry.
- **Alternatives considered**: Duplicating the Tower outline in a renderer was rejected because the visual and certified shapes could drift. Changing collision radius or player contact was rejected because the specification requires gameplay geometry to remain unchanged.

### D5. Reuse existing technology and validate at project-supported viewports

- **Decision**: Add no dependencies or storage. Keep gameplay rules in TypeScript, draw via the existing Phaser Canvas scene, and validate using Vitest and Playwright's supported browser/device projects at 390 × 844, 844 × 390, and 1440 × 900.
- **Rationale**: The repository already has deterministic simulation boundaries, certified rule tests, scene rendering, and supported browser matrices. The constitution requires responsive and accessible validation but no new technology or storage is needed.
- **Alternatives considered**: A new animation/gameplay library, backend scheduler, or persisted history was rejected as unnecessary and inconsistent with the client-only initial release.

### D6. Verify frame-rate performance under a defined maximum-tier workload

- **Decision**: Measure a 60-second Standard tier-five run on any physical phone running Chrome at 390 × 844 while three solids are visible. Pass when at least 95% of animation-frame intervals are no longer than 16.7 ms; record the phone model and browser version. If no physical phone is available, mark the check Not Run and leave the performance criterion unvalidated. Verify candidate enumeration and route certification occur only at bounded scheduler admissions, not once per rendered frame.
- **Rationale**: The plan already requires representative-device 60 FPS performance and excludes selection/certification work from per-frame React updates, but without a device, workload, sampling window, and threshold that goal cannot be verified consistently.
- **Alternatives considered**: Desktop-only timing was rejected because it does not represent the target phone. An unconstrained “feels smooth” review was rejected because it has no reproducible pass condition. Emulation does not substitute for the physical-phone result.

## Repository Evidence

- `src/modes/endless/run/certified-run.ts`: attempt startup, current cyclic eligible-pattern selection, encounter admission, and frame emission.
- `src/modes/endless/rules/certified-schedule.ts`: candidate route admission, warning planning, visibility caps, route ordering, and tier-five pacing validation.
- `src/modes/endless/rules/route-certificates.ts`: certified action windows, response-entry/exit times, visibility bounds, and collision proof.
- `src/modes/endless/rules/profiles.ts`: Standard tier speeds, per-tier visible caps, response-window minimum, rolling-density cap, and encounter gap.
- `src/modes/endless/rules/obstacle-catalog.ts`: shared obstacle outline for rendering and certification.
- `src/playfield/rendering/GameScene.ts`: actual playfield drawing, player ball circle, and current triangle mark.
- `src/game/types/simulation.ts`: shared frame and evaluated-solid contracts consumed by the scene.

No external technology research or dependency selection was necessary; the design reuses the repository's existing certified scheduler and render/test stack.
