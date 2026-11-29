# BlockLoopGo

## Development

Requirements: Node.js 22.14.0 or newer and npm 10.9.2 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000 while the development server is running.

## Playing

Click or tap the playfield, or press Space, to jump. Hold the input to jump
higher. Use the gear to choose Dark or Light, independently of High Contrast.
Rolling on the ground paints the track; jumps leave gaps that can be filled on a
later lap. Completing the ring adds 10 to 50 points depending on the current
tier and clears it for another cycle. Bonus points do not increase difficulty.

## Verification

```bash
npm run typecheck
npm run test:unit
npm run test:e2e
npm run build
```

Playwright uses Chromium, Firefox, and mobile Chromium/WebKit projects. Install the
browser binaries once with `npx playwright install chromium firefox webkit`.

Run the development-only tier-five accessibility fixture on loopback with:

```bash
npm run test:at:tier5
```

Open the printed `127.0.0.1` URL in Firefox with NVDA enabled. The fixture is
development-only and is not included in the static production export.