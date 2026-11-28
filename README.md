# BlockLoopGo

## Development

Requirements: Node.js 22.14.0 or newer and npm 10.9.2 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000 while the development server is running.

## Verification

```bash
npm run typecheck
npm run test:unit
npm run test:e2e
npm run build
```

Playwright uses Chromium, Firefox, and mobile Chromium/WebKit projects. Install the
browser binaries once with `npx playwright install chromium firefox webkit`.