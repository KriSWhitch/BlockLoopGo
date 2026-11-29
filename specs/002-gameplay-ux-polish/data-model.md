# Data Model: Full-Screen Endless Run Polish

The [baseline data model](../001-endless-run/data-model.md) remains authoritative for simulation, scoring, difficulty, and persisted records. This feature adds transient presentation state and derived geometry only.

## Entities

| Entity | Fields | Relationships and invariants |
| --- | --- | --- |
| Run | Existing lifecycle, active/scoring clocks, player, encounter, score and tier | One run owner. Opening and closing views does not create, restart or advance a run. Advance only during visible active play. |
| View state | Primary view, Settings return target | Primary view is `game`, `pause`, `settings`, or `results`. Settings can return only to ready gameplay or Pause. The active Settings shortcut pauses before entry and returns to Pause. No view state is persisted. |
| Resume countdown | Pending resume, remaining time, optional provisional assistance | Exists only in Pause. Keep run time frozen; announce the pending warning during the ready interval as specified in the baseline. Commit eligible assistance once, on successful visible resume. Cancel on backgrounding or teardown, without retaining provisional timing or scoring changes. |
| Playfield geometry | Available bounds, center, track radius, player position and effective ball radius, optional barrier footprint | Derived from current layout and run state; recomputed on resize without changing the model. The same angle basis and track-radius units apply to both player and barrier. |
| Local settings and records | Existing versions, settings and Top 10 | Same storage keys and validation as in `001`. View navigation has no bearing on score submission or persistence. |

## Allowed Transitions

| Action | Before -> after | Effect |
| --- | --- | --- |
| Start | Ready game -> active game | Start a new run and focus Jump. |
| Pause or hide | Active game -> pause | Freeze the run and release jump input. If the player selects Pause, focus the Pause heading. Showing the document again does not resume. |
| Open Settings | Ready game -> settings; pause -> settings; active game -> settings | From active play, apply Pause first. Store the Ready or Pause return target and focus the Settings heading. Settings is unavailable during the resume countdown. |
| Back from Settings | Settings -> ready game or pause | Return to the recorded view and its Settings trigger; apply no jump or resume action. |
| Resume | Pause -> pause countdown -> active game | Only visible completion of an explicit Resume returns to gameplay. Focus Jump and rebase time. If hidden mid-countdown, remain paused and require another explicit Resume. |
| Collision | Active game -> results | Freeze the final score, focus the Results heading and preserve the existing one-time qualifying submission flow. |
| Restart | Results -> active game | Discard an unfinished form, start a new attempt at zero without reloading or clearing preferences or saved records, and focus Jump. |

## Geometry Validation

- The grounded ball center lies on the ring; an offset of `d` track radii moves it inward by `d * trackRadius`. Short and maximum hold displacements retain their baseline relationship and cap.
- Barrier bases follow the encounter angle. Both shapes use a tangent along the ring and a radial axis toward the center. At aligned contact, the ball edge and barrier face are tangent at the modeled clearance threshold and overlap just below it. Size the visible ball and barrier together, including on the smallest required playfield; do not carry over a minimum ball size that prevents this. The existing physical clearance thresholds are unchanged.
- Keep the track, ball and barrier extents inside the available playfield. Geometry must remain consistent at cardinal and diagonal angles, after resizing, and when toggling presentation settings. Rendering does not become a second source of collision or timing rules.
