# Game Pacing and Appearance Contract

## Scope and compatibility

This contract refines the existing Endless Standard game and playfield. It does not add a mode, movement input, server interaction, persisted run data, record category, or obstacle collision behavior. Jump remains the only player-controlled movement; safe grounded passage requires no input. Existing Simplified behavior and accessible warning announcements remain supported.

## Standard tier presentation

| Standard tier | Minimum obstacle lead | Required distinct upcoming encounters | Maximum visible solids |
|---|---:|---:|---:|
| 1 | 800 ms | 1 | 1 |
| 2 | 700 ms | 2 | 2 |
| 3 | 600 ms | 2 | 2 |
| 4 | 500 ms | 3 | 3 |
| 5 | 400 ms | 3 | 3 |

These are the required minimum leads for tiers 1–5. A compound encounter counts once toward the upcoming-encounter count; each constituent solid counts separately toward the visible-solid cap.

### Lead measurement

- **Start**: earliest rendered frame on the playfield where the complete catalog silhouette is fully opaque, unclipped, and unobscured by another object. Obstacles are identified by their complete silhouettes. Cues, queued timestamps, and off-playfield previews do not count.
- **End**: earliest certified time at which the player must start a safe response: action-window opening for a required jump, or the earliest grounded angular passage/contact demand for a no-input passage. For a solid with more than one applicable certified demand, use the earliest.
- **Acceptance**: `end - start >= minimum obstacle lead` for every Standard obstacle and every tier. The first Standard encounter uses tier 1's 800 ms target.

The visible sequence is made of distinct encounters rendered on the track. A separate list or cue may supplement but cannot substitute for them. A compound encounter counts once toward the required upcoming encounter count, while each constituent solid counts separately toward the visible-solid cap. No frame may exceed the active tier's cap.

## Scheduling and randomization

1. Construct bounded candidates from profile-eligible existing patterns and safe relative placements.
2. Before committing any part of an opening, validate the complete candidate queue using the existing certified route, warning, action-window, lead, overlap/cap, and tier-five pacing rules, and prove at least one safe continuous Jump/no-input trajectory across the entire offered sequence. A held jump may clear close obstacles only when that complete trajectory is certified.
3. If any candidate fails, reject it and try another finite valid candidate or defer it. Do not silently relax a certificate, shorten a cue, or publish a warning out of order.
4. For each adjacent pattern pair, test directed clockwise center-to-center angular gaps from 5° through 355° in 5° increments. Define the baseline as the smallest tested gap appearing in a whole-sequence-certified placement at actual tier speed and response lead. Add exactly 0°, 10°, or 20° only when the result remains within 5°–355°, then certify the full resulting sequence again. An opening signature consists of the ordered first-three obstacle identities and each actual relative angular gap rounded to the nearest 5°. Tests use an injected deterministic random source; normal independent attempts use runtime randomness without persistence.
5. Keep selection bounded to the available certified set. There is no general procedural route authoring and no change to obstacle response rules.

## Shape and geometry

- The Tower's broad upper structure must sit above a narrower lower support. Both the renderer and route certificate consume the same catalog outline.
- Remove the ball's triangular surface decoration. Keep the existing circular contact geometry; the ball must remain distinguishable from the track without motion or color-only cues.
- Validate the same rendered silhouette and geometry for regular and Reduced Motion settings at 390 × 844, 844 × 390, and 1440 × 900.

## Verification interface

The implementation must expose stable test seams for deterministic run initialization and observation of emitted frames/certificates. Tests can then measure visible solids, response demand and opening signatures without relying on wall-clock timing. Browser acceptance additionally observes the actual rendered canvas to establish the first distinguishable frame; a certificate timestamp by itself is insufficient evidence.

## Performance acceptance

On any physical phone running Chrome at 390 × 844, run Standard tier five for 60 seconds with three solids visible. Pass if at least 95% of animation-frame intervals are at most 16.7 ms; record the phone model and browser version. Confirm candidate enumeration and route certification occur only during bounded scheduler admissions, not per animation frame. If no physical phone is available, mark this check **Not Run** and leave SC-006 unvalidated; emulation does not substitute for the physical-device result.
