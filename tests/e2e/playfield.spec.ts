import { expect, test, Page } from "@playwright/test";
import { createPlayfieldGeometry, TRACK_CENTER_RADIUS, TRACK_WIDTH } from "../../src/modes/endless/rules/legacy-obstacle-geometry";
import { FIXTURE_OVERLAP, REFERENCE_VIEWPORTS } from "../fixtures/playfield";
import { createPlayfieldGeometry as createGeometry, TRACK_CENTER_RADIUS as CERTIFIED_TRACK_CENTER_RADIUS } from "../../src/game/geometry/playfield-geometry";
import { OBSTACLE_CATALOG } from "../../src/modes/endless/rules/obstacle-catalog";

for (const viewport of REFERENCE_VIEWPORTS) for (const theme of ["dark", "light"]) for (const highContrast of [false, true])
  for (const reducedMotion of [false, true]) {
  test(`certified adjacent pixels at ${viewport.width}x${viewport.height}, ${theme}, high contrast ${highContrast}, reduced motion ${reducedMotion}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript((settings) => localStorage.setItem("block-loop-go:settings", JSON.stringify(settings)),
      { version: 1, theme, highContrast, reducedMotion });
    for (const [pattern, { points }] of Object.entries(OBSTACLE_CATALOG)) for (const pose of ["grounded", "airborne"]) {
      await test.step(`${pattern}, ${pose}`, async () => {
        await page.goto(`/?fixture=certified-visual&pattern=${pattern}&pose=${pose}`);
        const canvas = page.locator(".playfield canvas").last();
        await expect(page.locator(".run-state")).toHaveText("Run active");
        await expect(canvas).toBeVisible();
        const { width, height } = (await canvas.boundingBox())!;
        const { center, ballRadius, trackRadius, playerPosition } = createGeometry({
          width, height, view: "active", playerAngle: 180, radialOffset: pose === "grounded" ? 0 : 0.18,
        });
        const hazard = { left: center.x + Math.min(...points.map(({ x }) => x)) * trackRadius,
          right: center.x + Math.max(...points.map(({ x }) => x)) * trackRadius,
          halfHeight: Math.max(...points.map(({ y }) => Math.abs(y))) * trackRadius };
        await expect(async () => {
          const sample = await canvas.evaluate((el: HTMLCanvasElement, { width, height, center, ballRadius, playerPosition, ring, hazard }) => {
          const ctx = el.getContext("2d")!;
          const samples = ctx.getImageData(0, 0, el.width, el.height).data;
          const px = (x: number, y: number) => {
            const i = (Math.floor(y * el.height / height) * el.width + Math.floor(x * el.width / width)) * 4;
            return (samples[i] << 16) | (samples[i + 1] << 8) | samples[i + 2];
          };
          const css = getComputedStyle(el);
          const token = (name: string) => {
            const hex = css.getPropertyValue(name).trim().slice(1);
            return parseInt(hex.length === 3 ? hex.replace(/./g, (digit) => digit.repeat(2)) : hex, 16);
          };
          const lum = (color: number) => [16, 8, 0].reduce((sum, shift, i) => {
            const s = ((color >> shift) & 255) / 255;
            return sum + [0.2126, 0.7152, 0.0722][i] * (s < 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
          }, 0);
          const ratio = (a: number, b: number) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
          const surface = px(center.x, center.y);
          const outline = token("--outline");
          const paint = px(center.x + ring * Math.cos(Math.PI / 6), center.y + ring * Math.sin(Math.PI / 6));
          const track = px(center.x, center.y + ring);
          const ball = px(playerPosition.x, playerPosition.y - ballRadius * 0.55);
          const ballInterior = px(playerPosition.x + ballRadius * 0.4, playerPosition.y);
          const ballEdge = px(playerPosition.x, playerPosition.y - ballRadius - 1);
          let obstacleEdge = 0;
          for (let x = Math.ceil(hazard.left); x <= hazard.right; x++) {
            for (let y = -hazard.halfHeight; y <= hazard.halfHeight; y++) {
              const inside = px(x, center.y + y);
              if (inside !== token("--obstacle")) continue;
              for (const direction of [-1, 1]) for (let delta = 1; delta <= 4; delta++) {
                const outside = px(x, center.y + y + direction * delta);
                if (outside !== token("--obstacle")) obstacleEdge = Math.max(obstacleEdge, ratio(inside, outside));
              }
            }
          }
          return {
            paintColors: [paint.toString(16), token("--paint").toString(16)],
            matchingFills: { ball: ball === token("--ball"), ballInterior: ballInterior === token("--ball"), paint: paint === token("--paint"),
              track: track === token("--track"), surface: surface === token("--surface") },
            ratios: { obstacleEdge, ballEdge: ratio(ball, ballEdge), track: ratio(track, surface),
              paintTransition: ratio(paint, track) },
          };
          }, { width, height, center, ballRadius, playerPosition, ring: trackRadius * CERTIFIED_TRACK_CENTER_RADIUS, hazard });
          expect(sample.matchingFills, `paint pixel vs palette: ${sample.paintColors.join(" / ")}`).toEqual({
            ball: true, ballInterior: true, paint: true, track: true, surface: true,
          });
          for (const [role, contrast] of Object.entries(sample.ratios)) {
            expect(contrast, role).toBeGreaterThanOrEqual(3);
          }
        }).toPass({ timeout: 2500 });
      });
    }
  });
}

for (const viewport of REFERENCE_VIEWPORTS) {
  test(`uses independent Light outlines and preserves Dark outline colors at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.locator(".playfield canvas").waitFor();
    const palette = async () => page.locator(".playfield canvas").last().evaluate((canvas) => {
      const style = getComputedStyle(canvas);
      return {
        surface: style.getPropertyValue("--surface").trim(),
        outline: style.getPropertyValue("--outline").trim(),
      };
    });

    await page.getByRole("button", { name: "Settings" }).click();
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    await page.getByLabel("Theme").selectOption("light");
    for (const highContrast of [false, true]) {
      await page.getByLabel("High contrast").setChecked(highContrast);
      const colors = await palette();
      expect(colors.outline).not.toBe(colors.surface);
      expect(colors.outline).toMatch(/^#[0-9a-f]{6}$/i);
    }

    await page.getByLabel("Theme").selectOption("dark");
    for (const highContrast of [false, true]) {
      await page.getByLabel("High contrast").setChecked(highContrast);
      const colors = await palette();
      expect(colors.outline).toBe(colors.surface);
    }
  });
}

