# Validation Results: Fair Obstacle Pacing and Openings

## Automated checks

| Check | Result | Evidence |
|---|---|---|
| Focused pacing, scheduling, and frame-clock regressions | PASS | Covered by the full unit suite |
| Full unit suite | PASS | 208 tests passed across 19 files |
| TypeScript typecheck | PASS | `npm run typecheck` |
| Opening distribution | PASS | 20 deterministic attempts meet signature count/frequency, ordered identity sequence, and per-rank sector thresholds |
| Canvas first-visible lead by tier and viewport | BLOCKED | Tests were added for tiers 1–5 at 390×844 and 1280×720. The reused local Next server did not load the development-only fixture (`[data-certified-fixture-ready]` never appeared); the alternate Playwright server directory is held by another Next process. No canvas lead measurements were collected. |
| Production build | BLOCKED | A Next development server already holds the repository's `.next` output directory. The build was not run to avoid overwriting output used by that active server. |

The opening distribution test verifies at least 8 signatures with no signature repeated more than 4 times, at least 3 ordered identity sequences, and at least 3 angular sectors for each encounter rank. Per-solid render evidence is unit-tested with a 50 ms delayed first frame and retains the required minimum lead.

## Manual acceptance

| Criterion | Result |
|---|---|
| SC-004 first-play evaluation | **Not Run** — 10 unfamiliar participants were unavailable. This does not satisfy SC-004 and is not a pass. |
| Physical-device evaluation | **Not Run** — the browser fixture could not be exercised on a physical device. |

## Follow-up needed

Run the canvas suite and production build in an environment without a reused/locked Next development server. Conduct the specified 10-participant evaluation before marking SC-004 as passing.
