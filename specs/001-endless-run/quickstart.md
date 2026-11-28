# Quickstart: Validate Endless Run Gameplay

## Prerequisites

Run from the repository root **after implementation provides the Next.js scaffold, npm lockfile, and test scripts below**. Use the supported Node/npm versions recorded by that scaffold. Use a keyboard, physical Android and iOS devices for touch checks, and NVDA with Firefox on Windows for the no-visual playthrough.

## Run and Build

```powershell
npm ci
npx playwright install chromium firefox webkit
npm run test:unit
npm run test:e2e
npm run build
```

The planned test scripts run Vitest and Playwright respectively. All tests must pass. Build must write `out/`; for a static-only smoke test run `npx --yes serve out --listen 4173`, then open `http://localhost:4173` and confirm the same game loads without a Next.js runtime server. For interactive verification during development, run `npm run dev`. For physical-device checks, use a reachable HTTP origin on the local network.

## Acceptance Runs

| Coverage | Exercise and expected result |
| --- | --- |
| SC-001, SC-002, SC-006 | Start, clear a low barrier, hold to clear a tall barrier, pause, resume, collide and restart. Score advances during normal active play, freezes during pause and any extra assisted approach time, and continues increasing after that extra time. Pause freezes the encounter and restart starts at zero. Repeat on keyboard and real touch; holding beyond the cap adds no height or duration. Resize during play without resetting the run. |
| SC-003, SC-010 | Drive the active clock past all tier thresholds in a deterministic test. Cross a threshold during a scheduled encounter: its speed, timing and pattern stay fixed, and the next scheduled encounter uses the new tier. Verify both patterns, distinct jump demands, the tier-five cap, and collision detection across frame intervals. |
| SC-004 | Test a table with nine entries, then a full table. Reject blank names and equal-to-tenth scores; a strictly higher score displaces the prior tenth. Reload on the same origin. Block both reads and writes and verify play continues with a persistence notice. In a separate case, seed a saved record, allow reads but block writes, then select Start: play begins, the persistence notice appears before any score submission, and the saved record remains readable and unchanged. |
| SC-005, SC-007, SC-008 | Identify states and obstacle types without their colors. Toggle high contrast and reduced motion; confirm the ball trail, track trace, shake and decorative transitions disappear in reduced motion without changing timed play. Reload and verify settings persist. |
| SC-009 | Switch tabs during an approaching obstacle, and background the app on a real phone. Wait, return and verify no score or obstacle progress occurred and Resume is required. |
| SC-011 | Run the screen-reader procedure below. Browser tests may assert semantic names, focus, cue text and event deadlines, but cannot verify what the player hears. |

## Screen-Reader Release Check

On Windows with NVDA and Firefox, use only keyboard and nonvisual cues. Start a run, read the current score on demand, and clear both patterns by following the spoken pattern/response and timing marker. Pause after a warning, then resume and confirm that the warning is usable again. Deliberately miss an obstacle, hear the new state, read the final score, and restart without using visual information. For the final check only, also enter a valid qualifying score on a clean profile and review its rank, name and score.

To repeat at tier 5, run `npm run test:at:tier5` after the test launcher is implemented and open the printed loopback URL in Firefox with NVDA active. Select Start to begin the deterministic tier-five run with both barrier patterns. This entry point must be absent from the public static build.

Verify Resume Assistance is off by default and that unassisted Resume preserves position and encounter timing. Enable it. Use the recommended jump-start window signaled by the audio marker (tap for the low barrier, maximum hold for the tall barrier). Pause before that window, near its closing edge before jumping, during a jump, and after the window closes. Only the second case gets a full new approach to the same obstacle. On that approach, understand the warning before the new window opens, hear its timing marker, and clear the barrier; verify the score stays fixed for the extra approach time and then continues normally. Repeat with both barrier patterns and confirm that repeated pauses do not add points for added delays. For the final check only, reload to verify the preference persists when storage is available.

Every warning for a new or reopened window must be understood before the player must act, without per-increment score chatter. Record browser, OS, NVDA and device versions, missed or late cues, and whether both patterns were cleared. A late cue on a new or reopened window fails the check. See [UI contract](contracts/game-ui.md).