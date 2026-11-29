# Quickstart: Validate Refactor Cyberpunk Gameplay

This is the post-implementation validation guide. Commands use the existing project scripts.

## Setup

1. Use the repository root, Node 22 and project dependencies (`npm ci` on a fresh checkout). Install browsers with `npx playwright install` when missing.
2. Before refactoring, capture both current Light variants and record the regression baseline from the actual working tree. Keep participant comparison pairs unlabelled.
3. Run automated checks:

   ```powershell
   npm run typecheck
   npm run test:unit
   npm run test:e2e
   npx playwright test --config tests\playwright.shared.config.ts
   npm run build
   ```

4. Open `http://localhost:3000` after `npm run dev`. For a physical phone on a trusted network, bind with `npm run dev -- --hostname 0.0.0.0` and open the host's LAN address on port 3000. Serve the exported `out` directory using a local static HTTP server and verify that dev fixtures do not activate in the export.

## Acceptance runs

| Criterion | How to run and what to record |
| --- | --- |
| SC-001 | Check the ownership inventory and run the dedicated Playwright command above. It starts the loopback-only fixture app on port 3121 and tests `/shared-consumer` without loading any Endless module. Check `/shared-consumer` returns 404 from the production static export, contains no fixture bundle, and the shipped app still offers only Endless. |
| SC-002 | Use the production simulation and [safety contract](./contracts/encounter-safety.md) for all six variants, accepted patterns and transitions at reachable rates, the compound pass, rejection cases and seam/between-frame contacts. Compare contact and paint at multiple update partitions. Fixtures may isolate situations but do not establish progression. |
| SC-003 | In ordinary progression replays measure uninterrupted 360-degree ordinary laps entirely within each Standard tier and each Simplified endpoint tier. In both profiles record the authored tier-5 bounds before replay. On the first full tier-5 lap and three more, log actual visible counts and speed, plus each encounter's anchor angle/time and solid count. Check every rolling 360-degree count within the sample and consecutive ordinary-time gaps, including across lap joins. Exclude assisted travel/repeats and laps crossing a tier boundary. Observe the slower aircraft in Simplified. In a separate normal-start Standard replay reach tier 5 and complete two paint cycles without forcing tier, injecting paint or bypassing collisions. |
| SC-004 | Use NVDA/Firefox with the playfield hidden in a keyboard-only Simplified session. Learn from Rules, clear each variant using only Jump or no input, and hear names and timing separately. Verify that Mid and High Aircraft are warned after prior clearance and any recommended jump has landed. In deterministic replays, measure from actual app publication to angular passage start in both profiles, including seam crossings and safe grounded passes with no timing marker. Exercise conflicting anchor/deadline order and long updates separately from the spoken-delivery check. Pause after each marker but before jumping over the same eligible Kiosk and verify two successful renewals; separately test ordinary fallback per the [safety contract](./contracts/encounter-safety.md). Toggle center notices and confirm speech still works. Reload to verify selection, notice and leaderboard separation, including existing Standard records. |
| SC-005 | Use the three reference sizes, all four palette combinations and the [UI contract](./contracts/game-ui.md). Then give five participants unlabelled old/new Light comparisons in both contrast settings; at least four must prefer the revised presentation for both primary action readability and ball location in both pairs. Record aggregate outcomes. |
| SC-006 | Test rolling at two steady speeds, Pause, restart and Reduced Motion on phone and desktop. Repeat the same jump/contact in both motion settings. Open and return from Rules during Pause and verify position, score, coverage and restored focus. |

- In both profiles, replay a single update that would span an entire jump window. Verify the app publishes the opening marker at the certified opening with the closing unchanged, on both ordinary and renewed approaches.
- In both profiles, test tier 4 → 5 separately from the complete-lap sample. Use retained past anchors and already admitted future anchors to exercise a rolling-count conflict and a spacing conflict. Confirm promised encounters remain unchanged and a valid new encounter is admitted once the conflict clears.
- In the Standard browser test, cause two separate certified warnings to be due together in one update. Observe two ordered publications at the accessibility output with on-screen notices enabled and disabled; verify no center notice when disabled. This is separate from checking actual speech with NVDA/Firefox.
- In both profiles, test fifth-tier Resume Assistance with an otherwise valid candidate whose reprojected ordinary-time gap is too short. Check ordinary Resume, unchanged schedule, history and revision, and no renewal cues. Separately confirm a valid renewal updates future reservations without duplicating the target.

Use physical Android Chrome, iOS Safari and a representative desktop in addition to browser emulation. Record the device, browser, OS, viewport, input and refresh rate. Capture real 60 Hz trail/rolling footage and measure frame cadence during play with multiple hazards. Where an assistive or physical check cannot run, record **Not Run** and the reason. Do not reuse feature 004 results as proof of feature 005.