for (const viewport of REFERENCE_VIEWPORTS) {
  test(`separates both obstacle silhouettes from neutral and painted track in grayscale at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize(viewport);
    for (const theme of ["dark", "light"]) for (const highContrast of [false, true]) {
      await page.goto("/");
      await page.evaluate((settings) => localStorage.setItem("block-loop-go:settings", JSON.stringify(settings)),
        { version: 1, theme, highContrast, reducedMotion: true });
      for (const pattern of ["low-barrier", "tall-barrier"] as const) for (const painted of [false, true]) {
        await page.goto(`/?fixture=playfield&pattern=${pattern}&pose=threshold&paint=${Number(painted)}`);
        const canvas = page.locator(".playfield canvas").last();
        await expect(page.locator(".run-state")).toHaveAttribute("data-state", "active");
        await expect(canvas).toBeVisible();
        const rect = (await canvas.boundingBox())!;
        const { center, trackRadius, barrierFootprint } = createPlayfieldGeometry({
          ...rect, view: "active", playerAngle: 0, radialOffset: 0,
          barrier: { patternId: pattern, trackAngle: 0 },
        });

        const [, base, tip] = barrierFootprint!.points;
        // Sample beyond the center stripe, not on the antialiased base.
        const fraction = 0.65;
        const x = base.x + (tip.x - base.x) * fraction;
        const edgeY = base.y + (tip.y - base.y) * fraction;
        await assertBarrierPixels(canvas, {
          x, ringX: center.x + trackRadius * TRACK_CENTER_RADIUS, y: center.y, edgeY,
          width: rect.width, height: rect.height,
        }, { theme, highContrast, pattern, painted });
      }
    }
  });
  test(`renders a distinct bird and ground lane at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
          for (const theme of ["dark", "light"]) for (const highContrast of [false, true]) {
            await page.goto("/");
            await page.evaluate((settings) => localStorage.setItem("block-loop-go:settings", JSON.stringify(settings)),
              { version: 1, theme, highContrast, reducedMotion: true });
            for (const paint of [0, 1]) {
              await page.goto(`/?fixture=playfield&pattern=bird&pose=grounded&paint=${paint}`);
              const canvas = page.locator(".playfield canvas").last();
              await expect(page.locator(".run-state")).toHaveAttribute("data-state", "active");
              await expect(canvas).toBeVisible();
              const rect = (await canvas.boundingBox())!;
              const field = createPlayfieldGeometry({
                ...rect, view: "active", playerAngle: 0, radialOffset: 0,
                barrier: { patternId: "bird", trackAngle: 0 },
              });
              const points = {
                bird: (() => {
                  const vertices = field.barrierFootprint!.points;
                  const center = vertices.reduce((sum, point) => ({ x: sum.x + point.x, y: sum.y + point.y }), { x: 0, y: 0 });
                  return { x: center.x / vertices.length, y: center.y / vertices.length };
                })(),
                lane: field.center,
                ball: field.playerPosition,
                ballOutline: { x: field.playerPosition.x, y: field.playerPosition.y - field.ballRadius - 1 },
              };
              await expect(async () => {
                const sample = await canvas.evaluate((el, coordinates) => {
                  const canvas = el as HTMLCanvasElement;
                  const { width, height } = canvas.getBoundingClientRect();
                  const context = canvas.getContext("2d")!;
                  const style = getComputedStyle(canvas);
                  const pixels = Object.values(coordinates).map(({ x, y }) => Array.from(context.getImageData(
                    Math.floor(x * canvas.width / width), Math.floor(y * canvas.height / height), 1, 1).data).slice(0, 3));
                  const token = (name: string) => {
                    const value = style.getPropertyValue(name).trim().slice(1);
                    return (value.length === 3 ? [...value].map((c) => c + c) : value.match(/../g)!).map((part) => parseInt(part, 16));
                  };
                  return { pixels, tokens: ["--obstacle", "--surface", "--ball", "--outline"].map(token) };
                }, points);
                const expected = [sample.tokens[0], sample.tokens[1], sample.tokens[2], sample.tokens[3]];
                for (const [index, pixel] of sample.pixels.entries()) {
                  expect(Math.max(...pixel.map((channel, i) => Math.abs(channel - expected[index][i]))),
                    `${theme}/${highContrast}, paint=${paint}, ${Object.keys(points)[index]}: ${pixel} versus ${expected[index]}`).toBeLessThanOrEqual(10);
                }
                const luminance = (rgb: number[]) => rgb.reduce((sum, channel, index) => {
                  const value = channel / 255;
                  return sum + [0.2126, 0.7152, 0.0722][index] * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
                }, 0);
                for (const index of theme === "light" ? [0, 3] : [0]) {
                  const [low, high] = [luminance(sample.pixels[index]), luminance(sample.pixels[1])].sort((a, b) => a - b);
                  expect((high + 0.05) / (low + 0.05), JSON.stringify({ theme, highContrast, index, pixels: sample.pixels })).toBeGreaterThanOrEqual(3);
                }
                const ballBackdrop = theme === "light" ? sample.pixels[3] : sample.pixels[1];
                const [ballLow, ballHigh] = [luminance(sample.pixels[2]), luminance(ballBackdrop)].sort((a, b) => a - b);
                expect((ballHigh + 0.05) / (ballLow + 0.05), JSON.stringify({ theme, highContrast, pixels: sample.pixels })).toBeGreaterThanOrEqual(3);
              }).toPass({ timeout: 2500 });
            }
          }
  });
}

