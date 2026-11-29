# Ownership Map

## Extracted runtime and independent consumer

The exported `/` route uses `src/modes/endless/screens/RunPanel.tsx`. The mode owns the certified scheduler, obstacle catalog, profile rules, simulation and presentation adapter. Shared code receives projected frames and named cue data; the playfield owns its Phaser lifecycle, palette resolution and rolling decoration, while settings and records own their serialization and UI. The hosted consumer in `tests/fixtures/shared-app/` imports only shared capabilities through `tests/fixtures/shared-playfield.tsx`. It is excluded from the main browser project and is not part of the production route tree.

The following inventory records the starting point and is retained for comparison.

This is the pre-extraction inventory. Legacy source names in the table are relative to `src/features/endless-run/`. Destinations describe intended ownership, not completed moves.

| Current source | Intended owner |
| --- | --- |
| `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css` | App composition, metadata, global UI and theme tokens. The sole shipped route mounts Endless. |
| `frame-clock.ts`, `motion-spans.ts`, `playfield-geometry.ts`, `continuous-contact.ts` | Shared game timing, trajectories, projection and contact under `src/game/`; coordinate legacy data adapters with Endless rather than importing a mode. |
| `GameHost.tsx`, `GameScene.ts`, `trail.ts` | `src/playfield/` owns browser-only canvas lifecycle, projection/drawing and decorative motion. The existing host is only a route wrapper; canvas lifecycle currently lives in `RunPanel.tsx`. |
| `JumpControl.tsx`, `GameIconButton.tsx` | `src/controls/` owns reusable held-action controls and icon buttons. |
| `Announcements.tsx`, `audio-cues.ts` | `src/accessibility/` owns live output and audio, not the encounter schedule. |
| `AccessibilitySettings.tsx`, `settings.ts` | `src/settings/` owns preference UI, validation and defaults. |
| `storage.ts` | `src/storage/` owns safe browser-local access. |
| `LeaderboardTable.tsx`, `ScoreEntry.tsx`, `leaderboard.ts`, `score-submission.ts` | `src/records/` owns record views, ranking and submission. |
| `RunPanel.tsx`, `run.ts`, `encounters.ts`, `cues.ts`, `paint-cycle.ts` | `src/modes/endless/` owns screens, attempt orchestration, scoring, scheduling and paint awards. |
| `game-events.ts`, `copy.ts` | Currently mixed. Split declarations by the code that owns them and copy by the UI or mode that presents it. Shared types do not import view components or Endless. |

## Browser and asset boundaries

Read the installed Next.js App Router guides `05-server-and-client-components.md`, `server-and-client-boundary.md` and `lazy-loading.md` under `node_modules/next/dist/docs/01-app/`. The route and layout need not become client modules. `RunPanel.tsx` declares the existing client entry and loads `phaser` and `GameScene` inside its browser lifecycle. Keep that browser-only loading when the lifecycle moves to the shared host. Construct any callback-based host adapter below the client boundary, not as props crossing from the server route. If using `next/dynamic` with `ssr: false`, keep that declaration inside a Client Component.

There is no `public/` directory or standalone shipped artwork or audio asset. The scene and trail draw with Phaser, controls and playfield treatments live in views and CSS, and `audio-cues.ts` owns synthesized audio. Keep those assets with their owning surface rather than moving them into mode rules.

## Validation and operator tooling

| Location | Ownership and migration |
| --- | --- |
| `tests/unit/frame-clock.test.ts`, `motion-spans.test.ts`, `playfield-geometry.test.ts`, `continuous-contact.test.ts` | Shared simulation regression contracts. |
| `tests/unit/trail.test.ts` | Shared decorative rendering behavior. |
| `tests/unit/settings.test.ts`, `storage.test.ts`, `leaderboard.test.ts` | Preferences, browser storage and local records respectively. |
| `tests/unit/encounters.test.ts`, `encounter-feasibility.test.ts`, `cues.test.ts`, `pause.test.ts`, `paint-cycle.test.ts`, `run-paint.test.ts`, `run.test.ts` | Endless rules and run lifecycle. |
| `tests/e2e/accessibility.spec.ts`, `appearance.spec.ts`, `encounters.spec.ts`, `jump-motion.spec.ts`, `leaderboard.spec.ts`, `pause.spec.ts`, `playfield.spec.ts`, `run.spec.ts`, `settings.spec.ts`, `tier-five.spec.ts`, `track-paint.spec.ts` | Integrated shipped route checks. Keep shared-only fixture tests in a separate dev app and project. |
| `tests/fixtures/playfield.ts`, `tier-five.ts` | Test-only scenario helpers; not a mode, production route, or substitute for ordinary progression. |
| `scripts/at-tier5.mjs` | Operator-driven accessibility scenario, invoked through `npm run test:at:tier5`. |
| `package.json`, `package-lock.json`, `next.config.ts`, `next-env.d.ts`, `tsconfig.json`, `postcss.config.mjs`, `playwright.config.ts`, `vitest.config.ts`, `.gitignore` | Repository tooling, export, test runners, and generated-file boundaries. |

## Documentation and references

`README.md` is the current project entry point and `PROGRESS.md` is the project status log. `AGENTS.md` and `.specify/` hold development guidance and workflow tooling. This feature's spec, plan, research, data model, contracts, quickstart and tasks describe the active migration; the ownership map and validation evidence stay with them.

Keep `specs/001-endless-run/`, `specs/002-gameplay-ux-polish/`, `specs/003-refine-circular-gameplay/` and `specs/004-refine-gameplay-presentation/` intact as historical requirements and regression references. Their old paths and validation records describe those snapshots; do not rewrite them to point to the new owners. The root `test-output.txt` is historical output, not feature 005 evidence. `docs/temp/` contains ignored Spec Kit reference material, not runtime dependencies.