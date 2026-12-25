import { test, expect, type Page } from "@playwright/test";

// New visitors see Bangla. Most tests read the English text, so they choose it first.
test.beforeEach(async ({ page }, info) => {
  if (!info.title.startsWith("bangla")) await page.addInitScript(() => localStorage.setItem("ainpath.lang", "en"));
});

const sample = async (page: Page, body: object = { fixture: "daraz", lang: "en" }) =>
  (await page.request.post("/api/cases", { data: body })).json();
const showResult = async (page: Page) => {
  await page.getByRole("button", { name: "Yes, show me what to do" }).click();
  await page.waitForURL(/\/roadmap/, { timeout: 90_000 });
};

test("bangla: a new visitor sees what it solves, and the example reaches one clear action", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "bn");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("ভুল পণ্য পেয়েছেন?");
  await expect(page.getByRole("button", { name: "আমার সমস্যা বলুন" }).first()).toBeInViewport();
  await expect(page.getByText("আগের কাজ চালিয়ে যান")).toHaveCount(0);
  await page.getByRole("link", { name: "একটি উদাহরণ দেখুন" }).click();
  await page.getByRole("button", { name: /দারাজ: রিটার্ন বাতিল/ }).click();
  await page.getByRole("button", { name: "ঠিক আছে, কী করব দেখান" }).click();
  await page.waitForURL(/\/roadmap/, { timeout: 90_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  await expect(page.getByText("উদাহরণ", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test("daraz example: confirms what we understood and shows the last dates", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: /Daraz: return rejected/ }).click();
  await page.waitForURL(/\/confirm/);
  await showResult(page);
  const id = page.url().match(/case\/([^/]+)/)![1];
  const saved = await (await page.request.get(`/api/cases/${id}`)).json();
  expect(saved.facts.filter((f: { value: string; status: string; key: string }) => f.value && f.status === "candidate" && !f.key.startsWith("delivery_date"))).toEqual([]);
  await page.getByText("See the details").click();
  await expect(page.getByText(/days? (left|ago)/).first()).toBeVisible();
});

test("facebook example: asks for the missing payment proof first", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: /Facebook page: no receipt/ }).click();
  await page.waitForURL(/\/confirm/);
  await showResult(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("First, find proof that you paid");
  await page.getByRole("button", { name: "Add the payment proof" }).click();
  await page.waitForURL(/\/documents/);
});