async function assertBarrierPixels(
  canvas: ReturnType<Page["locator"]>,
  coordinates: { x: number; ringX: number; y: number; edgeY: number; width: number; height: number },
  { theme, highContrast, pattern, painted }: { theme: string; highContrast: boolean; pattern: string; painted: boolean },
) {
      const sample = () => canvas.evaluate((el, { x, ringX, y, edgeY, width, height, painted }) => {
        const canvas = el as HTMLCanvasElement;
        const context = canvas.getContext("2d")!;
        const style = getComputedStyle(el);
        const color = (token: string) => {
          const value = style.getPropertyValue(token).trim().slice(1);
          return (value.length === 3 ? [...value].map((c) => c + c) : value.match(/../g)!).map((c) => parseInt(c, 16));
        };
        const pixel = (px: number, py: number) => Array.from(context.getImageData(
          Math.floor(px * canvas.width / width), Math.floor(py * canvas.height / height), 1, 1).data).slice(0, 3);
        const colorError = (a: number[], b: number[]) => Math.max(...a.map((value, i) => Math.abs(value - b[i])));
        const nearest = (px: number, py: number, target: number[]) => {
          let result = pixel(px, py);
          let error = colorError(result, target);
          for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) {
            const candidate = pixel(px + dx, py + dy);
            const candidateError = colorError(candidate, target);
            if (candidateError < error) {
              result = candidate;
              error = candidateError;
            }
          }
          return result;
        };
        const surface = color("--surface");
        const outline = color("--outline");
        const obstacle = color("--obstacle");
        const paint = color("--paint");
        const track = color("--track");
        const boundaryColor = outline.some((channel, index) => channel !== surface[index]) ? outline : surface;
        return {
          surface, outline, obstacle: color("--obstacle"),
          paint, track,
          solid: nearest(x, y, obstacle), boundary: nearest(x, edgeY, boundaryColor),
          adjacent: nearest(ringX, y + 16, painted ? paint : track),
        };
      }, { ...coordinates, painted });
      await expect(async () => {
        const pixels = await sample();
        const luminance = (rgb: number[]) => rgb.reduce((sum, channel, index) => {
          const value = channel / 255;
          return sum + [0.2126, 0.7152, 0.0722][index] * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
        }, 0);
        const contrast = (a: number[], b: number[]) => {
          const [lo, hi] = [luminance(a), luminance(b)].sort((a, b) => a - b);
          return (hi + 0.05) / (lo + 0.05);
        };
        const label = `${theme} contrast=${highContrast}, ${pattern}, painted=${painted}`;
        const colorError = (a: number[], b: number[]) => Math.max(...a.map((value, i) => Math.abs(value - b[i])));
        expect(colorError(pixels.solid, pixels.obstacle), `${label}: obstacle`).toBeLessThanOrEqual(10);
        expect(colorError(pixels.boundary, theme === "light" ? pixels.outline : pixels.surface), `${label}: boundary`).toBeLessThanOrEqual(10);
        expect(colorError(pixels.adjacent, painted ? pixels.paint : pixels.track), `${label}: ring`).toBeLessThanOrEqual(10);
        expect(contrast(pixels.boundary, pixels.solid)).toBeGreaterThanOrEqual(3);
        expect(contrast(pixels.boundary, pixels.adjacent), JSON.stringify({ theme, highContrast, pattern, painted, pixels })).toBeGreaterThanOrEqual(3);
        expect(contrast(pixels.paint, pixels.track)).toBeGreaterThanOrEqual(3);
      }).toPass({ timeout: 2000 });
}

