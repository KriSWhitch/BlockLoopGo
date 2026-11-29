# Implementation Plan: Prevent Obstacle Overlap

**Branch**: `009-fix-obstacle-overlap` (Spec Kit feature; Git checkout `main`) | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from [specs/009-fix-obstacle-overlap/spec.md](./spec.md)

## Summary

Prevent birds and all other obstacles from intersecting, as gameplay solids or as visible silhouettes. Add a continuous pairwise separation check to the existing Endless schedule transaction, using the catalog polygons and a bounded renderer footprint. Admit only complete queues that satisfy separation and existing fairness constraints; do not change player contact rules or mask invalid placements at draw time.

## Technical Context

**Language/Version**: TypeScript 5.9.3  
**Primary Dependencies**: Next.js 16.4.6, React 19.3.1, Phaser 3.90.0, Tailwind CSS 4; no new dependencies  
**Storage**: Browser-local scores and settings unchanged; separation uses in-memory schedule state only  
**Testing**: Vitest unit/simulation checks, Playwright desktop/mobile checks, and a documented player review  
**Target Platform**: Existing desktop and mobile browsers, including narrow landscape and resized views  
**Project Type**: Client-only browser game in one Next.js project  
**Performance Goals**: Check only during schedule changes; bound work per candidate using the existing small visible/scheduled sets and a deterministic work limit per pair; no extra per-frame pairwise scan  
**Constraints**: Preserve actual visibility leads, warnings, route safety, Standard encounter cadence and opening variation, existing density caps and Simplified scheduling behavior; no changes to input, scores, or player hit geometry  
**Scale/Scope**: Endless only, both difficulties, all five existing tiers, all six current obstacle variants including compound encounters

## Constitution Check

| Principle | Pre-research gate | Post-design gate |
|-----------|-------------------|------------------|
| I. Client-only | Pass: no network or new persistence needed. | Pass: reuse in-memory placements and leave local scores/settings untouched. |
| II. English-first | Pass: no new UI copy; the quoted input is user-supplied. | Pass: artifacts are English; use the existing localized-ready status surface without adding copy. |
| III. Responsive and accessible | Pass: both screen classes, existing controls and cues are in scope. | Pass: outward decoration scales with the fitted radius; validate raster clearance at the compact reference dimensions and verify non-color distinctions, controls, and cues. |
| IV. Bounded difficulty | Pass: no progression or cap changes. | Pass: existing tier-5 maxima and cadence/visibility limits remain regression gates. |
| V. Verifiable and simple | Pass: reuse the existing admission flow and geometry. | Pass: one bounded pure separation predicate, one queue gate, deterministic and browser validation. No new dependency or public interface. |

## Project Structure

### Documentation (this feature)

```text
specs/009-fix-obstacle-overlap/
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   └── obstacle-presentation.md
└── quickstart.md
```

### Source Code (repository root)

```text
src/
├── game/geometry/                 # Reusable normalized footprint and geometry primitives
├── modes/endless/
│   ├── rules/                     # Catalog, route certificates and shared schedule gate
│   └── run/                       # Existing admission retry, renewal and visibility evidence
└── playfield/rendering/           # Keep obstacle drawing within the certified footprint
tests/
├── unit/                          # Continuous separation and schedule regressions
├── fixtures/                      # Deterministic placements and failure scenarios
└── e2e/                           # Canvas, input and accessible status coverage
```

**Structure Decision**: Keep generic geometry independent of Phaser and Endless; keep scheduling and rejection policy in Endless, and projected visuals in playfield. Reuse plain TypeScript geometry and the existing Vitest/Playwright harness.

## Phase 0: Research

See [research.md](./research.md) for the schedule insertion point, continuous geometry choice, renderer budget, and rejection behavior. No design clarifications remain.

## Phase 1: Design and Validation

1. Define the shared footprint budget and continuous separation predicate; prove a safe result conservatively and reject inconclusive candidates. Do not inflate player collision polygons.
2. Validate every pair in the final proposed queue after visibility extension, including any earlier-starting neighbor and both constituents of a compound. Commit or reject without partially changing the queue, cues, placements, or cadence reservations. Preserve ordinary retry/failure behavior for each difficulty and reapply the gate to any change in placement or lifetime, including assisted renewal.
3. Use the bounded Standard alternate-position search in [research.md](./research.md#rejection-pacing-and-verification), retaining existing opening variety and cadence deadlines. Guard the response/collision boundary against actual-visibility shortfalls; recertify a safe delay or defer/reject the encounter under FR-007, including for baseline shortfalls.
4. Validate [model invariants](./data-model.md) and the [player-facing contract](./contracts/obstacle-presentation.md) using the [quickstart](./quickstart.md). Keep randomized admitted-pair results separate from directed catalog coverage; both are required. Cadence failures are not cadence passes, and any confirmed actual-visibility lead shortfall blocks acceptance.

**Post-design gate**: All constitution gates pass. Planning does not establish that the current game or a future implementation satisfies the feature; the validation guide defines that evidence.
