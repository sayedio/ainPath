import { test, expect, type Page } from "@playwright/test";

/** Confirms each fact as a buyer would, and checks that it was saved before the next one. */
async function confirmFacts(page: Page) {
  const rows = page.locator("main li").filter({ has: page.getByRole("button", { name: "Confirm", exact: true }) });
  await expect(rows.first()).toBeVisible();
  for (let i = 0; i < (await rows.count()); i++) {
    if (!(await rows.nth(i).getByRole("textbox").inputValue())) continue;
    await rows.nth(i).getByRole("button", { name: "Confirm", exact: true }).click();
    await expect(rows.nth(i).getByText("Confirmed", { exact: true })).toBeVisible();
  }
}

test("demo fixture reaches roadmap with dual clocks", async ({ page }) => {
  test.setTimeout(180_000);

  await page.goto("/demo");
  await expect(page.getByRole("heading")).toBeVisible();

  await page.getByRole("button", { name: /Open this case|কেস খুলুন/i }).click();
  await page.waitForURL(/\/case\/[^/]+\/story/);

  await page.getByRole("link", { name: /Documents|ডকুমেন্ট/i }).first().click();
  await page.waitForURL(/\/documents/);

  await page.getByRole("link", { name: /Confirm|নিশ্চিত/i }).first().click();
  await page.waitForURL(/\/confirm/);

  await confirmFacts(page);

  await page.getByRole("button", { name: /Run the analysis|বিশ্লেষণ/i }).click();
  await page.waitForURL(/\/compare/, { timeout: 90_000 });

  await page.getByRole("link", { name: /Next steps|পরের ধাপ|Roadmap/i }).first().click();
  await page.waitForURL(/\/roadmap/);
  await expect(page.locator("ol li").first()).toBeVisible({ timeout: 15_000 });
  // Dual-clock strip (plan differentiator)
  await expect(page.getByText(/days? left|দিন বাকি/i).first()).toBeVisible({
    timeout: 10_000,
  });
});

test("facebook sample shows missing-proof attention", async ({ page }) => {
  test.setTimeout(180_000);

  await page.goto("/demo");
  await page.getByRole("button", { name: /Facebook|ফেসবুক/i }).first().click();
  await page.getByRole("button", { name: /Open this case|কেস খুলুন/i }).click();
  await page.waitForURL(/\/case\/[^/]+\/story/);

  await page.getByRole("link", { name: /Documents|ডকুমেন্ট/i }).first().click();
  await page.getByRole("link", { name: /Confirm|নিশ্চিত/i }).first().click();
  await page.waitForURL(/\/confirm/);

  await confirmFacts(page);

  await page.getByRole("button", { name: /Run the analysis|বিশ্লেষণ/i }).click();
  await page.waitForURL(/\/compare/, { timeout: 90_000 });
  await page.getByRole("link", { name: /Next steps|পরের ধাপ|Roadmap/i }).first().click();
  await page.waitForURL(/\/roadmap/);

  await expect(page.getByText(/Attention|সতর্কতা/i).first()).toBeVisible({ timeout: 15_000 });
});

test("mobile viewport loads demo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo");
  await expect(page.getByRole("heading")).toBeVisible();
});

test("both sides: the verdict and next step follow the seller's question", async ({ page }) => {
  const c = await (await page.request.post("/api/cases", { data: { fixture: "daraz", lang: "en" } })).json();
  await page.request.post(`/api/cases/${c.id}/analyze`);
  await page.goto(`/case/${c.id}/compare`);
  await expect(page.getByText("Does not match", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Try the other chat" }).click();
  await expect(page.getByText("Matches", { exact: true })).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("p.line-through")).toBeVisible();
  await page.getByRole("button", { name: "Try the other chat" }).click();
  await expect(page.getByText("Does not match", { exact: true })).toBeVisible({ timeout: 60_000 });
});

test("both sides: an own case without a chat asks for one and offers no sample swap", async ({ page }) => {
  const c = await (await page.request.post("/api/cases", { data: { channel: "facebook", lang: "en" } })).json();
  const consent = await page.request.post(`/api/cases/${c.id}/consent`, { data: { processingMode: "LOCAL_OFFLINE", retentionDays: 1, sensitiveDataAck: true } });
  expect(consent.ok()).toBe(true);
  await page.request.post(`/api/cases/${c.id}/analyze`);
  await page.goto(`/case/${c.id}/compare`);
  await expect(page.getByText("Not clear", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Add the chat" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try the other chat" })).toHaveCount(0);
});
