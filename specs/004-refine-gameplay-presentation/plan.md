# Implementation Plan: Refine Gameplay Presentation

**Branch**: Git `main` (unchanged); Spec Kit feature identifier `004-refine-gameplay-presentation` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

## Summary

Reflow the HUD and phone playfield, localize the keyboard focus indicator to the jump area, center the score, remove coverage from Pause, and refine palettes and trail. Retune the jump, move ground hazards inside the ring, and introduce an ordered sequence of increasingly concurrent hazards, including a bird that the ball can pass beneath. The renderer and simulation share solid geometry; motion, scoring, and coverage remain independent of viewport and cosmetics.

## Technical Context

**Language/Version**: TypeScript 5.9; verified local tooling Node.js 22.14.0 and npm 10.9.2.

**Primary Dependencies**: Existing React 19 / Next.js 16 client UI, Tailwind CSS 4, and Phaser 3.90 renderer. No new runtime dependencies.

**Storage**: Existing browser `localStorage` through `storage.ts`; preserve local settings and leaderboard formats. Run, encounter queue, and trail state are in memory.

**Testing**: Vitest motion, schedule, geometry and run invariants; Playwright desktop Chromium/Firefox and mobile Chromium/WebKit; physical phone/desktop, NVDA/Firefox, and participant checks.

**Target Platform**: Static browser app with reference viewports 390 x 844, 844 x 390, and 1440 x 900; Android Chrome, iOS Safari, and desktop browsers.

**Project Type**: Single client-only endless game, statically exported.

**Performance Goals**: Maintain the established 60 FPS profiling target on representative physical devices. Inspect the trail at 60 Hz with maximum visible hazards and bound its history and per-update collision candidates.

**Constraints**: Three visible hazards at most, ordered visual/nonvisual cues, a continuous 100 ms minimum safe start window, and a warning no later than its opening and at least 200 ms before its latest safe start. Preserve contact tolerance and compare paint completion with the earliest possible fatal contact across all confirmed candidates. Exclude assisted travel from ordinary lap progress. Baseline comparisons must capture the working tree's pre-004 gameplay, not assume Git `HEAD` includes feature 003.

**Scale/Scope**: One mode; three solid hazard shapes; five survival tiers with caps 1/2/2/3/3; four theme/contrast combinations; no account, sync, campaign, or persistence redesign.

## Constitution Check

| Gate | Pre-research | Post-design |
| --- | --- | --- |
| I. Client-only | Pass: retain static export and local storage. | Pass: no network interface, persistence migration, or game state storage added. |
| II. English-first | Pass: keep existing copy conventions. | Pass: bird and jump response text goes in `copy.ts`; pattern rules remain independent of text. |
| III. Responsive and accessible | Pass: spec covers phone and larger screens, non-color cues, and supported inputs. | Pass: shared collision projection, localized focus, contrast measurements, real screen-reader and physical-device checks are in the [UI contract](./contracts/game-ui.md) and [validation guide](./quickstart.md). |
| IV. Explicit difficulty bound | Pass: FR-010 declares the five-tier ceiling and per-tier caps. | Pass: finite generation horizon, fixed speeds, transition checks, and continued-play verification cover both density and spacing. |
| V. Verifiable and simple | Pass: acceptance is measurable and existing infrastructure is reusable. | Pass: reuse contact, paint, input, and renderer systems; verify schedule and geometry before broad integration. No speculative modes, dependencies, or services. |

The existing React, Next.js, TypeScript, and Tailwind stack remains in use. No exceptions or unjustified violations.

## Project Structure

### Documentation (this feature)

```text
specs/004-refine-gameplay-presentation/
  spec.md
  plan.md
  research.md
  data-model.md
  quickstart.md
  contracts/game-ui.md
```

### Source Code (repository root)

```text
src/
  app/globals.css
  features/endless-run/
    RunPanel.tsx, JumpControl.tsx, GameHost.tsx, GameScene.ts
    playfield-geometry.ts, trail.ts, motion-spans.ts, continuous-contact.ts
    run.ts, encounters.ts, cues.ts, game-events.ts, paint-cycle.ts
    copy.ts, Announcements.tsx, audio-cues.ts, storage.ts
tests/
  unit/       # domain, motion, contact, schedule, geometry and paint
  e2e/        # input, resize, contrast, cues and end-to-end progression
  fixtures/   # deterministic development-only poses and approaches
```

**Structure Decision**: Keep changes in the existing endless-run feature. Pure normalized motion, projection, and encounter logic remain testable without React or Phaser. React owns controls and view focus; Phaser reads snapshots and motion spans, not a second simulation. Retain the current storage facade.

## Phase 0: Research

[research.md](./research.md) resolves the focus source, phone pixel budget, shared collision geometry, jump baseline and tuning method, bounded scheduling and cue ordering, palettes, and trail integration. Candidate constants are not acceptance evidence.

## Phase 1: Design and delivery order

1. **Capture baseline and prove the critical paths.** Record the pre-change hold trajectory and anonymized appearance captures. Check the phone HUD fits with the proposed shared solid dimensions. Construct a production-solver replay across all tier transitions, pattern neighbors, and at least two tier-5 paint cycles before committing to a spacing table. If the candidate fails, change encounter phases, separation, or shape dimensions, not the acceptance thresholds.
2. **Deliver UI reflow and appearance.** Implement the independent score group, bounded keyboard focus indicator, Pause content, compact landscape layout, and four-palette contrast changes. Keep pointer/keyboard ownership and local preferences. This work can proceed alongside pure gameplay proofs until renderer integration.
3. **Integrate motion and encounters.** Update common geometry and motion spans, then implement the bounded scheduler before cue integration consumes its encounter IDs and projected times. Test the combined first-contact bracket across visible candidates. Re-run paint, scoring, tier checkpoints, repeated assisted Resume, and wrap/partition regressions. Integrate the smoother trail using the shared projection and timebase.
4. **Validate full play.** Verify automated and manual outcomes using [quickstart.md](./quickstart.md). Physical, screen-reader, and participant results remain open until actually run; emulation only covers its own checks.

**Design outputs**: [data-model.md](./data-model.md), [UI contract](./contracts/game-ui.md), [quickstart.md](./quickstart.md). Task generation is a separate phase.
