import { expect, test } from "@playwright/test";
import { OBSTACLE_KNOCKOUT_RADIUS, OBSTACLE_VISUAL_PADDING } from "../../src/game/geometry/obstacle-footprint";
import { createPlayfieldGeometry, TRACK_INNER_RADIUS } from "../../src/game/geometry/playfield-geometry";

test("draws separate aircraft silhouettes across the seam before and after a compact resize", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?fixture=certified-visual&pattern=aircraft-pair");
  const canvas = page.locator("canvas");
  const sample = () => canvas.evaluate((element: HTMLCanvasElement) => {
    const context = element.getContext("2d", { willReadFrequently: true })!;
    const radius = Math.min(275, Math.min(element.width, element.height) / (2 * 1.156));
    const style = getComputedStyle(element);
    const activeMs = Number(element.dataset.activeMs);
    const matches = (angle: number, variable: string) => {
      const radians = (angle - 0.016 * activeMs) * Math.PI / 180;
      const x = Math.floor(element.width / 2 + 0.657 * radius * Math.cos(radians));
      const y = Math.floor(element.height / 2 + 0.657 * radius * Math.sin(radians));
      const actual = context.getImageData(x, y, 1, 1).data;
      const hex = style.getPropertyValue(variable).trim().slice(1);
      return hex.length === 6 && [0, 2, 4].every((offset, index) =>
        Math.abs(actual[index] - parseInt(hex.slice(offset, offset + 2), 16)) <= 10);
    };
    return [matches(-9, "--obstacle"), matches(0, "--surface"), matches(9, "--obstacle")];
  });
  const sizes = [
    { width: 1440, height: 900 }, { width: 390, height: 844 },
    { width: 844, height: 390 }, { width: 568, height: 320 },
  ];
  for (const size of sizes) {
    await page.setViewportSize(size);
    await page.clock.runFor(128);
    await expect.poll(async () => {
      await page.clock.runFor(32);
      return sample();
    }, { timeout: 10_000, message: `separate aircraft canvas pixels at ${size.width}x${size.height}` })
      .toEqual([true, true, true]);
  }
  await expect.poll(async () => Number(await canvas.getAttribute("data-active-ms"))).toBeGreaterThan(300);
});

  test("keeps the ground obstacle knockout proportional to the backing canvas", async ({ page }) => {
    await page.goto("/?fixture=certified-visual&pattern=kiosk&pose=grounded");
    const canvas = page.locator("canvas");
    const measure = async () => {
      const dimensions = await canvas.evaluate((el: HTMLCanvasElement) => ({ width: el.width, height: el.height }));
      const { center, trackRadius } = createPlayfieldGeometry({
        ...dimensions, view: "active", playerAngle: 180, radialOffset: 0,
      });
      const edge = center.x + trackRadius * TRACK_INNER_RADIUS;
      const firstTrackPixel = await canvas.evaluate((el: HTMLCanvasElement, { dimensions, center, edge }) => {
        if (el.width !== dimensions.width || el.height !== dimensions.height) return null;
        const ctx = el.getContext("2d")!;
        const palette = getComputedStyle(el);
        const colors = ["--track", "--paint"].map((token) => {
          const hex = palette.getPropertyValue(token).trim().slice(1);
          return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
        });
        const start = Math.ceil(edge);
        const data = ctx.getImageData(start, Math.floor(center.y), el.width - start, 1).data;
        for (let i = 0; i < data.length; i += 4) {
          if (colors.some((color) => color.every((byte, channel) => data[i + channel] === byte))) {
            return start + i / 4 + 0.5;
          }
        }
        return null;
      }, { dimensions, center, edge });
      return firstTrackPixel === null ? null : { radius: trackRadius, extent: firstTrackPixel - edge };
    };
    let minimumReferenceRadius = Infinity;
    for (const [width, height] of [[1440, 900], [390, 844], [844, 390], [568, 320]]) {
      await page.setViewportSize({ width, height });
      let measured: Awaited<ReturnType<typeof measure>> = null;
      await expect.poll(async () => {
        measured = await measure();
        if (!measured) return false;
        const { radius, extent } = measured;
        return (width !== 568 || radius < minimumReferenceRadius) &&
          Math.abs(extent - radius * OBSTACLE_KNOCKOUT_RADIUS) <= 1.5 &&
          extent <= radius * OBSTACLE_VISUAL_PADDING + 0.5;
      }).toBe(true);
      const { radius } = measured!;
      if (width === 568) expect(radius).toBeLessThan(minimumReferenceRadius);
      else minimumReferenceRadius = Math.min(minimumReferenceRadius, radius);
    }
  });
