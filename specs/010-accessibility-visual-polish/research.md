# Research: Accessibility Visual Refinement

## Resume Assistance

**Decision**: For an eligible assisted resume, return the player to a safe approach point before the same announced encounter. Preserve score, difficulty, painted progress, completed-lap rewards, encounter identity, and other promised encounters. Do not award points or paint for the replayed segment. If a safe setback cannot preserve neighbor windows or cadence, use ordinary Resume.

**Rationale**: The requested behavior is a safe setback, not merely continuing at the paused position or restarting the attempt. The current production path runs through `RunPanel`, `createCertifiedPresentation`, `createCertifiedRun`, and `certified-schedule`. The certified scheduler already checks that a renewed approach preserves route, warning, neighbor, and cadence constraints. The new behavior should retain those guards while making the safe point observable to the player.

**Alternatives considered**:

- Continue from the paused position while only delaying the same obstacle. Rejected because it does not meet the player's stated expectation of returning to a safe distance.
- Restart the whole attempt. Rejected because it would discard earned progress and is broader than requested.
- Force a setback even when it conflicts with other promised encounters. Rejected because it could break the existing safety and pacing guarantees.

## Obstacle Notices

**Decision**: Use two stages. The early warning names every obstacle and the needed response. For jump encounters, the existing opening/timing cue also serves as the near signal. For no-action encounters, publish a separate concise near signal at angular passage start, without implying a jump. Keep the visual notice toggle independent from spoken output.

**Rationale**: Existing cue publication is ordered and includes encounter identity, approach revision, and actual publication time. Reusing the opening cue avoids duplicate announcements while adding the missing proximity feedback for no-action encounters. Plain short text helps both novice and accessibility users.

**Alternatives considered**:

- Add a third cue for every encounter in addition to the timing cue. Rejected because it would repeat the same action moment and create unnecessary alert noise.
- Use the proximity cue as the first warning. Rejected because it would not give players enough time to understand the encounter.
- Let the visual toggle disable all announcements. Rejected because existing behavior and the feature specification require nonvisual information to remain available.

## Light Palette and Contrast

**Decision**: Redesign both Light variants using a coordinated light surface, readable track/paint distinction, distinct ball and obstacle fills, and a dark outline color independent of the surface color. Set each Dark outline to its existing surface color so its current rendered appearance is preserved. Validate text, non-text graphics, and keyboard focus against their respective contrast criteria.

**Rationale**: The current Phaser scene uses the playfield surface color for ball edging and obstacle details. In Light mode this produces pale marks against a pale surface, while the current paint and ball colors are dark and visually muddy. An independent outline token allows Light mode to use dark borders without changing Dark mode.

**Alternatives considered**:

- Derive the outline from the surface color. Rejected because that repeats the current white-outline problem in Light mode.
- Change only the ball fill. Rejected because track, obstacles, outlines, focus, and controls also need to remain distinguishable.
- Change Dark palettes together with Light palettes. Rejected because the user reports Dark mode is already satisfactory and asks to preserve it.

### W3C WCAG 2.2 References

- [1.4.3 Contrast (Minimum), Level AA](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html): 4.5:1 for normal text, with the documented large-text exception.
- [1.4.6 Contrast (Enhanced), Level AAA](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html): 7:1 for normal text. The project keeps this as its High Contrast text target.
- [1.4.11 Non-text Contrast, Level AA](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html): 3:1 for relevant graphical objects and user-interface component states against adjacent colors.
- [2.4.13 Focus Appearance, Level AAA](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html): the 3:1 focus-indicator contrast compares focused and unfocused states. The criterion also defines an indicator-area requirement. The project specification adopts the contrast requirement and does not claim complete 2.4.13 conformance based on contrast alone.

The ratios are thresholds, not rounded pass values. The 7:1 High Contrast target applies to text, not as a substitute for the separate 3:1 non-text checks.

## Performance Verification

**Decision**: Verify the existing 60 FPS target with a 60-second foreground production-build sample after a 5-second warm-up. Measure animation-frame intervals in the configured desktop Chromium project at 1440 × 900 and mobile Chromium project at 390 × 844, on the same unthrottled host. Pass when at least 95% of intervals are at most 16.7 ms and no interval exceeds 100 ms. Record the host, project, viewport, and measurements. The mobile project is emulated and does not claim physical-device performance.

**Rationale**: Browser frame rates vary with hardware and background load. Fixed viewports, the production build, a foreground tab, no CPU throttling, and a recorded host make the comparison reproducible without adding a performance dependency or a flaky CI threshold.

## Existing Project Choices

**Decision**: Keep the current React, Next.js, TypeScript, Tailwind CSS, Phaser, browser-local settings, Vitest, and Playwright stack. Add no dependencies, backend, or external runtime interface.

**Rationale**: The project already provides settings persistence, a certified schedule, cue publication, an accessible announcement region, CSS palette tokens, and browser/unit test runners.

**Alternatives considered**:

- Add a new color or accessibility package. Rejected because the palette and contrast checks can use existing CSS tokens and test utilities.
- Introduce remote settings or service-based resume state. Rejected because this client-only feature needs only transient run data and existing local preferences.
