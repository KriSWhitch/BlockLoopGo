# Research: Full-Screen Endless Run Polish

## Browser viewport and visual direction

**Decision**: Fill the available browser viewport with a dynamic viewport height and a fallback; inset essential controls from safe areas. Let the bounded playfield cell size Phaser's resize container, and keep the full ring inside it. Give gameplay the dark, uncluttered composition of the references, without copying artwork or adding their mechanics. Allow Settings and results content to scroll within their views when necessary, including while editing a name on a phone.

**Rationale**: Mobile chrome changes the usable height, and a desktop-shaped card does not scale to portrait or short landscape. Giving the container its own definite bounds avoids canvas sizing feedback.

**Alternatives considered**: Native Fullscreen API (unnecessary permission/gesture and exit behavior); desktop fixed aspect ratio; sizing the container from the canvas.

Sources: [MDN viewport units](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length#relative_length_units_based_on_viewport), [WebKit safe areas](https://webkit.org/blog/7929/designing-websites-for-iphone-x/), [Phaser Scale Manager](https://docs.phaser.io/phaser/concepts/scale-manager).

## View navigation and frame lifecycle

**Decision**: Use mutually exclusive in-page views with named headings and deliberate focus restoration. The active Settings shortcut pauses first and opens the same Settings view reached from Pause. Back returns to Pause, not to an active run. Keep the existing run and announcement regions alive outside the view switch. Use the existing Phaser frame as the single active-time source and rebase on Start, Resume and Restart; do not accrue hidden/countdown time. A canceled countdown discards any provisional assistance changes and cannot advance play.

**Rationale**: This preserves explicit resume and separates accessibility preferences from gameplay without adding browser navigation or remounting the model. Keeping live regions mounted supports announcing content changes; it does not prove that NVDA speaks on time.

**Alternatives considered**: Separate Next.js routes (more state/lifecycle coordination), stacked dialogs (unnecessary nested focus management), independent animation callbacks for simulation and drawing (duplicated lifecycle and potential mismatch).

Source: [MDN ARIA live regions](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions).

## Track-aligned geometry and jump feedback

**Decision**: Use the encounter angle to define a radial and tangent basis. Anchor both barrier bases on the ring and extend the clearance face in the inward jump direction. Derive proportions from the track radius and the encounter's collision window and clearance, accounting for the visible ball radius so apparent clearance and overlap agree with the model. Use distinct low and tall silhouettes. Draw the player's inward displacement from its normalized model offset without the current extra `0.3` multiplier.

**Rationale**: The current barrier shapes use fixed pixel sizes and screen orientation. The renderer compresses jump distance but the physics already uses uncompressed track-radius units. Match the visual contact envelope and stop pose to the actual collision, rather than judging success only from the jump peak.

**Alternatives considered**: Rotate the current shapes alone (does not fix scale or contact); increase jump physics to hide the rendering problem (would shift cue/assistance windows and balance). This feature adjusts the visible ball and barrier together to match the existing contact threshold. Any proposed physics or collision-threshold change requires a separate decision and is not part of this visual correction.

Source: [Baseline controls, timing and balance](../001-endless-run/research.md#controls-timing-and-balance).

## Verification

**Decision**: Measure barrier placement and actual rendered jump/overlap in controlled scenes; also test real input paths with Playwright, keeping time-dependent assertions deterministic. Use the existing development-only tier-five launcher and recheck its exclusion from the export. Document real touch, performance and spoken-cue acceptance separately.

**Rationale**: The last baseline pass recorded 50 unit and 54 browser tests, with two expected desktop touch skips, plus typecheck and build. A scoped live-region locator fixed the earlier ambiguity with the framework route announcer. Those tests are useful regression evidence, not proof of the new geometry, physical touch, frame rate or spoken cue timing.

**Alternatives considered**: Screenshots only (no model or input proof), model tests only (missed the original projection problem), counting emulator results as physical evidence (not valid).

Source: [Baseline validation results](../001-endless-run/validation-results.md).
