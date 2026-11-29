import { expect, test, type Locator, type Page } from "@playwright/test";

async function primaryActionPixels(page: Page, action: Locator, focused: boolean, highContrast: boolean) {
  await action.scrollIntoViewIfNeeded();
  const bounds = (await action.boundingBox())!;
  expect(Math.min(bounds.width, bounds.height)).toBeGreaterThanOrEqual(44);
  const pixels = await action.evaluate(async (button, { png, bounds }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    const style = getComputedStyle(button);
    const { x, y, width, height } = bounds;
    const px = (x: number, y: number) => Array.from(ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data).slice(0, 3);
    const fill = px(x + 14, y + height / 2);
    const surface = px(x - 9, y + height / 2);
    const focus = px(x - 4, y + height / 2);
    const label = style.color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const glyphs = ctx.getImageData(Math.floor(x + width / 4), Math.floor(y + height / 4),
      Math.floor(width / 2), Math.floor(height / 2)).data;
    const hasLabel = glyphs.some((_, i) => i % 4 === 0 &&
      label.every((channel, index) => Math.abs(glyphs[i + index] - channel) <= 8));
    const luminance = (rgb: number[]) => rgb.reduce((sum, channel, i) => {
      const s = channel / 255;
      return sum + [0.2126, 0.7152, 0.0722][i] * (s < 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
    }, 0);
    const ratio = (a: number[], b: number[]) => {
      const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
      return (hi + 0.05) / (lo + 0.05);
    };
    return { hasLabel, label: ratio(label, fill), boundary: ratio(fill, surface), focus: ratio(focus, surface) };
  }, { png: (await page.screenshot({ scale: "css" })).toString("base64"), bounds });
  expect(pixels.hasLabel).toBe(true);
  expect(pixels.label).toBeGreaterThanOrEqual(highContrast ? 7 : 4.5);
  expect(pixels.boundary).toBeGreaterThanOrEqual(3);
  if (focused) expect(pixels.focus).toBeGreaterThanOrEqual(3);
}

for (const [width, height] of [[390, 844], [844, 390], [1440, 900]]) {
  test(`renders readable primary actions and keyboard focus at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    for (const theme of ["dark", "light"]) for (const highContrast of [false, true]) {
      await page.getByRole("button", { name: "Settings" }).click();
      await page.getByLabel("Theme", { exact: true }).selectOption(theme);
      await page.getByLabel("High contrast").setChecked(highContrast);
      const rules = page.getByRole("button", { name: "Rules" });
      await primaryActionPixels(page, rules, false, highContrast);
      await page.keyboard.press("Tab");
      await rules.focus();
      await expect(rules).toBeFocused();
      await primaryActionPixels(page, rules, true, highContrast);
      await page.getByRole("button", { name: "Back", exact: true }).click();
      const start = page.getByRole("button", { name: "Start run" });
      await primaryActionPixels(page, start, false, highContrast);
      await page.keyboard.press("Shift+Tab");
      await expect(start).toBeFocused();
      await primaryActionPixels(page, start, true, highContrast);
    }
  });

  test(`retains solid contrasting surfaces at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const gear = page.getByRole("button", { name: "Settings" });
    await gear.click();
    const panel = page.getByRole("region", { name: "Settings" });
    await page.addStyleTag({ content: "* { box-shadow: none !important }" });
    for (const theme of ["dark", "light"]) {
      let standardPrimary = 0;
      await page.getByLabel("Theme", { exact: true }).selectOption(theme);
      for (const contrast of [false, true]) {
        await page.getByLabel("High contrast").setChecked(contrast);
        const ratios = await panel.evaluate((element) => {
          const panelStyle = getComputedStyle(element);
          let outside = "rgba(0, 0, 0, 0)";
          for (let ancestor = element.parentElement; ancestor && outside === "rgba(0, 0, 0, 0)"; ancestor = ancestor.parentElement) {
            outside = getComputedStyle(ancestor).backgroundColor;
          }
          const style = getComputedStyle(element.closest(".run-panel")!);
          const token = (name: string) => style.getPropertyValue(name).trim();
          function luminance(color: string) {
            const channels = color.startsWith("#")
              ? (color.length === 4 ? [...color.slice(1)].map((c) => c + c) : color.slice(1).match(/../g)!).map((channel) => parseInt(channel, 16))
              : color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
            return channels.reduce((sum, channel, i) => {
              const s = channel / 255;
              return sum + [0.2126, 0.7152, 0.0722][i] * (s < 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
            }, 0);
          }
          const ratio = (a: string, b: string) => {
            const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
            return (hi + 0.05) / (lo + 0.05);
          };
          return {
            primary: ratio(panelStyle.color, panelStyle.backgroundColor),
            boundary: Math.min(ratio(panelStyle.borderTopColor, outside), ratio(panelStyle.borderTopColor, panelStyle.backgroundColor)),
            borderStyle: panelStyle.borderTopStyle,
            focus: Math.min(ratio(token("--focus"), outside), ratio(token("--focus"), panelStyle.backgroundColor)),
            track: ratio(token("--track"), token("--surface")),
            ball: ratio(token("--ball"), token("--surface")),
            paint: Math.min(ratio(token("--paint"), token("--track")), ratio(token("--paint"), token("--surface"))),
            obstacle: Math.min(ratio(token("--obstacle"), token("--track")), ratio(token("--obstacle"), token("--surface"))),
            icon: ratio(token("--ink"), token("--surface")),
          };
        });
        expect(ratios.primary).toBeGreaterThanOrEqual(contrast ? 7 : 4.5);
        if (!contrast) standardPrimary = ratios.primary;
        if (contrast && theme === "light") expect(ratios.primary).toBeGreaterThan(standardPrimary);
        expect(ratios.borderStyle).toBe("solid");
        for (const role of ["boundary", "focus", "track", "ball", "paint", "obstacle", "icon"] as const) {
          expect(ratios[role], `${theme} ${contrast}: ${role}`).toBeGreaterThanOrEqual(3);
        }
          }
        }
        await page.getByLabel("Reduced motion", { exact: true }).selectOption("on");
    await page.getByRole("button", { name: "Back" }).click();
    await expect(gear).toBeFocused();
    await page.reload();
    await gear.click();
    await expect(page.getByLabel("Theme", { exact: true })).toHaveValue("light");
    await expect(page.getByLabel("High contrast")).toBeChecked();
    await expect(page.getByLabel("Reduced motion", { exact: true })).toHaveValue("on");
  });
}

test("changes theme without losing an active run or its paused focus", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start run" }).click();
  await expect(page.locator(".current-score")).not.toHaveText("0");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Theme", { exact: true }).selectOption("light");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("heading", { name: "Paused" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Settings" })).toBeFocused();
  const score = await page.locator(".pause-score strong").textContent();
  expect(Number(score)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByRole("button", { name: "Jump" })).toBeFocused();
});