async function sampleAtThreshold(
  page: Page,
  pattern: string,
  pose: string,
  viewport = { width: 844, height: 390 },
  highContrast = false,
) {
  await page.setViewportSize(viewport);
  if (highContrast) {
    await page.addInitScript(() => {
      localStorage.setItem("block-loop-go:settings", JSON.stringify({
        version: 1,
        highContrast: true,
        reducedMotion: null,
        resumeAssistance: false,
      }));
    });
  }
  await page.goto(`/?fixture=playfield&pattern=${pattern}&pose=${pose}`);
  const canvas = page.locator(".playfield canvas").last();
  await expect(canvas).toBeVisible();
  await expect(page.locator(".run-state")).toHaveText("Run active");
  await expect.poll(() => canvas.evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The playfield canvas has no 2D context.");
    return Array.from(context.getImageData(1, 1, 1, 1).data);
  })).toEqual(highContrast ? [16, 21, 27, 255] : [17, 25, 30, 255]);
  const rect = (await canvas.boundingBox())!;
  const geometry = createPlayfieldGeometry({
    ...rect, view: "active", playerAngle: 0, radialOffset: 0,
    barrier: { patternId: pattern === "tall-barrier" ? "tall-barrier" : "low-barrier", trackAngle: 0 },
  });
  return canvas.evaluate((element, { x, y }) => {
    const canvas = element as HTMLCanvasElement;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The playfield canvas has no 2D context.");
    const rect = canvas.getBoundingClientRect();
    const pixelX = Math.floor(x * canvas.width / rect.width);
    const pixelY = Math.floor(y * canvas.height / rect.height);
    return Array.from(context.getImageData(pixelX, pixelY, 1, 1).data).slice(0, 3);
  }, { x: geometry.center.x + geometry.barrierFootprint!.innerRadius + 2, y: geometry.center.y });
}

