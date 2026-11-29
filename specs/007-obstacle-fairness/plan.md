# Implementation Plan: Fair Obstacle Pacing and Openings

**Branch**: `007-obstacle-fairness` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-obstacle-fairness/spec.md`

## Summary

Address the reported unfair Standard openings by validating reaction time against the first actually visible complete obstacle silhouette and by selecting openings whose encounter identities and player-relative positions vary across the track. Preserve whole-sequence route certification, existing tier and visibility limits, warning/accessibility behavior, and Jump/no-input controls. The selection must test absolute encounter positions, not treat varied relative gaps as sufficient evidence of a varied opening.

## Technical Context

**Language/Version**: TypeScript 5.9.3

**Primary Dependencies**: Next.js 16.4.6, React 19.3.1, Phaser 3.90.0; Vitest 5.1.2 and Playwright 1.65.1 for validation

**Storage**: None; opening choices and random state remain runtime-only

**Testing**: Vitest unit tests, Playwright browser/canvas tests, TypeScript typecheck, production build; manual first-play evaluation for SC-004

**Target Platform**: Client-side browser game on supported phone-sized and larger viewports; physical-device checks follow the feature's viewport requirements

**Project Type**: Client-only Next.js web application; endless gameplay rules and rendering are shared within the application

**Performance Goals**: Meet actual first-silhouette lead targets of 1000/900/800/700/600 ms for Standard tiers 1–5. Keep candidate selection bounded to run/admission decisions and out of per-frame rendering or React updates.

**Constraints**: Treat certified scheduled visibility as a prediction and actual complete-silhouette rendering as the measured lead start. In Standard, limit active-time catch-up to 50 ms per rendered frame, equal to the route's render guard, so a delayed frame cannot fast-forward through the measured lead interval; retain existing Simplified frame-clock behavior. Preserve complete-sequence route safety, existing per-tier encounter/solid/density/maximum limits, cue deadlines and order, accessibility announcements, local-only operation, and Jump-only/no-input controls. Opening distribution across 20 attempts requires at least eight signatures, maximum four instances per signature, at least three ordered identity sequences, and at least three track sectors per encounter rank. The manual SC-004 criterion passes only after at least 8 of 10 participants meet the specified three-encounter protocol; Not Run is not a pass.

**Scale/Scope**: First three encounters across fresh Standard attempts and all later encounters whose admission is affected by stricter reaction lead; no new game mode, persisted data, or public API

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Client-Only Initial Release**: PASS. No backend, account, synchronization, or persisted random state is introduced.
- **II. English-First, Localization-Ready Project**: PASS. No new user-facing copy is required; any necessary text follows existing localization-ready conventions.
- **III. Responsive and Accessible Interaction**: PASS. Validate actual obstacle visibility at phone and larger viewports. Preserve non-color identification, warnings, screen-reader announcements, and Simplified behavior.
- **IV. Explicitly Bounded Difficulty**: PASS. Keep five Standard tiers and all existing encounter, solid, density, speed, and maximum-tier bounds; retain specified tier leads.
- **V. Verifiable Outcomes and Deliberate Simplicity**: PASS. Measure rendered visibility and deterministic opening distributions; reuse the current scheduler/certification model and add no unnecessary service or storage layer.

No constitutional violations or unresolved product decisions block design.

## Project Structure

### Documentation (this feature)

```text
specs/007-obstacle-fairness/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── tasks.md              # Created by /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── modes/endless/
│   ├── rules/
│   │   ├── certified-schedule.ts
│   │   ├── route-certificates.ts
│   │   └── profiles.ts
│   ├── run/
│   │   └── certified-run.ts
│   ├── screens/
│   │   └── RunPanel.tsx
│   └── types/
│       └── endless.ts
└── playfield/rendering/
    └── GameScene.ts

tests/
├── unit/
│   ├── certified-run.test.ts
│   ├── certified-schedule.test.ts
│   ├── encounter-feasibility.test.ts
│   └── simplified-encounters.test.ts
└── e2e/
    └── encounters.spec.ts
```

**Structure Decision**: Use the existing client-side endless-mode rules, run, types, playfield, and test directories. Scheduler and route certificates predict and admit encounter timing; rendering reports actual first-visible evidence to the run/schedule boundary, which either defers the unsafe timing while preserving full-sequence certification or rejects/defers the candidate. Run initialization selects openings, while canvas-based browser tests verify actual silhouettes and lead. The 10-participant comprehension criterion is a documented manual acceptance gate, not inferred from automated tests. This feature exposes no external API or command contract, so no `contracts/` artifacts are needed.

## Complexity Tracking

No constitution violations; no additional project or abstraction is proposed.
