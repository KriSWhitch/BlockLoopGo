# Quickstart: Validate Refine Gameplay Presentation

Run from the repository root with Node.js 22.14.0, npm 10.9.2 or compatible versions, and the configured browsers. Before implementation, identify the exact pre-feature source state (including any uncommitted gameplay work), record the maximum hold trace at a reference speed and track radius, and save labelled Light/High Contrast captures for later blinded comparison. Do not replace or reset the user's working tree to obtain a baseline.

## Setup and execution

```powershell
npm ci
npx playwright install chromium firefox webkit
npm run typecheck
npm run test:unit
npm run test:e2e
npm run build
```

Expect the automated checks and static export to pass. Use `npm run dev` and open `http://localhost:3000` for interactive checks. For a physical phone, bind the dev server to a LAN-accessible address with `npm run dev -- --hostname 0.0.0.0` on a trusted network and open the computer's LAN address on port 3000. Smoke-test the exported `out` directory with a local static HTTP server and verify dev-only fixtures cannot be activated there.

## Acceptance runs

| Criterion | How to run and what to expect |
| --- | --- |
| SC-001 | In all three viewports from the [UI contract](./contracts/game-ui.md), measure header group separation, score centering, Pause spacing, touch targets, and solid playfield sizes. Start, jump with keyboard and pointing input, move focus, pause at nonzero coverage, open Settings and return. Check no perimeter overlap, no Pause readout (including accessibility tree), and preserved Active coverage before time advances. Compare identical jump inputs with and without mid-jump rotation. |
| SC-002 | Measure all four rendered palette combinations against FR-005 using actual adjacent surfaces, including boundaries on painted and unpainted track. Separately, on a phone in grayscale, test five participants in standard Light, Light with High Contrast, standard Dark, and Dark with High Contrast. Record whether each identifies the ball, track progress and response for each hazard in all four combinations. At least four must pass, including at least two with low vision. Compare unlabelled old/new Light pairs in both contrast settings; at least four of five must rate the revised palette easier to read in both. |
| SC-003 | Compare the production hold trace to the saved baseline at matched radius and speed: apex at least 10% higher, descent from the old apex at least 10% faster, total air time no longer. Replay low/tap, tall/hold, and bird/grounded passes at normal and tier-5 speeds on phone and desktop. Include confirmed overlap, near misses, tolerance endpoints, consecutive displayed poses that straddle a hit, and a wrap crossing. Replay at more than one update partition. |
| SC-004 | Record a full jump on a representative 60 Hz phone and desktop, including normal play with multiple hazards visible. Inspect trail head continuity, taper, and cadence; no gaps, backwards snaps, or brightness reversals. Verify pause freeze, restart clear, Reduced Motion removal, and an unchanged collision outcome. Record actual frame timings separately from screenshot or emulation results. |
| SC-005 | Use a deterministic driver invoking production controls, scheduling, and simulation. Verify visible counts `1/2/2/3/3` over representative full laps and check rolling mix and transition pairs. Verify uninterrupted safe start windows of at least 100 ms and warning by opening and at least 200 ms before the latest safe start, including both tall-barrier/bird orders at tier 5. Exercise overlapping confirmed brackets such as `[100.000, 100.009]` and `[100.003, 100.007]` ms: the combined bracket is `[100.000, 100.007]` ms, so completion at `100.002` ms earns no bonus. In a separate normal-start run reach tier 5, earn two bonuses with real grounded travel, then survive three more stable laps without forcing tier, coverage, or collision outcomes. |
| SC-006 | Test click/hold, touch tap/hold, Space, control focus and activation, cancelled input, and explicit Resume. Use NVDA/Firefox at ordinary pace and tier 5: listen for both responses, repeats, timing, named controls, and the score readout. Pause after the timing cue but before jumping and renew the same eligible barrier twice. Verify a fresh warning, full window and exactly one timing cue at each renewed opening, no new encounter or ordinary lap progress, unchanged score/coverage, and subsequent warnings in order. Check that the bird is ineligible. Reload and verify stored settings and records. |

Run physical Android Chrome, iOS Safari and a representative desktop in addition to Playwright emulation. Record Pass, Fail or Not Run with evidence (browser, OS, device, viewport and refresh rate for physical measurements). Do not carry forward the prior feature's results as proof of this feature; use its [validation guide](../003-refine-circular-gameplay/quickstart.md) for regression cases. A focused tier-5 fixture can help with accessibility or appearance, but does not replace the ordinary progression and paint run.
