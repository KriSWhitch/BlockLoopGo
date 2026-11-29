# Implementation Plan: Smooth Obstacle Cadence

**Branch**: `008-smooth-obstacle-cadence` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-smooth-obstacle-cadence/spec.md`

## Summary

Guarantee the Standard mode has no empty 360-degree travel interval: the opening response point is due within the first lap, and subsequent response points are scheduled by player-travel progress rather than elapsed milliseconds. Increase the five-lap minimum gradually from 5 to 9 encounter decisions over tiers 1–5, never place more than two response points in a rolling lap, and admit only complete certified routes. Preserve the existing lead, warning, cap, density, and route-safety rules; do not alter Simplified.

## Technical Context

**Language/Version**: TypeScript 5.9.3

**Primary Dependencies**: Next.js 16.4.6, React 19.3.1, Phaser 3.90.0; Vitest 5.1.2 and Playwright 1.65.1

**Storage**: None; cadence phase and encounter placements remain runtime-only and reset for each new attempt.

**Testing**: Vitest unit tests, Playwright browser/canvas tests, TypeScript typecheck, production build; deterministic random samples for opening/admission tests. Separate successful active-run cadence assertions from the fail-closed cadence-failure path; cadence-failure runs are failures, not passes for SC-001/SC-002.

**Target Platform**: Client-side browser game on supported phone-sized and larger viewports.

**Project Type**: Client-only Next.js web application; endless gameplay rules and rendering are shared within the application.

**Performance Goals**: Candidate evaluation remains bounded and happens only at run initialization/admission boundaries, not in frame rendering or React updates. The Standard active-frame delta remains capped at 50 ms; the visibility guard adds one 60 Hz presentation interval (~66.67 ms total) so the required lead survives the next rendered frame.

**Constraints**: Measure cadence in unwrapped player-traveled degrees at encounter response demand, not elapsed milliseconds or obstacle centers. For a held tier, count at least 5/6/7/8/9 response points in its 1800-degree target window; on a tier change, start a fresh 1800-degree window at the exact transition angle and count only responses after that angle. Count cadence windows as `(start, end]`, except that the initial run window includes its starting position. Aim for intervals of `min(350 degrees, 1800 degrees / tier target)` to distribute responses. The initial response must be at or before 360 degrees from run start; each later response must be strictly less than 360 degrees after its predecessor. Begin candidate admission early enough to preserve the certified tier visibility lead and frame guard. For each candidate, its latest admissible admission checkpoint is the latest point at which its certified response demand remains strictly before the angular cadence bound and its route certificate can still preserve the required visibility lead and warning deadlines. Evaluate each currently eligible pattern at most once per checkpoint. If all alternatives fail, retry only while that per-candidate admission deadline remains; when no candidate remains admissible, stop Standard with an explicit cadence-failure reason. Never relax safety, silently miss cadence, or create catch-up debt. Preserve 1000/900/800/700/600 ms actual Standard visibility leads, safe response windows, warning order, complete-sequence route certificates, per-tier visible-solid limits, tier-five rolling density/spacing, Jump/no-input controls, and Simplified behavior.

**Scale/Scope**: Standard opening and ongoing encounter admissions, including tier transitions and randomized rejected candidates; no persisted data, new mode, or public API.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Client-Only Initial Release**: PASS. Cadence state and choices are in-memory only; no service, account, or persisted state is introduced.
- **II. English-First, Localization-Ready Project**: PASS. Add only an English, localization-ready accessible cadence-failure status; no Russian interface or language selector is introduced.
- **III. Responsive and Accessible Interaction**: PASS. Validate the cadence on phone-sized and larger viewports; preserve warnings, accessibility behavior, and existing Jump/no-input controls.
- **IV. Explicitly Bounded Difficulty**: PASS. Five Standard tiers have finite 5–9-per-five-lap minimums and at most two responses per rolling lap; existing speed, visible-solid, density, and tier maxima remain in force.
- **V. Verifiable Outcomes and Deliberate Simplicity**: PASS. Angular cadence, tier-window counts, route safety, and rejection behavior have measurable tests; reuse the current schedule and route-certificate boundary.

No constitutional violations or unresolved product decisions block design.

## Project Structure

### Documentation (this feature)

```text
specs/008-smooth-obstacle-cadence/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── tasks.md
└── validation-results.md (generated during implementation)
```

### Source Code (repository root)

```text
src/modes/endless/
├── rules/
│   ├── certified-schedule.ts
│   ├── profiles.ts
│   └── route-certificates.ts
├── run/
│   ├── certified-run.ts
│   └── certified-presentation.ts
└── types/
    └── endless.ts

tests/
├── unit/
│   ├── certified-run.test.ts
│   ├── certified-schedule.test.ts
│   └── simplified-encounters.test.ts
└── e2e/
    └── encounters.spec.ts
```

**Structure Decision**: Extend existing Standard profile, run initialization/admission, and certified schedule. Keep the scheduler's atomic `admitSequence` and route certificate as the only admission boundary; add cadence planning state where response demand is already known. At a tier transition, retain existing committed points for rolling-gap and safety checks, but rebase the active tier target window and cadence phase at the transition angle; earlier points do not count toward the new five-lap minimum. Candidate scheduling is triggered early enough for the actual certified response demand to satisfy the tier lead plus the 50 ms active-frame limit and one 60 Hz presentation interval. Each eligible pattern is evaluated at most once per scheduler checkpoint. A candidate may be retried only until its own latest admissible checkpoint: after that point it can no longer both meet the strict angular response bound and preserve certified lead/warning deadlines. If no alternative remains admissible, end the Standard run with an explicit cadence-failure reason through the existing run-state/results and accessible status-copy flow; do not alter collision behavior or show an uncertified obstacle. SC-001 and SC-002 count only runs that stay active through their measured windows; a cadence-failure run is a reported failure and never a cadence pass. Keep failed attempts atomic and do not advance the due target. The application exposes no external contract for internal encounter scheduling, so no `contracts/` artifacts are needed.

## Complexity Tracking

No constitution violations; no additional project or abstraction is proposed.
