import { expect, test } from "@playwright/test";
import { Page } from "@playwright/test";

async function contrastRatios(page: Page) {
  return page.locator(".run-panel").evaluate((panel) => {
    const style = getComputedStyle(panel);
    const parse = (value: string) => {
      const hex = value.trim().replace("#", "");
      const normalized = hex.length === 3 ? [...hex].map((part) => part + part).join("") : hex;
      return [0, 2, 4].map((index) => parseInt(normalized.slice(index, index + 2), 16));
    };
    const luminance = (color: number[]) => {
      const linear = color.map((component) => {
        const value = component / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    };
    const ratio = (foreground: string, background: string) => {
      const values = [luminance(parse(foreground)), luminance(parse(background))].sort((a, b) => b - a);
      return (values[0] + 0.05) / (values[1] + 0.05);
    };
    const background = style.getPropertyValue("--surface");
    return {
      text: ratio(style.getPropertyValue("--ink"), background),
      accent: ratio(style.getPropertyValue("--accent"), background),
      track: ratio(style.getPropertyValue("--track"), background),
      focus: ratio(style.getPropertyValue("--focus"), background),
    };
  });
}

test("persists high contrast and reduced motion preferences", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByLabel("Resume Assistance")).not.toBeChecked();
  await expect(page.getByLabel("On-screen obstacle notices")).toBeChecked();
  await page.getByLabel("High contrast").check();
  await expect(page.locator(".run-panel")).toHaveAttribute("data-high-contrast", "true");
  await page.getByLabel("Reduced motion").selectOption("on");
  await expect(page.locator(".run-panel")).toHaveAttribute("data-reduced-motion", "true");
  await page.getByLabel("Resume Assistance").check();
  await page.getByLabel("Difficulty").selectOption("simplified");
  await page.getByLabel("On-screen obstacle notices").uncheck();
  await page.reload();
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByLabel("High contrast")).toBeChecked();
  await expect(page.getByLabel("Reduced motion")).toHaveValue("on");
  await expect(page.getByLabel("Resume Assistance")).toBeChecked();
  await expect(page.getByLabel("Difficulty")).toHaveValue("simplified");
  await expect(page.getByLabel("On-screen obstacle notices")).not.toBeChecked();
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.waitForTimeout(300);
  await expect(page.locator(".current-score")).not.toHaveText("0");
});

test("keeps Light text, control, focus contrast and persisted appearance selections", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await page.getByLabel("Theme").selectOption("light");
  for (const [name, highContrast, textMinimum] of [
    ["Light", false, 4.5],
    ["Light High Contrast", true, 7],
  ] as const) {
    if (highContrast) await page.getByLabel("High contrast").check();
    else await page.getByLabel("High contrast").uncheck();
    const ratios = await page.locator(".run-panel").evaluate((panel) => {
      const style = getComputedStyle(panel);
      const context = document.createElement("canvas").getContext("2d");
      if (!context) throw new Error("Unable to create a color measurement context.");
      const parse = (value: string) => {
        if (!value.trim()) throw new Error("A required contrast color is missing.");
        context.fillStyle = value;
        context.fillRect(0, 0, 1, 1);
        return Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3);
      };
      const luminance = (color: number[]) => {
        const linear = color.map((component) => {
          const value = component / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
      };
      const ratio = (foreground: string, background: string) => {
        const values = [luminance(parse(foreground)), luminance(parse(background))].sort((a, b) => b - a);
        return (values[0]! + 0.05) / (values[1]! + 0.05);
      };
      return {
        text: ratio(style.getPropertyValue("--ink"), style.getPropertyValue("--surface")),
        muted: ratio(style.getPropertyValue("--muted"), style.getPropertyValue("--surface")),
        border: ratio(style.getPropertyValue("--border"), style.getPropertyValue("--surface")),
        focus: ratio(style.getPropertyValue("--focus"), style.getPropertyValue("--surface")),
      };
    });
    expect(ratios.text, `${name} primary text`).toBeGreaterThanOrEqual(textMinimum);
    expect(ratios.muted, `${name} secondary text`).toBeGreaterThanOrEqual(4.5);
    expect(ratios.border, `${name} control boundaries`).toBeGreaterThanOrEqual(3);
    expect(ratios.focus, `${name} focus indicator`).toBeGreaterThanOrEqual(3);
  }

  await page.getByLabel("High contrast").check();
  await page.reload();
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByLabel("Theme")).toHaveValue("light");
  await expect(page.getByLabel("High contrast")).toBeChecked();
});

test("follows the system reduced-motion preference until the player overrides it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByLabel("Reduced motion")).toHaveValue("system");
  await expect(page.locator(".run-panel")).toHaveAttribute("data-reduced-motion", "true");
  await page.getByLabel("Reduced motion").selectOption("off");
  await expect(page.locator(".run-panel")).toHaveAttribute("data-reduced-motion", "false");
});

test("keeps normal text and essential graphics above WCAG contrast minimums", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).click();
  for (const [mode, enabled] of [["default", false], ["high contrast", true]] as const) {
    if (enabled) await page.getByLabel("High contrast").check();
    const ratios = await contrastRatios(page);
    expect(ratios.text, `${mode} text`).toBeGreaterThanOrEqual(4.5);
    expect(ratios.accent, `${mode} accent`).toBeGreaterThanOrEqual(4.5);
    expect(ratios.track, `${mode} track`).toBeGreaterThanOrEqual(3);
    expect(ratios.focus, `${mode} focus`).toBeGreaterThanOrEqual(3);
  }
});

test("updates the Phaser scene palette when high contrast is toggled", async ({ page }) => {
  await page.goto("/");
  await page.locator(".playfield canvas").waitFor();
  const hasAccentPixel = (accent: [number, number, number]) => page.locator(".playfield canvas").evaluate((canvas, expected) => {
    const element = canvas as HTMLCanvasElement;
    const context = element.getContext("2d");
    if (!context) throw new Error("The playfield canvas has no 2D context.");
    const { data } = context.getImageData(0, 0, element.width, element.height);
    for (let y = 0; y < element.height; y += 4) {
      for (let x = 0; x < element.width; x += 4) {
        const index = (y * element.width + x) * 4;
        if (data[index] === expected[0] && data[index + 1] === expected[1] && data[index + 2] === expected[2]) return true;
      }
    }
    return false;
  }, accent);
  await expect.poll(() => hasAccentPixel([255, 118, 94])).toBe(true);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("High contrast").check();
  await expect.poll(() => hasAccentPixel([255, 230, 0])).toBe(true);
});
