# Implementation Plan: Refactor Cyberpunk Gameplay

**Branch**: `main` | **Feature ID**: `005-refactor-cyberpunk-gameplay` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Active specification in `specs/005-refactor-cyberpunk-gameplay/spec.md`. The setup script reports the feature ID in its `BRANCH` field; Git remains on `main`.

## Summary

Separate shared controls, game geometry, rendering, accessibility, preferences, and records from Endless orchestration. First preserve feature 004 behavior during extraction; then add six readable obstacle variants, counter-moving aircraft, certified routes using only jumps or grounded travel, and a slower Simplified profile. Add Rules, separate visual notices from announcements, and improve rolling feedback and Light contrast. No new mode, engine, service, or dependency.

## Technical Context

| Area | Decision |
| --- | --- |
| Language/version | TypeScript 5.9.3; Node 22.14.0 development baseline |
| Primary dependencies | Existing Next.js 16.4.6 static export, React 19.3.1, Tailwind CSS 4 and Phaser 3.90 Canvas |
| Storage | Browser-local storage via the existing adapter; additive settings, separate Simplified board key |
| Testing | Vitest 5, Playwright Chromium/Firefox/mobile Chromium/mobile WebKit; physical devices, NVDA/Firefox and participant comparisons |
| Target | Browser-only static web app, tested at 390 x 844, 844 x 390 and 1440 x 900 |
| Performance | Target 60 FPS on representative 60 Hz devices. Bound scheduling work to local horizon, reuse certificates, keep high-frequency simulation and drawing out of React commits, and measure on devices |
| Constraints | Existing local data and accepted feature 003/004 behavior except explicit replacements; no client network requirement for gameplay or production fixture access |
| Scope | One shipped Endless mode, five capped tiers per profile, six obstacle variants, one required simultaneous pattern, two saved difficulty categories |

## Constitution Check

| Gate | Before research | Post-design |
| --- | --- | --- |
| I. Client-only | Pass: static app and local preferences/records | Pass: existing adapter; no accounts or synchronization |
| II. English-first | Pass: no added language | Pass: Rules, labels and announcement copy keyed outside simulation |
| III. Responsive/accessibility | Pass: three viewports and play without visual notices specified | Pass: independent cue channels, action ownership, keyboard focus and physical validation in [contracts](./contracts/game-ui.md) and [quickstart](./quickstart.md) |
| IV. Bounded difficulty | Pass: explicit five-tier and speed caps | Pass: profile-specific bounds, immutable aircraft rates and saturation replay |
| V. Verifiable and simple | Pass: discrete authored patterns and existing stack | Pass: finite certified catalog, one independent test consumer, no speculative second mode or general-purpose level engine |

## Project Structure

### Documentation (this feature)

```text
specs/005-refactor-cyberpunk-gameplay/
  spec.md
  plan.md
  research.md
  data-model.md
  quickstart.md
  contracts/game-ui.md
  contracts/encounter-safety.md
  tasks.md                     # downstream /speckit-tasks output
```

### Source Code (repository root)

```text
src/
  app/                         # page/layout composition, global tokens
  game/
    types/                     # shared pose, geometry, snapshots and input events
    motion/                    # frame clock, variable-height jump, rolling phase
    geometry/                  # normalized ring/projection and shared solids
    collision/                 # continuous contact and aggregation
  playfield/
    components/                # GameHost; observes a generic simulation boundary
    types/                     # named props, palette and rendering contracts
    rendering/                 # GameScene, trail and solid/decoration drawing
  controls/
    components/                # held actions and icon buttons
    types/                     # action bindings, props and ownership
  accessibility/               # cue presenters, live regions, cue audio and types
  settings/                    # components, types, defaults and decoding
  records/                     # components, types, ranking and submission
  storage/                     # safe injectable browser-local adapter
  modes/endless/
    screens/                   # RunPanel, mode Rules content and flow/focus
    types/                     # mode state, encounters, rules data, screen props
    rules/                     # catalog, profiles, certificates, queue and cue schedule
    run/                       # run loop, score and paint lifecycle
tests/
  unit/                        # domain, ownership graph and storage contracts
  e2e/                         # game flows, input, rendered geometry and regressions
  fixtures/                    # shared-only test consumer and isolated dev scenarios
    shared-app/                # separate test-only Next.js root for the shared consumer
  playwright.shared.config.ts  # dedicated Playwright server for the fixture app
scripts/                       # operator-driven accessibility validation helpers
```

**Structure Decision**: The route mounts Endless. Endless can depend on shared modules; none of those modules may depend on the mode, even through type imports. Shared rendering consumes evaluated solids, stable identities and pose snapshots, not the Endless scheduler. Pure geometry and clock code never depend on React, Phaser or browser storage. Keep named declarations in responsibility-specific type modules, not component files; no global catch-all types folder. Inventory source, assets, test imports, scripts and docs references; keep archived specs intact and remove the old runtime catch-all after import migration.

The shared consumer runs in a separate loopback-only Next.js dev app rooted at `tests/fixtures/shared-app`, outside `src/app`. Its only page mounts `tests/fixtures/shared-playfield.tsx` and exercises actual shared modules. A dedicated Playwright config runs it on port 3121; the main suite excludes that spec. The shipped app neither imports that consumer nor exports its test route.

## Delivery Sequence

1. **Baseline and extraction**: Capture current Light variants, ownership inventory, and regression results from the actual working tree. Move existing behavior with tests; add a static boundary check and exercise a shared-only consumer. Read the installed Next.js client/server guidance before production changes; keep the Phaser boundary client-only.
2. **Simulation and scheduler**: Establish shared pose/solid/span interfaces. Implement profile-specific jump timing and moving contact; then certify isolated and compound patterns, transitions, encounter-ordered warning deadlines and assisted approaches before enabling emission. Preserve warning lead and full safe windows at the application publication boundary even on long updates. Author fixed fifth-tier pacing bounds per profile, retain the encounter history at tier entry, and verify actual emitted encounters in ordinary progression independently of paint validation and isolated fixtures.
3. **Application and presentation**: Integrate input, settings, Rules, categorized results, warning presenters, palettes and rolling cues. Isolated pose and assisted scenarios may use dev-only fixtures. Verify the static export cannot enter them.
4. **Acceptance**: Verify the full automated matrix and the physical, assistive-technology and participant checks from the [quickstart](./quickstart.md); record unavailable manual evidence as Not Run, never as an automated pass.
