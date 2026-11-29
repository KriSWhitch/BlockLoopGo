# Implementation Plan: Accessibility Visual Refinement

**Branch**: `010-accessibility-visual-polish` (current checkout remains `main`) | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/010-accessibility-visual-polish/spec.md`

## Summary

Repair eligible Resume Assistance so it returns the player to a safe point before the same encounter without losing earned progress. Clarify the cue sequence as an early warning followed by a near/action-opening signal, with concise text and unchanged nonvisual access when visual notices are disabled. Redesign both Light palettes with independently readable outlines and preserve the existing Dark palettes. Reuse the current client-only React, TypeScript, Tailwind, Phaser, settings, and certified encounter systems.

## Technical Context

**Language/Version**: TypeScript 5.9.3

**Primary Dependencies**: Next.js 16.4.6, React 19.3.1, Phaser 3.90.0, Tailwind CSS 4.3.5

**Storage**: Existing browser-local settings persistence. No new persisted fields or backend.

**Testing**: Vitest 5.1.2, Playwright 1.65.1 across desktop Chromium/Firefox and mobile Chromium/WebKit, TypeScript typecheck, production build, manual screen-reader and visual checks, and the production-build frame-timing check in SC-006.

**Target Platform**: Client-side web application on phone-sized and desktop browsers.

**Project Type**: Web application.

**Performance Goals**: Preserve the 60 FPS rendering target and existing encounter cadence and publication-time warning guarantees. For SC-006, measure a foreground production build after a 5-second warm-up for 60 seconds in the configured Chromium desktop and mobile-Chromium projects, at 1440 × 900 and 390 × 844 respectively, on the same host without CPU throttling. At least 95% of animation-frame intervals must be at most 16.7 ms, and none may exceed 100 ms. Record the host, project, viewport, and measurements. The mobile project is viewport emulation, not a physical-device benchmark.

**Constraints**: Keep English-first UI, current setting defaults, local-only preferences, Jump-only controls, bounded difficulty, and established encounter safety rules. Resume Assistance may return the player to a safe approach point only when eligibility and schedule checks pass. Both Dark palettes remain unchanged. Preserve existing screen-reader output when visual notices are disabled.

**Scale/Scope**: One Endless mode, two existing accessibility toggles, two Light palette variants, existing obstacle patterns and combinations, and phone portrait/landscape plus desktop layouts.

## Constitution Check

### Before Phase 0

- **I. Client-Only Initial Release — PASS**: Reuse the existing local settings and run state. No service, account, or synchronization is introduced.
- **II. English-First, Localization-Ready Project — PASS**: Keep concise English cue copy in the existing copy/output path so future localization can replace text without changing encounter behavior.
- **III. Responsive and Accessible Interaction — PASS**: Test phone and desktop layouts, screen-reader announcements, keyboard focus, non-color distinctions, and the notice toggle.
- **IV. Explicitly Bounded Difficulty — PASS**: No difficulty progression changes are in scope. Existing caps and cadence guarantees remain enforced.
- **V. Verifiable Outcomes and Deliberate Simplicity — PASS**: The specification defines measurable resume, cue, contrast, and layout outcomes. The plan reuses current scheduling and presentation systems without adding dependencies.

**Gate**: PASS. No constitutional violations or unresolved technical choices block research.

## Project Structure

### Documentation

```text
specs/010-accessibility-visual-polish/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── accessibility-experience.md
└── tasks.md                 # Created by /speckit-tasks
```

### Source Code

```text
src/
├── accessibility/
│   ├── Announcements.tsx
│   └── types/cues.ts
├── app/
│   └── globals.css
├── modes/endless/
│   ├── rules/
│   │   └── certified-schedule.ts
│   ├── run/
│   │   ├── certified-presentation.ts
│   │   └── certified-run.ts
│   ├── screens/
│   │   ├── RunPanel.tsx
│   │   └── copy.ts
│   └── types/endless.ts
├── playfield/
│   ├── rendering/
│   │   ├── GameScene.ts
│   │   └── palettes.ts
│   └── types/playfield.ts
└── settings/
    ├── components/AccessibilitySettings.tsx
    ├── settings.ts
    └── types/settings.ts

tests/
├── e2e/
│   ├── accessibility.spec.ts
│   ├── encounters.spec.ts
│   └── playfield.spec.ts
└── unit/
    ├── certified-run.test.ts
    ├── certified-schedule.test.ts
    ├── pause.test.ts
    └── settings.test.ts
```

**Structure Decision**: This is an update to the existing Endless run, accessibility cue, settings, and Phaser presentation paths. No separate app, service, public API, or new persistence layer is needed. The visual contract is an internal user-interface contract.

## Phase 0: Outline & Research

The existing stack and integration points are established, so no technical unknowns remain. Research and decisions are recorded in [research.md](./research.md).

- Reuse the certified encounter scheduler and its renewal safety checks for assisted resume. Add a safe setback before the same eligible encounter while preserving run progress. Fall back to ordinary Resume if neighbor promises or cadence cannot be preserved.
- Treat the early warning and close/action-opening signal as two cue stages. For timed jumps, the existing opening signal also communicates closeness. No-action encounters receive a close signal without a jump instruction.
- Keep cue identity, order, and publication time in the current accessible cue path. The visual toggle controls only visual presentation.
- Give Light palettes an outline color independent of the playfield surface. Keep existing Dark values and verify text, graphic, and focus contrast separately.
- Apply W3C WCAG 2.2 contrast criteria by category. The project's 7:1 High Contrast text target is stricter than AA and is not applied to non-text graphics.

**Phase 0 Gate**: PASS. The WCAG criterion meanings are verified in the official W3C resources linked from `research.md`. No `NEEDS CLARIFICATION` items remain.

## Phase 1: Design & Contracts

- [data-model.md](./data-model.md) defines persisted preferences, the transient assisted-resume checkpoint, cue stages, and appearance variants.
- [contracts/accessibility-experience.md](./contracts/accessibility-experience.md) records the user-facing settings, resume, cue, and palette contract. No external API contract applies.
- [quickstart.md](./quickstart.md) provides focused automated and manual validation paths.

### Constitution Re-check

- **Client-only and local settings — PASS**: Existing browser persistence is reused. Resume checkpoint and cue metadata are transient.
- **English-first — PASS**: User-facing cue copy remains English and isolated from scheduling rules.
- **Responsive accessibility — PASS**: Both screen classes and all four theme/contrast combinations are included, with no color-only communication.
- **Bounded difficulty — PASS**: Existing profiles, maximum tier, cadence, and safe-route rules remain unchanged.
- **Verifiable simplicity — PASS**: Existing test runners and application systems cover the requirements. No new dependency or service is proposed.

**Design Gate**: PASS. No constitution violations, unresolved requirements, or unnecessary architecture complexity remain.