test("result: the verdict and the action follow the seller's question", async ({ page }) => {
  const c = await sample(page);
  await page.request.post(`/api/cases/${c.id}/analyze`);
  await page.goto(`/case/${c.id}/roadmap`);
  const swap = page.getByRole("button", { name: "Change the question" });
  await expect(page.getByText("Does not match", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ask Daraz to look at the rejection again");
  await swap.click();
  await expect(page.getByText("Matches", { exact: true })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ask the seller what exactly was offered");
  await expect(page.locator("p.line-through").first()).toBeVisible();
  await swap.click();
  await expect(page.getByText("Does not match", { exact: true })).toBeVisible({ timeout: 60_000 });
});

test("own case without a chat asks for one and offers no sample swap", async ({ page }) => {
  const c = await sample(page, { channel: "facebook", lang: "en" });
  await page.request.patch(`/api/cases/${c.id}`, { data: { facts: [{ key: "rejection_reason", value: "substitute_approved" }] } });
  const consent = await page.request.post(`/api/cases/${c.id}/consent`, { data: { processingMode: "LOCAL_OFFLINE", retentionDays: 1, sensitiveDataAck: true } });
  expect(consent.ok()).toBe(true);
  await page.request.post(`/api/cases/${c.id}/analyze`);
  await page.goto(`/case/${c.id}/roadmap`);
  await expect(page.getByText("Not clear", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Add the chat" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Change the question" })).toHaveCount(0);
});

test("own case: one question at a time, nothing typed is lost, and it ends in a result", async ({ page }) => {
  await page.goto("/demo?own=1");
  await expect(page.getByText("Step 1 of 8")).toBeVisible();
  await page.getByRole("button", { name: "A Facebook page" }).click();
  await page.getByRole("button", { name: "bKash" }).click();
  await page.waitForURL(/\/story/);
  const id = page.url().match(/case\/([^/]+)/)![1];
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await expect(next).toBeDisabled();
  await page.getByLabel("I ordered").fill("Black phone");
  await page.reload();
  await expect(page.getByLabel("I ordered")).toHaveValue("Black phone");
  await page.getByLabel("I received").fill("Blue phone");
  await next.click();
  const date = page.getByLabel("Or pick the date");
  await date.fill("2099-01-01");
  await expect(page.getByText("Enter a full date that is not in the future.")).toBeVisible();
  await expect(next).toBeDisabled();
  await page.getByRole("button", { name: "Yesterday" }).click();
  await next.click();
  await page.getByRole("button", { name: /You agreed to it/ }).click();
  await expect(page.getByText("Step 6 of 8")).toBeVisible();
  const story = "The page asked only for my address and I said yes.";
  await page.getByLabel("Your story").fill("Half a sentence");
  await page.reload();
  await expect(page.getByLabel("Your story")).toHaveValue("Half a sentence");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: /You agreed to it/ })).toHaveAttribute("aria-pressed", "true");
  await page.goForward().catch(() => {});
  await page.goto(`/case/${id}/story?q=6`);
  await page.getByLabel("Your story").fill(story);
  await next.click();
  await page.waitForURL(/\/documents/);
  const saved = await (await page.request.get(`/api/cases/${id}`)).json();
  expect(saved).toMatchObject({ story, channel: "facebook", paymentChannel: "MFS_BKASH" });
  const value = (k: string) => saved.facts.find((f: { key: string }) => f.key === k)?.value;
  expect([value("item_ordered"), value("item_received"), value("prior_action"), value("rejection_reason")]).toEqual(["Black phone", "Blue phone", "seller_contacted", "substitute_approved"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Continue my earlier work" }).click();
  await page.waitForURL(/\/(story|documents)/);
  await page.goto(`/case/${id}/documents`);
  for (const box of await page.getByRole("checkbox").all()) await box.click();
  await page.getByRole("button", { name: "I agree, continue" }).click();
  await page.getByRole("button", { name: "I have none now, continue" }).click();
  await page.waitForURL(/\/confirm/);
  await showResult(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("First, find proof that you paid");
  await expect(page.getByText("Your proof is still weak.")).toBeVisible();
});

test("documents: the PDF preview needs nothing from the internet", async ({ page, baseURL }) => {
  const outside: string[] = [];
  page.on("request", (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(baseURL!)) outside.push(r.url()); });
  const c = await sample(page);
  await page.goto(`/case/${c.id}/documents`);
  await page.locator("li").filter({ hasText: "terms_of_sale.pdf" }).getByRole("button", { name: "See the file and the text we read" }).click();
  await expect.poll(() => page.locator("canvas").first().evaluate((el: HTMLCanvasElement) => el.width)).toBeGreaterThan(400);
  expect(outside).toEqual([]);
});

test("recap: answers are plain words, a future date is refused, and an answer can be changed", async ({ page }) => {
  const c = await sample(page);
  await page.goto(`/case/${c.id}/confirm`);
  await expect(page.locator("main")).not.toContainText(/platform_return_rejected|substitute_approved|address_confirmation/);
  const change = page.getByRole("button", { name: "Change: You got it on" });
  if (await page.getByText("We found two dates.").isVisible()) await page.getByRole("group").getByRole("button").first().click();
  await change.click();
  const date = page.getByLabel("You got it on");
  const good = await date.inputValue();
  await date.fill("2099-01-01");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Enter a full date that is not in the future.")).toBeVisible();
  await date.fill(good);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(change).toBeVisible();
});

test("letter: it can be read, changed and copied, but files wait for approval", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const c = await sample(page);
  await page.request.post(`/api/cases/${c.id}/analyze`);
  await page.goto(`/case/${c.id}/roadmap`);
  const letter = page.getByRole("article", { name: "Letter" });
  await expect(letter).toContainText("Model B");
  await page.getByRole("button", { name: "Change the text" }).click();
  await page.getByRole("textbox", { name: "Change the letter" }).fill("My own words.");
  await page.getByRole("button", { name: "Save the letter" }).click();
  await expect(letter).toHaveText("My own words.");
  await expect(page.getByText("Changed by you")).toBeVisible();
  await page.getByRole("button", { name: "Copy", exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("My own words.");
  await page.getByRole("button", { name: "Message to the seller" }).click();
  await expect(letter).toContainText("only to confirm my delivery address");
  expect((await page.request.get(`/api/cases/${c.id}/export?type=report&format=pdf`)).status()).toBe(403);
  await page.goto(`/case/${c.id}/export`);
  await page.getByRole("button", { name: /I have read this/ }).click();
  await expect(page.getByRole("button", { name: "Download case report (PDF)" })).toBeEnabled();
});

test("the seller's reply is explained, and the buyer can correct us", async ({ page }) => {
  const c = await sample(page);
  await page.request.post(`/api/cases/${c.id}/analyze`);
  await page.goto(`/case/${c.id}/roadmap`);
  const box = page.getByLabel(/Paste their message/);
  await box.fill("দুঃখিত, পণ্য ফেরত নেওয়া হয় না");
  await page.getByRole("button", { name: "What does it mean?" }).click();
  await expect(page.getByText("They will not take it back.")).toBeVisible();
  await page.getByRole("button", { name: "Says I agreed" }).click();
  await expect(page.getByText("Your chat does not show that.")).toBeVisible();
  await box.fill("Good morning");
  await page.getByRole("button", { name: "What does it mean?" }).click();
  await expect(page.getByText("We are not sure what they mean.")).toBeVisible();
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