async function sampleHighContrastScene(
  page: Page,
  pattern: string,
  pose: string,
  viewport: { width: number; height: number },
) {
  await sampleAtThreshold(page, pattern, pose, viewport, true);
  const canvas = page.locator(".playfield canvas").last();
  const rect = (await canvas.boundingBox())!;
  const radialOffset = (pattern === "tall-barrier" ? 0.2 : 0.064) - (pose === "under" ? FIXTURE_OVERLAP : 0);
  const geometry = createPlayfieldGeometry({
    ...rect, view: "active", playerAngle: 0, radialOffset,
    barrier: { patternId: pattern === "tall-barrier" ? "tall-barrier" : "low-barrier", trackAngle: 0 },
  });
  return canvas.evaluate((element, { player, ringX, ringY }) => {
    const canvas = element as HTMLCanvasElement;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The playfield canvas has no 2D context.");
    const rect = canvas.getBoundingClientRect();
    const pixelAt = (cssX: number, cssY: number) => {
      const x = Math.floor(cssX * canvas.width / rect.width);
      const y = Math.floor(cssY * canvas.height / rect.height);
      return Array.from(context.getImageData(x, y, 1, 1).data).slice(0, 3);
    };
    return {
      player: pixelAt(player.x, player.y),
      barrier: [-2, 0, 2].map((dy) => pixelAt(ringX, ringY + dy))
        .sort((a, b) => b[0] - a[0])[0],
    };
  }, { player: geometry.playerPosition, ringX: geometry.barrierFootprint!.points[0].x - 1.5, ringY: geometry.center.y });
}

test("renders visible overlap just below the unchanged clearance threshold", async ({ page }) => {
  for (const pattern of ["low-barrier", "tall-barrier"]) {
    const tangent = await sampleAtThreshold(page, pattern, "threshold");
    const overlap = await sampleAtThreshold(page, pattern, "under");

    expect(tangent[2]).toBeGreaterThan(120);
    expect(overlap[2]).toBeLessThan(tangent[2] - 25);
  }
});

