# Research: Endless Run Gameplay

## Runtime and Rendering

**Decision**: Use TypeScript, React and the Next.js App Router with static export (`output: 'export'`). Bundle Phaser for the 2D scene and frame loop; initialize it only after client mount and destroy it on unmount. React owns semantic controls and text; a single testable gameplay model owns timing, collisions and score. Phaser renders the model and drives its clock without a second animation loop.

**Rationale**: Static output runs on ordinary HTTP hosting without a Next.js runtime server. Phaser provides a tested scene lifecycle and 2D rendering; circular movement, jump clearance and collision are specific to this game. Neither static prerender nor the render canvas is an appropriate place for browser storage or accessible UI.

**Alternatives considered**: Runtime Next.js deployment adds no value for this release; raw Canvas or SVG would require building more of the frame and scene plumbing. Pin compatible dependency versions and commit the npm lockfile during setup. Node 22.14.0 and npm 10.9.2 were observed locally; verify the selected packages against the setup runtime instead of treating those versions as fixed requirements. The hosting provider is outside this feature.

Sources: [Next.js static exports](https://nextjs.org/docs/app/guides/static-exports), [Next.js client components](https://nextjs.org/docs/app/getting-started/server-and-client-components), [Phaser scenes](https://docs.phaser.io/phaser/concepts/scenes), [MDN canvas accessibility](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/canvas#accessibility).

## Styling and Design Tokens

**Decision**: Use Tailwind CSS v4 utilities as the required default for all DOM and component styling, with the official Next.js PostCSS integration: `tailwindcss`, `@tailwindcss/postcss`, and `postcss`; configure the plugin in `postcss.config.mjs` and import Tailwind from `src/app/globals.css`. Do not introduce CSS Modules, SCSS, or another component-styling system. Limit the global stylesheet to the Tailwind import, shared color/typography/motion tokens as CSS custom properties, and required global rules. React selects the default or high-contrast token set on the Phaser host. After client mount and on palette changes, a typed theme bridge in `src/features/endless-run/GameHost.tsx` reads the host's resolved custom properties and supplies the resulting palette to `GameScene`; Phaser drawing uses these supplied values rather than maintaining duplicate color constants. This satisfies the project-wide Tailwind CSS requirement without adding a competing styling approach.

**Rationale**: Tailwind v4's CSS-first setup keeps the styling toolchain aligned with the App Router and centralizes theme tokens while allowing React components to keep their styles close to their markup.

**Alternatives considered**: Tailwind v3's JavaScript configuration and directives are unnecessary for a new project; CSS Modules or a separate component styling library would introduce a competing styling approach.

Source: [Tailwind CSS Next.js installation guide](https://tailwindcss.com/docs/installation/framework-guides/nextjs).

## Controls, Timing and Balance

**Decision**: Use the focused Jump control with Space key press/release or touch press/release; keyboard autorepeat does not start another jump. Use labeled buttons for Start, Pause, Resume and Restart. Cancel the held input on pause, lost input focus or pointer cancellation. Use active elapsed simulation time, never frame counts; reset the frame baseline on explicit Resume and discard hidden time. The Page Visibility API triggers pause, and foregrounding never resumes play.

**Rationale**: Both inputs share one jump rule. Separating display refresh, active time and rendering effects prevents refresh rate, viewport changes and reduced-motion settings from changing the rules.

**Alternatives considered**: Global Space interception can conflict with focused controls; real-time catch-up after backgrounding violates the pause requirement. A general physics engine is unnecessary for a constrained circular track and radial clearance test.

The following are planned starting values, not measured playtest results. Score is `floor(scoring seconds * 10)`; active time spent on an extra assisted approach does not count toward scoring time. `R` is the track radius. A grounded press raises the ball at `0.8 R/s`; release, or reaching 460 ms of ascent, starts descent at the same rate. An early release still allows a minimum 240 ms of ascent. This produces peak heights from `0.192 R` to `0.368 R`. A press while airborne does not queue a jump.

| Tier | Score threshold | Speed (revolutions/s) | Minimum encounter spacing (s) | Available patterns |
| --- | ---: | ---: | ---: | --- |
| 1 | 0 | 0.20 | 6.0 | Low barrier |
| 2 | 100 | 0.23 | 5.5 | Low barrier, tall barrier |
| 3 | 250 | 0.26 | 5.0 | Low barrier, tall barrier |
| 4 | 450 | 0.29 | 4.5 | Low barrier, tall barrier |
| 5 | 700 | 0.32 | 4.0 | Low barrier, tall barrier |

Use the score to select a tier when scheduling the next encounter immediately after the previous barrier is passed; speed changes between encounters, never after a warning for an encounter has been issued. Encounter spacing is measured center to center; first contact center is 6 seconds after Start, and subsequent encounters use the selected tier's minimum. Introduce the tall barrier on the first tier-2-or-higher encounter, then alternate patterns. Show the obstacle on the track from its warning point so it never appears more than one revolution ahead. Retire a passed obstacle. For either pattern, collision occurs if radial clearance is below its threshold at any time within 60 ms on either side of the encounter center. A low barrier requires `0.064 R` (tap); a tall barrier requires `0.20 R` (hold). Checks must cover the entire overlap window even if a frame crosses it.

Sources: [MDN requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame), [Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API).

## Nonvisual Play and Reduced Motion

**Decision**: Use semantic HTML controls, a readable current score, a ranked table, and concise English live announcements for state changes and new records. A separate live region warns 2.75 s before encounter center and names the pattern and response (for example, "Tall barrier. Hold jump."). A distinct audio marker signals the opening of the valid jump-start window for the recommended input after user-initiated activation. Do not speak score increments. Cancel pending cues on pause or end. On explicit Resume, re-announce a pending warning during the two-second ready countdown while the simulation remains paused. Resume Assistance is a separate, locally saved toggle, off by default and not tied to screen-reader detection. Without assistance, keep the original position and timing. With assistance, re-time and reposition only the pending obstacle when the jump window is still open and the player has not started the jump for it: restart its approach with the same warning lead and full action window; reissue the audio marker at the new opening. Preserve player position at resumption, pattern, tier, speed, and accrued score. Exclude exactly the added encounter delay from subsequent scoring time, accumulating exclusions if more than one assisted delay occurs; do not rewind the active clock. Before the window, after it closes, or after the player has started the jump, keep the original encounter timing and do not reset jump progress. Honor the system reduced-motion preference when no local override exists; reduced motion changes decorative effects only.

For Resume Assistance, use the same recommended jump-start window as the audio marker: a tap for the low barrier and maximum hold for the tall barrier. Both the opening and the latest valid start are included. A longer jump that could clear the low barrier earlier does not open its assistance window early.

**Rationale**: A canvas alone cannot expose this information. Live-region delivery can be delayed or suppressed, so publishing a DOM update does not establish that the player heard it in time. Keep cue spacing and wording short, and verify that the marker is distinguishable and timed for actual play on the reference setup.

**Alternatives considered**: Announcing every frame or score update floods speech. Speech-only last-moment alerts rely on timing the browser and assistive technology do not guarantee. Audio-only warnings omit screen-reader access to the pattern and response. Use an actual NVDA playthrough to verify the combined design; if cues are missed, tune lead time, spacing or the jump window and retest. Do not waive FR-016 or SC-011.

Sources: [W3C status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html), [W3C alert pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alert/), [MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion).

## Local Data

**Decision**: Store records and settings under separate versioned JSON keys in `localStorage`, scoped to the current origin and browser profile. Read only on the client; validate decoded data. Treat missing data as empty/default, and handle read, parse and write failures without blocking play. On failure retain usable in-memory data for the current page and give a non-blocking notice that reload persistence is unavailable; a successful in-memory save is not presented as durable.

**Rationale**: At most ten scores and three preferences are small, infrequently written values. Save only on accepted submission or settings changes; avoid synchronous storage calls in the game loop.

**Alternatives considered**: `sessionStorage` would not retain records across ordinary browser restarts; IndexedDB adds asynchronous database lifecycle and migrations without a need for indexed queries. No remote fallback.

Source: [MDN localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).

## Verification Targets

**Decision**: Use Vitest for deterministic rules and storage-adapter tests; Playwright for browser flows, DOM accessibility, and desktop/mobile viewport checks. Validate on current desktop Chromium and Firefox, plus physical Android Chrome and iOS Safari for touch and foreground/background behavior. The initial screen-reader acceptance pair is NVDA with Firefox on Windows, using a keyboard. Record actual browser, OS, device and NVDA versions in the validation results; other assistive-technology combinations are not claimed as supported by this plan.

**Rationale**: Logic tests can drive active time and patterns without waiting for a real run. Browser tests verify wiring, not real speech, input handling on physical touch devices or actual device performance. Use 60 FPS as a profiling goal on 60 Hz reference devices, not a correctness assumption or a claim about all hardware.

**Alternatives considered**: Browser tests alone are slower and make timing cases more fragile; automated accessibility checks cannot replace a no-visual playthrough with the actual screen reader. Emulation is useful for layout regression but does not replace physical-device checks.

Sources: [Vitest guide](https://vitest.dev/guide/), [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing), [Playwright emulation](https://playwright.dev/docs/emulation).