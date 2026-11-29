# Quickstart: Validate Full-Screen Endless Run Polish

Run these checks from the repository root **after implementation**. Use the supported Node/npm versions in the [project README](../../README.md), a keyboard, physical Android Chrome and iOS Safari devices for touch checks, and NVDA with Firefox on Windows for nonvisual acceptance.

## Run and Build

```powershell
npm ci
npx playwright install chromium firefox webkit
npm run typecheck
npm run test:unit
npx playwright test --workers=4
npm run build
```

Expect the automated regression suite to pass; record any platform-specific skips and their reason. Confirm static output in `out/`, start a static server with `npx --yes serve out --listen 4173`, and open `http://localhost:4173`. Verify normal play works and no development fixture or state injection is exposed. To interact with the development build, run `npm run dev` and open `http://localhost:3000`. To test on a physical phone, serve the build at an address reachable on the local network; do not use the phone's `localhost` for the desktop server.

## Acceptance Runs

| Coverage | Exercise and expected outcome |
| --- | --- |
| SC-001 | Check all required viewport sizes: 390 x 844 phone portrait, 844 x 390 short phone landscape, and 1440 x 900 desktop (width x height in viewport pixels). In Ready and Active, verify that the full ring, score, and essential controls fit without clipping, overlap, or page-level scrolling. Start, resize or rotate, and continue the same encounter. |
| SC-002, SC-005 | Use keyboard and touch for Ready -> Settings -> Back; Start -> Pause -> Settings -> Back -> Resume; and Active -> Settings -> Back -> Resume. Verify one primary view, focus on the Pause heading when selecting Pause from Active, focus on the Settings heading at entry and on the correct Settings control on Back, unchanged score/encounter while paused, no jump from navigation, and explicit continuation. Background during active play and during the resume countdown, then return: no automatic resume or provisional assisted retiming. Separately, collide and verify focus on the Results heading, then Restart: new attempt at zero, no reload, settings and saved records retained. |
| SC-003, SC-004 | Check both rendered barriers at eight evenly spaced angles (45-degree steps). Check actual rendering alongside model results for a correctly timed tap against the low barrier, hold against the tall barrier, insufficient/late jump, and hold beyond the cap. Repeat with representative phone and desktop sizes and with high contrast. Use the viewport with the smallest track radius from SC-001 for the boundary checks in [T015 and T016](tasks.md#tests-for-user-story-3): exact tangency plus analytical under-clearance, and the rendered threshold pose plus the fixture pose 2 CSS pixels below it in inward displacement. The latter must visibly overlap. Neither check changes model thresholds; a model-only pass does not establish a visual pass. |
| SC-006 | Run existing score, tier, jump timing, announcements, pause, persistence and leaderboard regressions. Confirm reduced motion removes decorative motion only and saved settings are unchanged across reload. |

## Manual Release Checks

1. **Gameplay-only nonvisual acceptance (001 T036, SC-007)**: Run the [baseline screen-reader procedure](../001-endless-run/quickstart.md#screen-reader-release-check) with the redesigned views, including focus and both barrier cues at normal pace. Stop the regular dev server before running `npm run test:at:tier5`; open the printed loopback address in Firefox and repeat at tier five. Test the Resume Assistance cases and record any missed or late warning or marker.
2. **Full nonvisual acceptance (001 T034, SC-007)**: Use the same reference setup to exercise the complete run, navigate Pause and Settings without sight, verify Resume Assistance persists after reload, save a qualifying score, hear its record announcement and read rank/name/score in order. Record NVDA, browser, OS and device versions.
3. **Physical touch and profiling (001 T035, SC-007)**: Verify tap/hold, rotate, and foreground/background behavior on real Android Chrome and iOS Safari. Profile sustained active play on an available physical desktop and phone against the 60 FPS target, including an approaching obstacle and jump. Record model, OS, browser, viewport, display refresh rate, and measured frame-rate results for each. Treat emulation as layout/regression evidence, not physical measurements.

Record results for `002` separately from the [baseline report](../001-endless-run/validation-results.md), with explicit Pass, Fail or Not Run for each check. Do not mark the baseline or redesign manual gates complete without actual evidence.
