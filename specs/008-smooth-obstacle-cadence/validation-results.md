# Validation Results: Smooth Obstacle Cadence

## Automated checks

| Check | Result |
|---|---|
| `npx vitest run` | PASS — 220 tests across 19 files |
| `npx playwright test tests/e2e/encounters.spec.ts --project=chromium --workers=4` | PASS — 27 tests, including phone-sized (390 × 844) and desktop (1280 × 720) viewports |
| `npm run typecheck` | PASS — `tsc --noEmit` |
| `npm run build` | PASS — production build and static page generation |
| Tier-4, 390 px response-lead repeat (`--repeat-each=3 --workers=1`) | PASS — 3/3 after adding one 60 Hz presentation interval to the 50 ms active-frame guard |

Automated unit coverage verifies the 5/6/7/8/9 response-point targets, rolling bounds, opening deadline, candidate-specific retries, atomic rejection, tier-window endpoint semantics, and Simplified regressions. Browser coverage verifies the fail-closed result, rendered response lead, warning behavior, tier transitions, and both viewport sizes.

## Manual checks

Not run. No manual live-play session, physical-device check, or screen-reader review was performed. These outcomes are not treated as passing; automated browser and unit checks are reported separately above.
