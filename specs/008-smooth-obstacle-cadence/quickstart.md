# Quickstart: Validate Smooth Obstacle Cadence

## Prerequisites

- Node.js and the repository dependencies are installed.
- Run commands from the repository root.
- Use deterministic random inputs for repeatable Standard opening and admission tests.

## Validation scenarios

### 1. First Standard lap and rolling cadence

1. Start a fresh Standard run at tier 1 and record the player's unwrapped forward-travel angle at each distinct encounter's earliest safe-response start or grounded passage.
2. Verify the first response point is at or before 360 degrees and its obstacle is actually visible at least 1000 ms before demand.
3. Continue across several revolutions at every tier, including windows that cross tier boundaries.
4. For each rolling 360-degree travel interval in the run, count response points in `(start, end]`; for the initial run interval, include its starting position.

**Expected**: For runs that remain active through the measured interval, no interval contains zero or more than two response points. Consecutive points are less than 360 degrees apart. At each tier change, the new 1800-degree window starts at the transition angle; only later responses count toward that tier's minimum. Previously committed points remain in rolling checks, and transition does not create a backlog burst. A run ending with cadence failure is not a cadence pass for this scenario.

### 2. Five-lap fixed-tier progression

1. Hold the Standard profile at each tier for at least 1800 degrees of player travel.
2. Count unique encounter response points in `(window start, window end]`. Count a compound encounter once.
3. Record the positions of those points through the window, not only the total at its end.

**Expected**: At least 5, 6, 7, 8, and 9 response points at tiers 1–5. Cadence is spread across the window, with no rolling 360-degree interval over two points. Nominal response spacing is capped below one lap: 350, 300, approximately 257, 225, and 200 degrees. At a tier transition, discard the previous tier's target shortfall and start the new target window at the exact transition angle.

### 3. Admission rejection, safety, and mode regressions

1. Force candidate patterns or random samples that fail route certification, warning order, tier-five spacing/density, or visible-solid caps.
2. Compare the committed queue, cadence history, and next due response point before and after each rejection.
3. Make all eligible patterns fail in one admission attempt; verify each is checked at most once, then allow one to certify before its candidate-specific deadline and verify it fulfills the same due target.
4. Repeat with moving and compound patterns, a held jump, resume assistance, and a tier transition.
5. Run equivalent Simplified scenarios.

**Expected**: Rejected candidates do not mutate the queue, cadence phase, target, or pacing history and are not accumulated for later catch-up. A failed finite pattern pass retries the same target only before at least one candidate's last admissible checkpoint. Force every candidate to miss its deadline and verify Standard ends with an explicit, accessible cadence-failure reason; no unsafe obstacle is admitted. Treat this as a failed cadence run, not a pass for the active-run cadence criteria. Every admitted candidate retains the existing actual lead, complete-sequence route proof, and caps. Simplified cadence and controls are unchanged.

### 4. Browser and viewport check

1. Exercise the opening and several response points on a phone-sized viewport (390 × 844) and a larger viewport (1280 × 720 or 1440 × 900).
2. Confirm actual rendered silhouette lead at the first response remains at the tier target and observe that response points do not bunch at a tier boundary.

**Expected**: Cadence is based on player travel, not viewport or elapsed time. All previously established visibility and warning behavior remains intact.

## Commands

Run from the repository root:

```powershell
npx vitest run tests/unit/certified-run.test.ts tests/unit/certified-schedule.test.ts tests/unit/simplified-encounters.test.ts
npx playwright test tests/e2e/encounters.spec.ts
npm run typecheck
npm run build
```

Use assertions over the actual certified response-demand travel angles and the committed schedule; queue length alone does not demonstrate cadence. Record each fixed-tier 1800-degree count, minimum and maximum rolling-360-degree count, first response angle, tier transitions, and candidate rejection result.
