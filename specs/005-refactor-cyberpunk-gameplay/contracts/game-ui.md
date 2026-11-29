# Game UI and Accessibility Contract

| Surface | Required behavior |
| --- | --- |
| Ready / Results | Label the applicable profile. Ready shows the next selection; Results shows and submits the completed attempt's actual profile. Leaderboards identify the current category and never mix ranks. |
| Active | Keep the entire ring, ball, hazards and unobscured HUD. Keep Space and a named Jump target usable with mouse and touch. Jump is the only movement input; the ball rolls on the track without input. Ignore repeats and navigation events, release only the owning input, and clear it on loss of capture, cancellation, pause or focus loss. |
| Pause | Preserve existing heading, score, focus and explicit Resume. No Track coverage in Pause; preserve it for Active. Settings and Rules cannot resume the run. |
| Settings / Accessibility | Standard or Simplified selection explains that it affects the next attempt; independent On-screen obstacle notices toggle and existing settings. Both new preferences persist locally. |
| Rules | Separate, named reading view from Settings. Focus the heading on entry and Rules trigger on return. Explain Jump, its hold durations, when to stay grounded without input, each variant, compound names, timing, and profile differences. Keep instructions in Rules, not in encounter announcements. |

## Notices and assistive feedback

- Visible center warning shows obstacle names only, e.g. `Kiosk and High Aircraft`; visually distinguish it from the timing signal. When hidden, render no center notice or associated visual marker; nonvisual obstacle announcements and response timing still work.
- Keep persistent, independently testable nonvisual warning and timing outputs. A warning speaks only the names; timing speaks a distinct neutral label such as `Timing marker now`, not an input command. Repeat a warning on a renewed approach even with identical text; do not announce each frame or every score update. Preserve an on-demand readable score and existing cue sound preference behavior.
- Publish each warning to the app outputs in the certified order, including when multiple warnings are due in one update; a queued but unpublished warning does not start the lead. The accessibility output is published even when the visual output is disabled. Browser assertions establish publication to the app's accessibility surface; verify actual spoken ordering, repeated names and timing separately using NVDA/Firefox.
- In the browser regression, use two distinct certified Standard warnings due at the same active instant in one update. Observe two individual publications at the accessibility output, in order and without collapsing them into one message. Run with on-screen notices enabled and disabled; in the disabled case no center notice is shown.
- Publish the opening marker at its certified boundary before the simulation can advance past it, even with on-screen notices disabled or after a renewed approach. Publication does not wait for speech to finish.

## Visual and responsive acceptance

- Reference viewports: 390 x 844, 844 x 390, 1440 x 900. Name actionable controls, preserve visible focus, and verify 44 x 44 minimum target size. Permit content scrolling inside Rules where needed; no page-level scrolling in Ready or Active. Resize never changes the run, including input ownership unless the input itself is cancelled.
- Use three building silhouettes (low block, stepped tower, tall spire) and a detached craft silhouette with clearly identifiable altitude. Design decorative elements to sit inside or apart from collision outlines. Check grayscale, and test actual adjacent pixels in all four appearance combinations: 4.5:1 text, 7:1 primary text in High Contrast, 3:1 essential boundaries, controls and focus.
- Use an asymmetric marking that visibly rotates with active track distance and freezes on Pause. Reduced Motion keeps the static marking but removes decorative rotation, trail and any speed-linked animation. Verify the ball and contact stay consistent on the track, in the air, and across motion settings.
