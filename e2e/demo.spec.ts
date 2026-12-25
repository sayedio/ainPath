import { test, expect, type Page } from "@playwright/test";

// New visitors see Bangla. Most tests read the English text, so they choose it first.
test.beforeEach(async ({ page }, info) => {
  if (!info.title.startsWith("bangla")) await page.addInitScript(() => localStorage.setItem("ainpath.lang", "en"));
});

/** Confirms each fact as a buyer would, and checks that it was saved before the next one. */
async function confirmFacts(page: Page) {
  const open = page.locator("main li button:enabled").filter({ hasText: /^Confirm$/ });
  const change = page.getByRole("button", { name: /^Change: / });
  await expect(open.first()).toBeVisible();
  while (await open.count()) {
    const before = await change.count();
    await open.first().click();
    await expect(change).toHaveCount(before + 1);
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

test("own case: shop and payment are asked, and a typed story is never lost", async ({ page }) => {
  await page.goto("/demo?own=1");
  const start = page.getByRole("main").getByRole("button", { name: "Start a case" });
  await expect(start).toBeDisabled();
  await page.getByRole("button", { name: "Facebook shop" }).click();
  await page.getByRole("button", { name: "bKash" }).click();
  await start.click();
  await page.waitForURL(/\/story/);
  const id = page.url().match(/case\/([^/]+)/)![1];
  const story = "I ordered Model A from a page but Model B arrived.";
  await page.getByRole("textbox").fill("Half a sentence");
  await page.reload();
  await expect(page.getByRole("textbox")).toHaveValue("Half a sentence");
  await page.getByRole("textbox").fill(story);
  // Continue without tapping "Read my story"
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.waitForURL(/\/documents/);
  const saved = await (await page.request.get(`/api/cases/${id}`)).json();
  expect(saved).toMatchObject({ story, channel: "facebook", paymentChannel: "MFS_BKASH" });
  expect(saved.facts.find((f: { key: string }) => f.key === "item_received").value).toBe("Model B");
  await page.goto("/");
  await page.getByRole("button", { name: "Continue my case" }).click();
  await expect(page.getByRole("textbox")).toHaveValue(story);
});

test("documents: the PDF preview needs nothing from the internet", async ({ page, baseURL }) => {
  const outside: string[] = [];
  page.on("request", (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(baseURL!)) outside.push(r.url()); });
  const c = await (await page.request.post("/api/cases", { data: { fixture: "daraz", lang: "en" } })).json();
  await page.goto(`/case/${c.id}/documents`);
  await page.locator("li").filter({ hasText: "terms_of_sale.pdf" }).getByRole("button", { name: "See the file and the text we read" }).click();
  await expect.poll(() => page.locator("canvas").first().evaluate((el: HTMLCanvasElement) => el.width)).toBeGreaterThan(400);
  expect(outside).toEqual([]);
});

test("confirm: answers are plain words, a future date is refused, and an answer can be changed", async ({ page }) => {
  const c = await (await page.request.post("/api/cases", { data: { fixture: "daraz", lang: "en" } })).json();
  await page.goto(`/case/${c.id}/confirm`);
  await expect(page.getByLabel("Why was the return rejected?")).toHaveValue("substitute_approved");
  await expect(page.locator("main")).not.toContainText("platform_return_rejected");
  const date = page.getByLabel("When was it delivered?");
  const row = page.locator("li").filter({ has: date });
  const good = await date.inputValue();
  await date.fill("2099-01-01");
  await row.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByText("Enter a full date that is not in the future.")).toBeVisible();
  await date.fill(good);
  await row.getByRole("button", { name: "Confirm", exact: true }).click();
  await page.getByRole("button", { name: "Change: When was it delivered?" }).click();
  await expect(date).toHaveValue(good);
});

test("export: the letter can be read and changed first, and copying waits for approval", async ({ page }) => {
  const c = await (await page.request.post("/api/cases", { data: { fixture: "daraz", lang: "en" } })).json();
  await page.goto(`/case/${c.id}/confirm`);
  await confirmFacts(page);
  await page.getByRole("button", { name: /Run the analysis/ }).click();
  await page.waitForURL(/\/compare/);
  await page.goto(`/case/${c.id}/export`);
  const letter = page.getByRole("article", { name: "Letter" });
  await expect(letter).toContainText("Model B");
  await expect(page.getByRole("button", { name: "Copy the letter" })).toBeDisabled();
  await page.getByRole("button", { name: "Change the text" }).click();
  await page.getByRole("textbox", { name: "Change the letter" }).fill("My own words.");
  await page.getByRole("button", { name: "Save the letter" }).click();
  await expect(letter).toHaveText("My own words.");
  await expect(page.getByText("Changed by you")).toBeVisible();
  await page.getByRole("button", { name: /I have read this/ }).click();
  await expect(page.getByRole("button", { name: "Copy the letter" })).toBeEnabled();
});

test("a lost connection and a missing case say different things", async ({ page }) => {
  await page.goto("/case/00000000000000000000000000000000/story");
  await expect(page.getByRole("heading", { name: "Case not found" })).toBeVisible();
  await page.route("**/api/cases/*", (r) => r.abort());
  await page.goto("/case/00000000000000000000000000000001/story");
  await expect(page.getByRole("heading", { name: "Could not open the case" })).toBeVisible();
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
});

test("bangla: a new visitor reads what it solves and where to tap", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "bn");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("এখন কী করবেন, আমরা দেখাবো।");
  await expect(page.getByRole("main").getByRole("button", { name: "আমার সমস্যা বলুন" }).first()).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test("confirm: everything that is right can be confirmed with one tap", async ({ page }) => {
  const c = await (await page.request.post("/api/cases", { data: { fixture: "daraz", lang: "en" } })).json();
  await page.goto(`/case/${c.id}/confirm`);
  await page.getByRole("button", { name: "I read them, all are right" }).click();
  await expect(page.getByRole("button", { name: /^Change: / })).toHaveCount(await page.locator("main ul > li").count());
});

test("next steps: one action comes first, and it follows the chat", async ({ page }) => {
  const c = await (await page.request.post("/api/cases", { data: { fixture: "daraz", lang: "en" } })).json();
  await page.request.post(`/api/cases/${c.id}/analyze`);
  await page.goto(`/case/${c.id}/roadmap`);
  await expect(page.getByRole("heading", { name: "Ask Daraz to look at the rejection again" })).toBeVisible();
  await page.getByRole("button", { name: "Try the other chat" }).click();
  await expect(page.getByRole("heading", { name: "Ask the seller what exactly was offered" })).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "See the message" }).click();
  await expect(page.getByRole("article", { name: "Letter" })).toContainText("In the chat you offered me a different item");
});

test("next steps: the seller's reply is explained, and the buyer can correct us", async ({ page }) => {
  const c = await (await page.request.post("/api/cases", { data: { fixture: "daraz", lang: "en" } })).json();
  await page.request.post(`/api/cases/${c.id}/analyze`);
  await page.goto(`/case/${c.id}/roadmap`);
  await page.getByLabel(/Paste their message/).fill("ferot nibo na vai");
  await page.getByRole("button", { name: "What does it mean?" }).click();
  await expect(page.getByText("They will not take it back.")).toBeVisible();
  await page.getByRole("button", { name: "Says I agreed" }).click();
  await expect(page.getByText("Your chat does not show that.")).toBeVisible();
});
