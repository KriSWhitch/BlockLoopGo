# UI Contract: Refine Circular Gameplay

No server interface is introduced. This is the browser-facing behavior and accessibility contract.

| View | Presentation and actions | Focus |
| --- | --- | --- |
| Ready | Full ring and existing Start instructions; gear labelled **Settings**. Opening Settings does not start a run. | Start moves focus to the Active playfield target. |
| Active | Named **Jump** target covering the playable area, with discoverable press/hold instructions and visible focus. Support primary mouse and touch press/release, Space, and an accessible activation fallback. Show a plain **Score** label and total, not a clickable statistic. Offer **Read current score** independently to assistive technology and keyboard users. Include a labelled **Track coverage** percentage as readable text. Show icon controls labelled **Pause** and **Settings**. | Jump target receives focus on Start/Resume/Restart. Navigation remains separate; Space on a focused control activates only that control. Never hijack assistive-technology activation or editable content. |
| Pause | Game is frozen. Play icon labelled **Resume**, gear labelled **Settings**. Preserve existing explicit countdown and assistance rules. Moving focus, reading score, or opening Settings does not resume play. | Focus Pause heading on entry; after Back from Settings return to the Pause gear. |
| Settings | **Theme** offers **Dark** and **Light**; **High Contrast** remains independent, alongside existing accessibility preferences. Use a solid detectable panel boundary; do not rely on shadow. **Back** returns to the origin, or Pause if opened during Active. | Focus Settings heading on entry; Back restores focus on the appropriate gear. |
| Results | Final total includes only earned bonuses; retain Restart and local record flows. | Focus Results heading on entry, then use normal tab order. |

Icon buttons have visible focus, accessible names and at least 44 × 44 CSS-pixel targets; icon artwork is not a second accessible object. Gameplay input ownership ends on key/pointer release, cancellation, lost capture, blur, backgrounding, or exit from Active. Merely returning from these transitions does not generate a jump.

## Visible and spoken feedback

- **Appearance**: All four theme/contrast combinations use the same contrast requirements from FR-003. The ring is one neutral band plus a distinguishable painted overlay; coverage and low/tall obstacles remain distinguishable without hue. No decoration expands the collision silhouette.
- **Motion**: The fading trail follows the recent trajectory, including takeoff and landing. Reduced Motion removes only the decoration, not simulation motion or cues.
- **Run information**: Preserve obstacle pattern warnings and the existing timing marker. The score and coverage values are readable without continuous live announcements. The explicit score action reads the current total, not the last rendered increment.
- **Completion**: Brief visible and polite spoken acknowledgement, e.g. **Track complete. +50 points.** Announce each cycle once, including consecutive completions with identical text, without replacing an imminent obstacle cue. Coverage resets immediately; do not hold scoring until the acknowledgement finishes.
- **Responsive layout**: At all three required viewport sizes, keep the full ring, score and essential controls visible in Ready and Active. Resize and rotation preserve the attempt.
