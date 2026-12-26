import { test, expect } from "@playwright/test";

// Chrome plays a test tone instead of a real microphone. The AI stand-in turns any sound into the same words.
test.use({ permissions: ["microphone"], launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } });

test("own case: a spoken story comes back as text to check", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("ainpath.lang", "en"));
  await page.goto("/demo?own=1");
  await page.getByRole("button", { name: "Say it" }).click();
  await page.getByRole("button", { name: /^Yes, read it with AI/ }).click();
  const stop = page.getByRole("button", { name: /^Stop/ });
  // Waking up the sound device takes seconds when several browsers start at once.
  await expect(stop).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(700);
  await stop.click();
  await expect(page.getByLabel("Or tell it in your own words")).toHaveValue("I ordered a black headphone. A blue one came.");
});
