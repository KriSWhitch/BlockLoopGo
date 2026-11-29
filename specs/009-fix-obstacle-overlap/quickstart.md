# Quickstart: Validate Obstacle Separation

## Prerequisites and commands

Use the repository's supported Node.js/npm environment. From the repository root, install project dependencies and Playwright browsers if not already available:

```powershell
npm install
npx playwright install
```

After implementation, run:

```powershell
npm run typecheck
npm run test:unit
npm run test:e2e -- --project=chromium --project=firefox --project=mobile-chromium --project=mobile-webkit
```

For manual review, run `npm run dev`, open `http://localhost:3000`, and start Endless in each difficulty.

## Validation scenarios

1. **Directed geometry and scheduling (FR-001–004).** Cover each catalog pair (including self-pair by variant but separate IDs), both orders where motion differs, a separated compound ground/air encounter, initial overlap, equal-speed flight, and trajectories that are clear at both sampled ends but cross in between. Include seam, exact contact, simultaneous introduction, disjoint lifetimes, delayed presentation, extended visibility of an existing solid, and assisted renewal. Assert using the [model invariants](./data-model.md): reject unsafe or inconclusive proposals before publication; allow provably safe pairs; retain the old queue on rejection. Establish the original symptom by showing the directed bird case fails without the gate.
2. **Seeded and rendered coverage (SC-001, SC-002, SC-005).** Run at least 100 independently initialized attempts for each Standard/Simplified and phone/larger combination, with reproducible seeds and safe inputs to reach all five tiers across the batch. Require zero intersections among admitted concurrent solids, using known analytic cases or independent continuous bounds rather than the admission predicate alone. Compare rendered silhouettes and decoration extents against the certified footprint. Use reference viewports 390 × 844, 844 × 390, and 1440 × 900. Record the actual backing-canvas radius and renderer evidence at the smallest reference radius; resize during flight to a 568 × 320 stress view and verify decoration continues to shrink proportionally. Report directed catalog-pair results from scenario 1 separately; neither a rejected pair nor a run without concurrent obstacles counts as admitted-pair evidence.
3. **Fairness and fallback (FR-005–007, SC-003).** Check the [fairness targets](../007-obstacle-fairness/spec.md) against first actual visibility and the [cadence targets](../008-smooth-obstacle-cadence/spec.md) against committed response points. Include tier transitions and a Standard case where all preferred-position patterns conflict but a later trial is valid in the same window. In delayed-frame cases, exercise both safe retiming and deferral/rejection when the other guarantees cannot be preserved. Any confirmed lead shortfall, even if present before this feature, blocks acceptance. Force Standard exhaustion across all available trials (use the [cadence-failure fixture](../../tests/fixtures/cadence-failure.ts) as a pattern) and verify the accessible failure status; this is not a cadence pass. Verify normal batches do not introduce new cadence failures or catch-up bursts, and Simplified retains its retry/order, warnings, and contact rules. Confirm controls, scoring, and accessible cues follow the [player-facing contract](./contracts/obstacle-presentation.md).
4. **Player recognition (SC-004).** Show each of 10 participants encounters with concurrent obstacles, including bird/bird and mixed pairs across supported screen sizes. Ask them to identify the distinct obstacles and whether one appeared inside or merged with another. Pass at 9 of 10 or better; record an unrun review as **Not Run**.

Record browser/project, dimensions, seeds and counts, pair and tier coverage, failing timestamps/placements, and manual results. Automated test passes do not substitute for the player review.

For the recognition review on the development server, use
`/?fixture=certified-visual&pattern=aircraft-pair` for a moving two-aircraft
example and `/?fixture=certified-encounter&pattern=kiosk-high&tier=5` for a
mixed encounter (select **Start run**). Show each participant both examples,
rotating through the supported viewport sizes. Before explaining the expected
result, ask how many distinct obstacles they saw, what they were, and whether
one appeared inside or merged with another. Record anonymous counts; a
participant passes only if they distinguish both examples. Record **Not Run**
if 10 participants are not available.
