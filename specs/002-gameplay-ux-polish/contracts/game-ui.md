# UI Contract: Full-Screen Endless Run Polish

This contract extends the [baseline UI contract](../../001-endless-run/contracts/game-ui.md). The existing page remains the only game entry point; no new public API or URL is needed.

| View | Observable behavior |
| --- | --- |
| Ready game | Centered circular playfield, named Start and Settings controls, and a discoverable jump instruction. Start focuses Jump. |
| Active game | Ring and player are the focal point. The compact HUD shows the current score, essential run status, and named Pause and Settings actions. The discoverable, named Jump target (Space or touch press/release) and on-demand score control remain reachable without page scrolling; they are not removed by the HUD limit. Navigation controls do not jump. No settings options, pause panel, or expanded records table during play. |
| Pause | Named view with frozen score, Resume and Settings. Selecting Pause from Active moves focus to the Pause heading, not to the hidden Jump target. Back from Settings instead focuses the Settings control. No gameplay input is accepted while paused. During the ready countdown, prevent duplicate Resume or opening Settings; backgrounding cancels it. Only explicit Resume restores active play, with focus on Jump before it advances. |
| Settings | Named view with high contrast, reduced motion and Resume Assistance controls, plus Back. Focus the Settings heading on entry. Opening from active play pauses the run before displaying Settings. Back from a run returns to Pause and focuses its Settings control; Back from Ready returns to Ready and focuses its Settings control. Hidden views are not in the focus order or accessibility tree. |
| Results | Focus the Results heading on entry after a collision. Show final score, Restart, local records and a labeled name field for qualifying results only. Restart starts a fresh attempt at zero without reloading or clearing settings or saved records. Retain the save and storage-failure behavior from the baseline. If the view is short or the software keyboard opens, the form and controls remain reachable. |

The playfield fits inside the safe usable viewport in portrait, landscape and desktop layouts. Resize preserves the same run and upcoming encounter. Both barriers are anchored and oriented relative to the ring, distinguishable without color, and visibly match the outcome of jump clearance or collision.

Icon-only actions have English accessible names, visible keyboard focus and usable touch targets. Run, obstacle, score and record announcements stay available across view switches without reciting each score increment. Pending warnings and markers follow the existing cue and assistance rules. High contrast preserves baseline WCAG 2.2 AA contrast minimums; reduced motion removes decorative motion without changing input, collision, active time, or scoring.
