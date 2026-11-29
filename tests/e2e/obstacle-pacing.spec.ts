import { expect, test } from "@playwright/test";

test("reports exhaustion of overlapping opening proposals without suggesting a successful run", async ({ page }) => {
  await page.goto("/?fixture=cadence-failure&pattern=overlap");
  await expect(page.locator("[data-certified-fixture-ready]")).toBeAttached();
  await page.getByRole("button", { name: "Start run" }).click();
  const results = page.getByRole("region", { name: "Run ended" });
  await expect(results.getByRole("alert")).toHaveText("Cadence failure: unable to schedule a safe encounter.");
  await expect(results.getByText("Run failed; cadence requirements were not met.", { exact: true })).toBeVisible();
});
