# UI Contract: Endless Run Gameplay

This contract describes the public game interface. The feature exposes no backend, account or synchronization API.

| State or action | Observable behavior |
| --- | --- |
| Ready / Start | Start is named and operable by keyboard or touch. Jump input is discoverable before play. Starting activates the run, announces its state and moves keyboard focus to Jump. |
| Active / Jump | Space on the focused Jump control or touch press/release drives the same bounded hold. Provide an accessible on-demand way to read the current score without moving focus out of gameplay; do not announce each increment. |
| Upcoming obstacle | The playfield distinguishes barrier types by shape, not just color. The screen reader receives a separate pattern and response announcement for each obstacle before the action window. A short timing marker indicates when to jump. The warning does not take focus. |
| Pause / background | Pause freezes the run. A backgrounded run requires Resume even after returning; the paused view exposes the current score. |
| Resume | Return focus to Jump before the same run can advance. Repeat a pending warning during the ready interval in [research.md](../research.md). Continue at the paused position and timing by default. When Resume Assistance is enabled and the player paused within the start window for the obstacle's recommended jump without starting a jump for that obstacle, give a fresh approach to the same obstacle, warn again, and signal the full window. The audio timing cue marks the opening; both the opening and the latest valid start are included (see [FR-001](../spec.md#functional-requirements)). Do not change score or tier, award points for the extra time, or reset a started jump or an expired window. |
| Game over | Expose the final score, Restart, and the ranked table. Announce the state change once. A qualifying result offers a labeled player-name field; a nonqualifying result does not. Restart does not submit an unfinished form. |
| Save record | Reject blanks, announce an accepted record, and show rank, name and score in a semantic table. Distinguish an in-page save from a durable save when browser storage fails. |
| Accessibility settings | High contrast keeps state and patterns distinguishable without color; reduced motion omits decorative effects but preserves gameplay timing, movement and cues. Resume Assistance is a separate, locally persisted toggle, off by default and operable without a screen reader as well as with one. |

Controls and status text are in English. Keep the playfield and essential controls usable on phone-sized and larger layouts, including after viewport changes. See [data-model.md](../data-model.md) for state and persistence rules.