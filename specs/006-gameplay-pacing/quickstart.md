# Quickstart: Validate Gameplay Pacing

## Prerequisites

- Node.js and the repository's package manager/dependencies installed.
- Run commands from the repository root.
- Use deterministic injected random values for unit/browser route assertions. Do not seed or persist random state in production.

## Validation scenarios

1. **Tier lead and upcoming sequence**
   - Run the focused certified schedule, route feasibility, and encounter tests.
   - For Standard tiers 1–5, record the first frame where each complete catalog silhouette is fully opaque, unclipped, and unobscured, its earliest certified response demand, current visible solids, and upcoming distinct encounters.
   - Expected: lead is at least 800/700/600/500/400 ms by tier; distinct encounter count is 1/2/2/3/3 or greater where permitted, counting a compound encounter once; visible solids never exceed 1/2/2/3/3, counting each compound constituent separately.
   - Repeat with maximum speed, moving aircraft, compound building/aircraft encounters, and tier-boundary transitions.

2. **Certified varied opening**
   - Initialize 20 independent Standard runs with the deterministic test source set to a documented set of distinct values.
   - The unit test uses `0` for the three pattern-order samples and enumerates all nine base-3 pairs for the two correction samples, repeating those pairs across 20 fresh runs.
   - Capture the ordered first-three obstacle identities and each actual relative angular gap rounded to the nearest 5° as each opening signature. For each adjacent pair, test directed clockwise gap candidates from 5° through 355° in 5° increments.
   - Expected: at least eight distinct signatures; each gap uses only 0°/10°/20° above the smallest candidate appearing in a whole-sequence-certified placement for that pattern pair at actual tier speed and response lead, remains within 5°–355° after the addition, and the full sequence is re-certified. Every candidate has at least one safe continuous Jump/no-input trajectory and passes route continuity, warning ordering/deadlines, required response intervals (at least 100 ms), visible lead, per-tier caps, and tier-five pacing checks. Rejected candidates do not partially change the committed queue.

3. **Rendered appearance and viewport**
   - Inspect screenshot/canvas output at 390 × 844, 844 × 390, and 1440 × 900, in standard and Reduced Motion settings.
   - Expected: no triangle on grounded or airborne ball; the ball remains distinguishable from its track; Tower has a broad raised upper structure and narrower lower support; rendered Tower polygon matches certified catalog geometry.
   - Verify actual first-visible frame at all three viewport sizes; a forecast or cue time is not accepted as a substitute.

4. **Physical-device performance**
   - On any physical phone running Chrome at 390 × 844, replay Standard tier five for 60 seconds with three solids visible; record the phone model and browser version.
   - Pass when at least 95% of animation-frame intervals are no longer than 16.7 ms. Confirm candidate enumeration and route certification happen only at bounded scheduler admissions, not per animation frame.
   - If no physical phone is available, record **Not Run** and leave SC-006 unvalidated; do not treat emulation as a pass.

## Commands

Run from the repository root:

```powershell
npm run test:unit
npm run test:e2e
npx playwright test --config tests\playwright.shared.config.ts
npm run typecheck
npm run build
```

The focused unit coverage is in `certified-schedule`, `encounter-feasibility`, `certified-run`, and `simplified-encounters`; browser checks are in `encounters`, `playfield`, and `jump-motion`, including the configured desktop and mobile projects.

After the static export, verify the dev-only consumer route and fixture marker are absent:

```powershell
$fixtureRoute = (Test-Path -LiteralPath 'out\shared-consumer') -or (Test-Path -LiteralPath 'out\shared-consumer.html')
$fixtureMarker = Get-ChildItem -LiteralPath 'out' -Recurse -Filter '*.html' | Select-String -SimpleMatch 'data-certified-fixture-ready'
if ($fixtureRoute -or $fixtureMarker) { throw 'Development fixture leaked into the static export.' }
```

Record manual device/accessibility-only results as **Not Run** when the required physical device or assistive technology is unavailable.
