# Phase 0 Research: Refactor Cyberpunk Gameplay

Findings combine two read-only investigations: current motion, collision and scheduling; and current views, input, storage and browser tests. The decisions below close design choices for planning; numerical trajectory feasibility remains an implementation acceptance gate, not a measured result.

## Shared modules and extraction

**Decision**: Move behavior before changing it, using a one-way shared/mode dependency and an injected frame/snapshot interface for the Phaser host. Inventory `src/features/endless-run`, route styles, tests, fixtures and scripts, and verify a production-independent shared-only consumer. Follow the installed Next.js client/server guidance when moving the host.

**Rationale**: `RunPanel` currently mixes navigation, input, persistence and simulation. The renderer can consume solids and poses without knowing why they were scheduled. Existing motion, clock, contact and paint tests give an extraction baseline.

**Alternatives considered**: Renaming the directory preserves coupling. A second mode, plugin system, or workspace package adds scope without proving the needed import boundary.

## Jumps and counter-motion

**Decision**: Use one normalized ring and a fixed ball solid; jumping changes its position, not its shape. Use the same solids for draw and contact. Aircraft use a fixed negative angular rate while active; select 0.012 and 0.06 turns/s in Standard, 0.012 only in Simplified. Preserve Space and variable hold, and tune Mid and High Aircraft for grounded passage and distinct airborne clearances.

**Rationale**: Altitude gives the aircraft different roles in jump sequences without requiring another control. Use player/aircraft relative angle inside time-varying collision range proofs; preserve common time and the existing penetration/bracket policy.

**Alternatives considered**: Frame-only collision misses hits at high relative speeds. A lane change or second movement input falls outside the jump-only controls.

## Fair windows and bounded scheduling

**Decision**: Offer a finite authored catalog with continuous route certificates. In Standard keep the existing tier speed curve and tune geometry and jump bands against the full 100 ms requirement. For Simplified, start validation with **one fifth of nominal motion rate**: scale player angular speeds and all jump phase rates by 1/5, and use the Standard fast-aircraft geometry/time family divided by five, giving the required slower aircraft rate. This maps a proven 100 ms motion window to 500 ms of active wall time for matching trajectories, without delaying action onset. Author Simplified spacing and warning targets independently. Tune toward faster Simplified pacing only if all actual 500 ms and warning guarantees still pass below 0.23 turns/s.

**Rationale**: The current short jump lasts less than 500 ms end to end; slowing only scroll speed or spacing encounters cannot guarantee a 500 ms physical jump-start window. Scaling the motion family establishes a conservative starting point. At each tier validate actual start-to-exit reachability, including jump hold duration, and exclude any unproven template. Certifying each obstacle separately does not certify their combination.

At the starting Simplified rate of 0.04 turns/s, a lap takes 25 seconds; copying Standard's first 10-second tier would make the first-tier lap check impossible. Set independent Simplified survival thresholds based on ordinary travel time. Space all Simplified warnings, including those for no-action encounters, after the preceding certified exit.

**Alternatives considered**: Single successful timestamps and sampled starts cannot prove a continuous interval. A queued input in which presses are accepted for 500 ms but physical action starts only at a fixed instant changes the promised timing behavior. Open-ended runtime search is unnecessary: use conservative bounds over finite patterns plus candidate/renewal validation outside per-frame drawing.

## Announcements and control ownership

**Decision**: Reuse held-input ownership with one accepted gameplay action at a time, keeping source identity through release/cancel. Separate scheduled warning and marker events from both presentation channels; keep the existing nonvisual announcement and optional sound behavior, and use stable live-region nodes, independent of the center overlay preference. Use explicit Rules focus transitions and plain English obstacle names.

**Rationale**: Reading only names reduces noise; static Rules can explain the response without coupling copy to the physics. A separate timing marker and extra lead in Simplified make screen-reader testing meaningful, but live region updates alone do not prove spoken delivery.

**Alternatives considered**: Global input handlers without navigation filtering cause accidental movement. Deriving speech from the visible center element would break announcement delivery when hidden. Using a modal inside Settings is unnecessary; a separate screen preserves one active focus context.

## Storage, facade and visuals

**Decision**: Keep `block-loop-go:settings` and version 1 with validated additive fields, preserve `block-loop-go:leaderboard` as Standard, and use `block-loop-go:leaderboard:simplified` for Simplified. Reuse blocked-storage recovery, route settings and record categorization independently, and take difficulty from the attempt when submitting. Draw a restrained asymmetric marking rotated by active travel distance; retain a static marking under Reduced Motion. Choose Light token pairs from measured adjacent-surface ratios.

**Rationale**: Existing payloads retain value and old records need no destructive rewrite. A real rolling cue should increase with speed without adding distracting effects. Place decorative and solid layers separately for contrast and collision verification.

**Alternatives considered**: A single versioned ledger migration adds recovery risk; inferring difficulty from current settings can submit a paused attempt to the wrong board. Trail intensity alone does not communicate rolling, and a fixed text color can fail one of the Light variants.