test("adds a fading trail to the committed jump unless Reduced Motion is enabled", async ({ page }) => {
  await page.clock.install();
  const counts = [];
  for (const reduced of [false, true]) {
    await page.goto("/");
    await page.evaluate((value) => localStorage.setItem("block-loop-go:settings", JSON.stringify({ version: 1, reducedMotion: value })), reduced);
    await page.reload();
    const canvas = page.locator(".playfield canvas");
    await expect(canvas).toBeVisible();
    await page.getByRole("button", { name: "Start run" }).click();
    await page.keyboard.down("Space");
    await page.clock.runFor(270);
    await page.keyboard.up("Space");
    const coloredPixels = () => canvas.evaluate((el) => {
      const canvas = el as HTMLCanvasElement;
      const pixels = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
      let total = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] > 45 && pixels[i] > pixels[i + 1] + 15 && pixels[i + 1] > pixels[i + 2]) total++;
      }
      return total;
    });
    counts.push(await coloredPixels());
    await page.clock.runFor(500);
    await expect(page.locator(".run-state")).toHaveAttribute("data-state", "active");
  }
  expect(counts[0]).toBeGreaterThan(counts[1] + 8);
});

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  for (const pattern of ["low-barrier", "tall-barrier"]) {
    test(`renders ${pattern} collision poses at ${viewport.width}px in high contrast`, async ({ page }) => {
      for (const pose of ["threshold", "under"]) {
        const samples = await sampleHighContrastScene(page, pattern, pose, viewport);
        expect(samples.player).toEqual([255, 230, 0]);
        expect(samples.barrier).toEqual([255, 255, 255]);
      }
    });
  }
}
for (const viewport of REFERENCE_VIEWPORTS) {
  test(`centers and separates the active HUD at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.locator(".playfield canvas").waitFor();
    await page.getByRole("button", { name: "Start run" }).click();
    const header = page.locator(".game-header");
    const bounds = (await header.boundingBox())!;
    const topPadding = await header.evaluate((element) => Number.parseFloat(getComputedStyle(element).paddingTop));
    expect(topPadding).toBeGreaterThanOrEqual(14);
    const title = (await header.getByRole("heading").boundingBox())!;
    const score = (await header.locator(".game-score").boundingBox())!;
    const actions = (await header.locator(".game-header-actions").boundingBox())!;
    expect(Math.abs(score.x + score.width / 2 - (bounds.x + bounds.width / 2))).toBeLessThan(bounds.width * 0.05);
    expect(score.x - title.x - title.width).toBeGreaterThanOrEqual(8);
    expect(actions.x - score.x - score.width).toBeGreaterThanOrEqual(8);
    for (const name of ["Pause", "Settings"]) {
      const target = (await header.getByRole("button", { name }).boundingBox())!;
      expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(43.99);
    }
    const canvas = (await page.locator(".playfield canvas").boundingBox())!;
    const hud = (await page.locator(".active-hud").boundingBox())!;
    expect(canvas.y).toBeGreaterThanOrEqual(bounds.y + bounds.height);
    expect(canvas.y + canvas.height).toBeLessThanOrEqual(hud.y);
    for (const patternId of ["low-barrier", "tall-barrier"] as const) {
      const field = createPlayfieldGeometry({
        ...canvas, view: "active", playerAngle: 0, radialOffset: 0, barrier: { patternId, trackAngle: 0 },
      });
      if (viewport.width < 1000) {
        const [a, b] = field.barrierFootprint!.points;
        const relative = field.trackRadius / Math.min(viewport.width, viewport.height);
        const desktop = createPlayfieldGeometry({
          width: 1416, height: 776, view: "active", playerAngle: 0, radialOffset: 0,
        });
        expect(relative).toBeGreaterThan(desktop.trackRadius / 900 * 0.99);
        expect(field.ballRadius * 2).toBeGreaterThanOrEqual(13.5);
        expect(field.trackRadius * TRACK_WIDTH).toBeGreaterThanOrEqual(11.5);
        expect(b.y - a.y).toBeGreaterThanOrEqual(11.5);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(viewport.height);
  });
}
