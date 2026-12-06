# 🔁 Block Loop Go

## 🎮 Overview

Block Loop Go is a small, accessible arcade game about timing your jumps on a
circular track. The ball moves automatically. You choose when to jump, avoid
obstacles, and complete painted laps to build your score.

The project was created for a software development portfolio and to demonstrate
feature development with **SpecKit**: requirements, design decisions, task
breakdown, implementation, and validation are kept alongside the code in
[`specs/`](./specs/).

## 🌐 Live Demo

**Play in your browser:** [Block Loop Go](https://kriswhitch.github.io/BlockLoopGo/)

<details>
<summary><b>Click here to see a gameplay video</b></summary>

https://github.com/user-attachments/assets/b1f3b59c-7812-4c12-a03d-fa4297c9150b
</details>

## ✨ Highlights

- One-button gameplay: keyboard, mouse, and touch controls.
- Three building heights and low, mid, and high aircraft, each with a distinct
  response.
- Standard and Simplified difficulty options, including safe combined encounters.
- Accessibility options for contrast, motion, written notices, and resuming play.
- Responsive circular playfield, track painting, scoring, and local leaderboards.
- Automated unit and browser tests across desktop and mobile browsers.

## 🕹️ How to Play

1. Start a run. The ball moves around the track automatically.
2. Press **Space**, click, or tap the playfield to jump. Hold longer to jump
   higher, then release to come back down.
3. Stay on the track by not pressing Jump. Mid and high aircraft pass above the
   grounded ball. Jump over low aircraft and buildings.
4. Follow obstacle warnings and the timing cue. Complete painted laps to earn
   points, and avoid collisions to keep your run going.

For the in-game guide, open **Settings → Rules** before or during a run.

## ♿ Accessibility

The Settings menu includes:

| Option | What it does |
| --- | --- |
| **Standard / Simplified** | Choose the regular pace or a slower pace with longer warnings and one obstacle at a time. Applies to the next attempt. |
| **On-screen obstacle notices** | Show or hide written notices. Screen-reader announcements remain available. |
| **Dark / Light theme** | Choose the visual theme. |
| **High contrast** | Increase distinction between important game elements. |
| **Reduced motion** | Reduce the moving trail or follow the device preference. |
| **Resume Assistance** | When available, get a fresh response window for a warned jump after pausing. |

The timing cue also has a short sound. Obstacle and timing information is
available through written and screen-reader announcements.

## 🧱 Technology

### Application

- **Next.js 16** with the App Router and static export
- **React 19**
- **TypeScript 5**
- **Phaser 3** for the game playfield
- **Tailwind CSS 4** for styling

### Quality and testing

- **Vitest** for unit tests
- **Playwright** for browser and responsive UI tests
- **SpecKit** artifacts for feature specifications, planning, and implementation

## 🚀 Run Locally

Requirements: **Node.js 22.14+** and **npm 10.9+**.

```bash
git clone https://github.com/KriSWhitch/BlockLoopGo.git
cd BlockLoopGo
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 🧪 Validation

Run the application checks:

```bash
npm run typecheck
npm run test:unit
npm run test:e2e
npm run build
```

Playwright uses Chromium, Firefox, mobile Chromium, and mobile WebKit. Install
the browser binaries once with:

```bash
npx playwright install chromium firefox webkit
```

For a manual screen-reader check of the tier-five game state, run
`npm run test:at:tier5`, then open the printed loopback URL in Firefox with NVDA
enabled.

## 🚀 GitHub Pages

The game is published as a static site; gameplay runs in the browser and does
not require a backend. The [Pages workflow](./.github/workflows/deploy-pages.yml)
checks types, runs unit tests, builds the static export, and deploys it after
pushes to `main`. You can also start it manually with **Actions → Deploy to
GitHub Pages → Run workflow** on `main`.

To enable deployment, set **Settings → Pages → Build and deployment → Source**
to **GitHub Actions**. The production build uses the `/BlockLoopGo/` project
path and uploads the generated `out/` directory.

## 🗂️ Repository Map

| Path | Purpose |
| --- | --- |
| [`src/game/`](./src/game/) | Motion, geometry, and collision primitives |
| [`src/modes/endless/`](./src/modes/endless/) | Endless gameplay, obstacle rules, screens, and scheduling |
| [`src/playfield/`](./src/playfield/) | Phaser rendering and playfield integration |
| [`src/settings/`](./src/settings/) | Persistent settings and accessibility controls |
| [`src/accessibility/`](./src/accessibility/) | Announcements and audio timing cues |
| [`src/records/`](./src/records/) | Scores and leaderboard logic |
| [`tests/`](./tests/) | Unit tests, browser tests, and development fixtures |
| [`specs/`](./specs/) | SpecKit feature specifications, plans, tasks, and validation notes |

## 🧭 Project Notes

This is a portfolio and learning project, not an online service with a backend.
Settings and leaderboards are stored in the browser; there is no account or
remote-score backend.
