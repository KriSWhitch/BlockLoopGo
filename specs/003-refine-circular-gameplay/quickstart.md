# Quickstart: Validate Refine Circular Gameplay

Run from the repository root **after implementation**. Use Node.js 22.14.0+, npm 10.9.2+, and the Playwright browsers below. Manual checks require physical touch devices, NVDA/Firefox on Windows, and participants for the first-use check.

```powershell
npm ci
npx playwright install chromium firefox webkit
npm run typecheck
npm run test:unit
npm run test:e2e
npm run build
```

Expect the regression suite to pass; document any justified platform-specific skips. Run `npm run dev` and open `http://localhost:3000` for interactive checks. To check the static build, run `npx --yes serve out --listen 4173`, open `http://localhost:4173`, and confirm the normal game runs without development fixture injection. Use an address reachable on the LAN for physical phones.

| Criterion | Verification and expected result |
| --- | --- |
| **SC-001** | At 390 × 844, 844 × 390, and 1440 × 900, cycle Dark/Light with contrast both off and on. Measure rendered text, panel boundary, focus, icons and game colors against FR-003 at their actual adjacent backgrounds. Disable shadows for a boundary check and confirm that grayscale still distinguishes obstacles and coverage. Check Ready and Active for clipping, overlap and page scroll. Reload and verify persisted preferences; verify pre-feature settings preserve existing values and default to Dark. |
| **SC-002** | Run deterministic checks for both shapes at the four cardinal angles and across the turn seam, at normal and tier-5 speeds. Use the [contact acceptance probes](./research.md#continuous-circle-to-obstacle-contact) for tangency, near misses, and penetration at `ε/2`, `ε`, and `2ε`. Test direct and between-update hits with clear endpoints, and replay the same trajectories under different update partitions. Confirm recommended jump windows remain playable and cues precede contact. Compare the rendered shapes with repeatable model poses, including the smallest required playfield. |
| **SC-003** | Observe takeoff, apex and landing on phone and desktop. Confirm the trail follows the ball's path, freezes if visible during pause, clears on Restart and disappears in Reduced Motion. Repeat the same jump with Reduced Motion and expect identical clearance. |
| **SC-004** | Check mouse/touch tap and hold, Space, input cancellation, control activation and the score readout per the [UI contract](./contracts/game-ui.md). With five first-time participants, record whether each finds Settings, identifies the score as informational, and pauses/resumes without prompting within 30 seconds. Require at least four passes overall and at least two passes by participants with low vision. Run nonvisual checks below. |
| **SC-005** | In a deterministic run, jump over unpainted track, observe the gap persist across a lap boundary, then revisit it grounded. Verify 10/20/30/40/50-point completions at corresponding tiers, reset and immediate next-cycle travel. In one run starting at tier 1, reach tier 5 through normal survival scoring, then complete two cycles without collision, forced tier, or injected paint. Verify continued play cannot increase difficulty. The [tier-five fixture](./research.md#grounded-only-completion-feasibility) is useful for focused checks but does not replace this run. |
| **SC-006** | Verify pause, background, Settings, rotation and assisted approach preserve coverage as specified. Compare last-arc completion strictly before the final collision-time bracket, simultaneously with contact, after the bracket, and inside it with unresolved order. Probe both endpoints and replay with different update partitions. Only the first case earns a bonus and completion feedback; previously earned bonuses remain in every final score. Restart starts at zero while saved preferences and records persist. Submit a qualifying result and verify the stored total includes earned bonuses. |

## Physical and nonvisual checks

- With NVDA/Firefox, test Start, jump, both obstacle warnings and timing, playfield naming, Pause, Resume, Settings focus return, on-demand current score, coverage and consecutive completion announcements, Results and saved records. Use the [prior normal-pace procedure](../001-endless-run/quickstart.md#screen-reader-release-check) and `npm run test:at:tier5` for the maintained maximum-tier fixture; stop the normal dev server first and use the printed loopback address.
- Verify touch tap/hold, cancellation, orientation and background/resume on physical Android Chrome and iOS Safari. Profile sustained play including paint, trail and an approaching obstacle in a representative physical desktop browser and phone, comparing to the 60 FPS target. Record browser/OS, device, viewport and actual measurements.
- Record Pass, Fail or Not Run for each check in the implementation validation record. Automated contrast, emulation and unit tests are not substitutes for a real screen reader, low-vision participants or physical performance evidence.
