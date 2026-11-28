# Implementation Plan: Endless Run Gameplay

**Feature branch**: `001-endless-run` (suggested by setup, not created) | **Date**: 2026-11-28 | **Spec**: [spec.md](spec.md)

## Summary

Build the first playable Block Loop Go release: a circular endless run with variable jumps, two obstacle patterns, five capped tiers, pause and restart, accessible nonvisual cues and opt-in Resume Assistance, and a local named Top 10. React owns semantic controls; Phaser renders the playfield and drives a testable gameplay model in a statically exported Next.js app.

## Technical Context

**Language/Version**: TypeScript, React and Next.js App Router. TypeScript is a project requirement under the constitution.

**Primary Dependencies**: Next.js, React, React DOM, Phaser, Tailwind CSS v4 with `@tailwindcss/postcss` and PostCSS; native Pointer Events, Page Visibility, Web Audio and Web Storage APIs. TypeScript and Tailwind CSS are project requirements under the constitution.

**Storage**: Versioned `localStorage` records and settings. At Start, use a guarded write and cleanup under a separate temporary key to detect blocked writes even when reads succeed. Do not touch saved keys during the check. Show a persistence notice without blocking play; keep readable records and use in-memory values on failure. Still handle later save failures independently.

**Testing**: Vitest for rules and adapters; Playwright for browser flows; manual physical touch and no-visual NVDA acceptance.

**Target Platform**: Desktop Chromium and Firefox, Android Chrome and iOS Safari. Initial screen-reader reference: NVDA with Firefox on Windows.

**Project Type**: Single statically exported web game. No runtime backend; hosting provider not selected.

**Performance Goals**: Profile the 60 FPS goal on available physical desktop and phone devices. Record each device's model, operating system, browser, viewport dimensions, and display refresh rate in validation results. Equivalent active-time input must produce equivalent gameplay results across frame rates.

**Constraints**: TypeScript application source and Tailwind CSS styling; local-only persistence; English-only UI with centralized copy; responsive layout; no account, sync, campaign or locale selector.

**Scale/Scope**: One mode and page, two patterns, five capped tiers, up to ten local score entries. See [research.md](research.md) for initial balance and alternatives.

## Constitution Check

| Principle | Before Phase 0 | After Phase 1 |
| --- | --- | --- |
| I. Client-only | Pass: spec requires local records and settings. | Pass: static export and browser-local storage; no remote fallback. |
| II. English-first | Pass: English release and no locale selector. | Pass: English UI, announcements and docs; separate text from game rules. |
| III. Responsive and accessible | Pass: spec defines touch, keyboard, non-color cues and playable screen-reader flow. | Pass at design level: semantic UI, pattern and timing cues, and mandatory manual AT and touch validation. |
| IV. Bounded difficulty | Pass: spec caps challenge at tier five. | Pass: five explicit tiers, two distinct patterns and a test beyond the cap. |
| V. Verifiable and simple | Pass: acceptance criteria cover observable play and persistence. | Pass: deterministic model, browser and manual verification, no speculative modes or services. |
| Project technical constraints | Pass: the constitution requires TypeScript and Tailwind CSS. | Pass at design level: TypeScript source and Tailwind CSS v4 through the official Next.js PostCSS integration. |

The design passes the planning gates, not implementation acceptance. Timely announcements and successful no-visual play on the reference setup are release gates.

The local leaderboard follows FR-011, FR-013 and User Story 3: one record per qualifying named run, up to ten.

## Project Structure

### Documentation

- [research.md](research.md): Phase 0 technical and balance decisions.
- [data-model.md](data-model.md): Phase 1 state, entities and invariants.
- [contracts/game-ui.md](contracts/game-ui.md): Phase 1 user-facing interaction contract; no HTTP API.
- [quickstart.md](quickstart.md): Phase 1 validation guide.
- Phase 2 task generation is a separate command.

### Planned Source Layout

```text
src/app/                  # Next.js page, layout and styles
src/features/endless-run/ # Model, Phaser scene, React UI, copy and storage adapter
tests/unit/               # Deterministic rules and storage coverage
tests/e2e/                # Browser interaction and persistence coverage
```

**Structure Decision**: Keep one Next.js project and use Tailwind CSS utilities as the required default for all DOM and component styling. Do not introduce CSS Modules, SCSS, or another component-styling system. `src/app/globals.css` is limited to importing Tailwind, defining shared theme tokens as CSS custom properties, and required global rules. React selects the default or high-contrast palette on the Phaser host. A client-side theme bridge in `src/features/endless-run/GameHost.tsx` reads the resolved custom properties from that host after mount and whenever the palette changes, then passes the typed palette to `GameScene`; the scene MUST NOT duplicate palette values. The render scene never owns a second copy of the active run. React receives events and UI snapshots, not per-frame position updates. Implement the supported screen-reader playthrough before visual polish so cue failures can inform balance.

## Complexity Tracking

No constitutional exceptions required.