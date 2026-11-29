# Validation Results: Gameplay Pacing and Visual Refinement

## Automated checks

- `npm run test:unit`: Pass, 19 files and 204 tests.
- `npm run typecheck`: Pass.
- `npm run build`: Pass; static export generated successfully.
- Static-export fixture exclusion assertion: Pass; no `shared-consumer` route or fixture marker in exported HTML.
- `npx playwright test --config tests\playwright.shared.config.ts`: Pass, 1 test.
- Targeted unit tests for certified scheduling, route feasibility, run progression, and Simplified regressions: Pass.
- Targeted browser pixel/first-visible-frame checks: Not verified. The configured browser run encountered an existing unresponsive Next.js development server on port 3120; starting an isolated server was prevented by the existing `.next-playwright` lock. The initial port-3000 attempt reached an app in Ready state rather than the development fixture. No browser result is claimed.
- Manual accessibility checks: Not Run in this session.

## SC-006 physical-device performance

- Outcome: **Not Run**; SC-006 remains unvalidated.
- Phone model / Chrome version: Not available in this environment.
- Viewport, duration, and sample count: Not measured.
- The acceptance threshold remains at least 95% of animation-frame intervals at or below 16.7 ms during a 60-second Standard tier-five run with three visible solids.
