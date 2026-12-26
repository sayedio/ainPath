import { test, expect, type Page } from "@playwright/test";
import { picture, sample } from "./pictures";

// New visitors see Bangla. Most tests read the English text, so they choose it first.
test.beforeEach(async ({ page }, info) => {
  if (!info.title.startsWith("bangla")) await page.addInitScript(() => localStorage.setItem("ainpath.lang", "en"));
});

const heading = (page: Page, name: string | RegExp) => page.getByRole("heading", { name });
const choose = (page: Page, files: Parameters<ReturnType<Page["locator"]>["setInputFiles"]>[0]) => page.locator("input[type=file][multiple]").first().setInputFiles(files);
const post = async (page: Page, path: string, data?: unknown, method: "post" | "patch" = "post") => {
  const res = await page.request[method](path, { data });
  expect(res.ok(), `${method} ${path} ${res.status()}`).toBe(true);
  return res;
};

/** A sample that is already worked out, opened on the given screen. */
async function solved(page: Page, fixture: "daraz" | "facebook", screen: string) {
  const c = await (await post(page, "/api/cases", { fixture, lang: "en" })).json();
  await post(page, `/api/cases/${c.id}/analyze`);
  await page.goto(`/case/${c.id}/${screen}`);
  return c.id as string;
}

/** Taps through what the pictures did not answer, as somebody who is not sure of anything. */
async function skipQuestions(page: Page) {
  const card = page.getByRole("region", { name: "A question for you" });
  const asked: string[] = [];
  while (await card.count()) {
    const question = await card.getByRole("heading").last().innerText();
    asked.push(question);
    await card.getByRole("button", { name: /I don’t know|not sure/ }).last().click();
    await expect(card.getByRole("heading", { name: question })).toHaveCount(0);
  }
  return asked;
}

test("bangla: a new visitor reads what it solves and where to tap", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "bn");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("এখন কী করবেন, আমরা দেখাবো।");
  await expect(page.getByRole("main").getByRole("button", { name: "আমার সমস্যা বলুন" }).first()).toBeInViewport();
});

test("home: another question from the seller turns the verdict and the advice around", async ({ page }) => {
  await page.goto("/");
  const live = page.locator("#live");
  // The page starts in Bangla and changes once to the saved language. Wait for that before scrolling.
  await expect(live.getByRole("heading", { name: "They say you agreed. Did you?" })).toBeAttached();
  await live.scrollIntoViewIfNeeded();
  await expect(live.getByText("Does not match")).toBeVisible({ timeout: 20_000 });
  await expect(live.getByText("Ask Daraz to look at the rejection again")).toBeVisible();
  await live.getByRole("button", { name: /Can we send the blue X1 Lite/ }).click();
  await expect(live.getByText("Matches", { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(live.getByText("Ask the seller what exactly was offered")).toBeVisible();
  await expect(live.locator(".line-through")).toContainText("Ask Daraz to look at the rejection again");
});

test("sample: from pictures to one clear action, with nothing from the internet", async ({ page, baseURL }) => {
  const outside: string[] = [];
  page.on("request", (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(baseURL!)) outside.push(r.url()); });
  await page.goto("/demo");
  await page.getByRole("button", { name: /They rejected the return/ }).click();
  await page.waitForURL(/\/desk/);
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(heading(page, "What we understood")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Not the same item")).toBeVisible();
  await expect(page.getByText("Does not match")).toBeVisible();
  await page.getByRole("button", { name: "That’s right, show me what to do" }).click();
  await page.waitForURL(/\/roadmap/);
  await expect(heading(page, "Ask Daraz to look at the rejection again")).toBeVisible();
  await expect(page.getByText(/days? left|last day/i).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy the letter to Daraz" })).toBeEnabled();
  await page.getByRole("link", { name: "All letters and the PDF to print" }).click();
  await expect(page.getByRole("article", { name: "Letter" })).toContainText("Aster X1 Pro Headphone, Black");
  expect(outside).toEqual([]);
});

test("sample: a paid Facebook order needs the payment proof first", async ({ page }) => {
  await solved(page, "facebook", "roadmap");
  await expect(heading(page, "First, find proof that you paid")).toBeVisible();
  await page.getByRole("button", { name: "Add the payment proof" }).click();
  await page.waitForURL(/\/desk/);
});

test("result: another question from the seller brings other advice and another letter", async ({ page }) => {
  await solved(page, "daraz", "roadmap");
  await page.getByRole("button", { name: "Change the question" }).click();
  await expect(heading(page, "Ask the seller what exactly was offered")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("p.line-through")).toContainText("Ask Daraz to look at the rejection again");
  await expect(page.getByText("In the chat you offered me a different item").first()).toBeVisible();
  await expect(page.getByText("Matches", { exact: true })).toBeVisible();
});

test("result: the day a letter was sent is remembered", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await solved(page, "daraz", "roadmap");
  await expect(page.getByRole("button", { name: "Yes, I sent it" })).toHaveCount(0);
  await page.getByRole("button", { name: "Copy the letter to Daraz" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Customer Care, Daraz Bangladesh");
  await page.getByRole("button", { name: "Yes, I sent it" }).click();
  await expect(page.getByText("Sent", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Sent", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Sent", { exact: true })).toHaveCount(0);
});

test("result: a question that was skipped can still be answered from there", async ({ page }) => {
  const c = await (await post(page, "/api/cases", { channel: "other", lang: "en" })).json();
  await post(page, `/api/cases/${c.id}/consent`, { processingMode: "LOCAL_OFFLINE", retentionDays: 1, sensitiveDataAck: true });
  await post(page, `/api/cases/${c.id}`, { story: "The wrong item came.", facts: [["item_ordered", "Model A"], ["item_received", "Model B"], ["delivery_date", "2026-12-14"]].map(([key, value]) => ({ key, value, status: "confirmed" })), answered: ["payment"] }, "patch");
  await post(page, `/api/cases/${c.id}/analyze`);
  await page.goto(`/case/${c.id}/roadmap`);
  await expect(heading(page, "Call the consumer helpline: 16121")).toBeVisible();
  await expect(page.getByText("(you are here)")).toHaveCount(0);
  await expect(page.getByText("One short question is still open.")).toBeVisible();
  await page.getByRole("link", { name: "Answer now" }).click();
  await expect(heading(page, "Where did you buy it?")).toBeInViewport();
  await page.getByRole("button", { name: "Daraz", exact: true }).click();
  await expect(heading(page, "Where did you buy it?")).toHaveCount(0);
  await skipQuestions(page);
  await page.getByRole("button", { name: "That’s right, show me what to do" }).click();
  await page.waitForURL(/\/roadmap/);
  await expect(heading(page, "Ask for a return in the Daraz app")).toBeVisible();
  await expect(page.getByText(/still open/)).toHaveCount(0);
});

test("moving on always starts at the top of the next screen", async ({ page }) => {
  await solved(page, "daraz", "roadmap");
  await page.evaluate(() => window.scrollTo({ top: 99_999, behavior: "instant" }));
  await page.getByRole("link", { name: "All letters and the PDF to print" }).last().click();
  await page.waitForURL(/\/export/);
  await expect(page.getByRole("article", { name: "Letter" })).toBeVisible();
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("own case: AI reads four pictures and asks only what they do not show", async ({ page }) => {
  await page.goto("/demo?own=1");
  await choose(page, ["order", "parcel", "rejected", "chat-address-en"].map(sample));
  await expect(page.getByRole("dialog")).toContainText("May AI read this for you?");
  await page.getByRole("button", { name: /^Yes, read it with AI/ }).click();
  await page.waitForURL(/\/case\/[^/]+\/desk/);
  await expect(heading(page, "What we understood")).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText("Not the same item")).toBeVisible();
  await expect(page.getByText("Does not match")).toBeVisible();
  // None of the pictures names the shop, so that is asked. What they do show is not.
  await expect(heading(page, "Where did you buy it?")).toBeVisible();
  await page.getByRole("button", { name: "Daraz", exact: true }).click();
  await expect(heading(page, "Where did you buy it?")).toHaveCount(0);
  expect(await skipQuestions(page)).toEqual([]);
  const id = page.url().match(/case\/([^/]+)/)![1];
  const c = await (await page.request.get(`/api/cases/${id}`)).json();
  expect(c.evidence.map((e: { kind: string; extraction: string }) => `${e.kind} ${e.extraction}`).sort()).toEqual(["chat vision", "delivery vision", "order vision", "rejection vision"]);
  await page.getByRole("button", { name: "That’s right, show me what to do" }).click();
  await page.waitForURL(/\/roadmap/);
  await expect(heading(page, "Ask Daraz to look at the rejection again")).toBeVisible();
});

test("own case: words alone are enough, without AI", async ({ page }) => {
  const day = (ago: number) => new Date(Date.now() - ago * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
  await page.goto("/demo?own=1");
  await page.getByLabel("Or tell it in your own words").fill(`I ordered Model A from a Facebook page and paid by bKash. Model B arrived on ${day(4)}.`);
  await page.getByRole("button", { name: "Read my story" }).click();
  await page.getByRole("button", { name: /^No AI/ }).click();
  await page.waitForURL(/\/case\/[^/]+\/desk/);
  await expect(heading(page, "What we understood")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Model B", { exact: true })).toBeVisible();
  await expect(page.getByText("A Facebook page or group")).toBeVisible();
  const asked = await skipQuestions(page);
  expect(asked.join(" ")).not.toMatch(/Where did you buy|How did you pay|What did you order|When did it arrive/);
  await page.getByRole("button", { name: "That’s right, show me what to do" }).click();
  await page.waitForURL(/\/roadmap/);
  await expect(page.getByText("Do this now")).toBeVisible();
  // The way back from the home page
  await page.goto("/demo?own=1");
  await page.getByRole("button", { name: "Continue my case" }).click();
  await page.waitForURL(/\/case\/[^/]+\/desk/);
});

test("own case: a half-typed story survives a reload", async ({ page }) => {
  await page.goto("/demo?own=1");
  const story = page.getByLabel("Or tell it in your own words");
  await story.fill("Half a sentence about my par");
  await page.reload();
  await expect(story).toHaveValue("Half a sentence about my par");
});

test("own case: nothing is sent or read before the buyer says yes", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => { if (r.method() !== "GET" && r.url().includes("/api/")) sent.push(r.url()); });
  await page.goto("/demo?own=1");
  await choose(page, picture(300));
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(heading(page, "May we read these?")).toBeVisible();
  expect(sent).toEqual([]);
  await page.getByRole("button", { name: "Start reading" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("own case: when the AI is busy for a moment it goes on by itself", async ({ page }) => {
  await page.goto("/demo?own=1");
  await choose(page, picture(301));
  await page.getByRole("button", { name: /^Yes, read it with AI/ }).click();
  await expect(page.getByText(/The AI is busy\. It goes on by itself/)).toBeVisible();
  await expect(heading(page, "What we understood")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/2 lines read by AI/)).toBeVisible();
});

test("own case: with the AI limit used up, the buyer still gets to an answer", async ({ page }) => {
  await page.goto("/demo?own=1");
  await choose(page, picture(302));
  await page.getByRole("button", { name: /^Yes, read it with AI/ }).click();
  await expect(page.getByText(/The AI’s limit is used up for now/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Paste chat text" }).click();
  await page.getByLabel("Paste the chat here").fill("Shop: The black one is sold out. Can we send the blue one instead?\nMe: Yes, that is fine");
  await page.getByRole("button", { name: "Read this chat" }).click();
  await expect(page.getByText("Matches", { exact: true })).toBeVisible({ timeout: 20_000 });
  await skipQuestions(page);
  await page.getByRole("button", { name: "That’s right, show me what to do" }).click();
  await page.waitForURL(/\/roadmap/);
  await expect(page.getByText("Do this now")).toBeVisible();
});

test("desk: a chat read the wrong way round can be put right", async ({ page }) => {
  const c = await (await post(page, "/api/cases", { fixture: "daraz", lang: "en" })).json();
  await page.goto(`/case/${c.id}/desk`);
  await expect(page.getByText("Does not match")).toBeVisible();
  await page.getByRole("button", { name: "Correct", exact: true }).click();
  await page.getByRole("button", { name: "You and the seller are the wrong way round" }).click();
  await expect(page.getByText("Does not match")).toHaveCount(0);
  await expect(page.getByText("corrected by you")).toBeVisible();
  await page.getByRole("button", { name: "You and the seller are the wrong way round" }).click();
  await expect(page.getByText("Does not match")).toBeVisible();
});

test("desk: a day in the future is refused, and an answer can be corrected", async ({ page }) => {
  const c = await (await post(page, "/api/cases", { fixture: "daraz", lang: "en" })).json();
  await page.goto(`/case/${c.id}/desk`);
  await page.getByRole("button", { name: "Correct: Arrived on" }).click();
  const day = page.getByLabel("Arrived on");
  await expect(day).toHaveValue("2026-12-14");
  await day.fill("2099-01-01");
  await expect(page.getByText("That day has not come yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
  const refused = await page.request.patch(`/api/cases/${c.id}`, { data: { facts: [{ key: "delivery_date", value: "2099-01-01", status: "confirmed" }] } });
  expect(refused.status()).toBe(400);
  await day.fill("2026-12-13");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("you said")).toBeVisible();
});

test("letters: a letter can be read, changed, kept and put back", async ({ page }) => {
  await solved(page, "daraz", "export");
  const letter = page.getByRole("article", { name: "Letter" });
  await expect(letter).toContainText("Aster X1 Lite Headphone, Blue");
  await page.getByRole("button", { name: "Change it" }).click();
  await page.getByRole("textbox", { name: "Change the letter" }).fill("My own words.");
  await page.getByRole("button", { name: "Keep my changes" }).click();
  await expect(letter).toContainText("My own words.");
  await page.reload();
  await expect(letter).toContainText("Changed by you");
  await page.getByRole("button", { name: "Undo my changes" }).click();
  await expect(letter).toContainText("Aster X1 Lite Headphone, Blue");
  await page.getByRole("button", { name: "The seller" }).click();
  await expect(letter).toContainText("Hello,");
});

test("letters: the PDF waits for the tick, then downloads with the buyer's name", async ({ page }) => {
  await solved(page, "daraz", "export");
  const make = page.getByRole("button", { name: "Make the PDF" });
  await expect(make).toBeDisabled();
  await page.getByRole("checkbox", { name: "I have read the letter and the details. They are right." }).click();
  await expect(make).toBeEnabled();
  await make.click();
  const form = page.getByRole("dialog");
  await form.getByRole("textbox").nth(0).fill("Test Buyer");
  await form.getByRole("textbox").nth(1).fill("01700000000");
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 30_000 }), form.getByRole("button", { name: /PDF/ }).click()]);
  expect(file.suggestedFilename()).toMatch(/^ainpath-.*\.pdf$/);
});

test("both sides: what each can show, and what the chat decides", async ({ page }) => {
  await solved(page, "daraz", "compare");
  await expect(page.getByText("Does not match")).toBeVisible();
  await expect(heading(page, "You")).toBeVisible();
  await page.getByRole("link", { name: "Read it with every quote and source" }).click();
  await expect(heading(page, "The full case, with its sources")).toBeVisible();
  await expect(page.locator("main")).not.toContainText("AI was not available here");
});

test("reply: rules first, then AI with the words it went by, then a screenshot", async ({ page }) => {
  const c = await (await post(page, "/api/cases", { channel: "facebook", lang: "en" })).json();
  await post(page, `/api/cases/${c.id}/consent`, { processingMode: "CLOUD_REGIONAL", retentionDays: 1, sensitiveDataAck: true });
  await post(page, `/api/cases/${c.id}`, { story: "I ordered Model A from a Facebook page but Model B came." }, "patch");
  await post(page, `/api/cases/${c.id}/analyze`);
  await page.goto(`/case/${c.id}/roadmap`);
  const box = page.getByLabel(/Paste their message/);
  await box.fill("ferot nibo na vai");
  await page.getByRole("button", { name: "What does it mean?" }).click();
  await expect(page.getByText("They will not take it back.")).toBeVisible();
  await page.getByRole("button", { name: "Says I agreed" }).click();
  await expect(page.getByRole("button", { name: "Copy this answer" })).toBeVisible();
  await box.fill("Kalke Motijheel branch e ashen");
  await page.getByRole("button", { name: "What does it mean?" }).click();
  await expect(page.getByText("The AI went by these words: “Kalke Motijheel branch”")).toBeVisible();
  await page.locator("section[aria-labelledby=reply-title] input[type=file]").setInputFiles(sample("chat-address-en"));
  await expect(box).toHaveValue(/We will send it within 2 days/, { timeout: 20_000 });
});

test("solve with AI: one step at a time, then all the papers and the complaint website", async ({ page }) => {
  await solved(page, "daraz", "roadmap");
  await expect(page.getByRole("navigation").getByText("Solve with AI")).toHaveCount(0);
  await page.getByRole("link", { name: /Solve with AI/ }).click();
  await expect(heading(page, "Ask Daraz to look at the rejection again")).toBeVisible();

  // The reply is read only after Google's AI is allowed.
  await page.getByRole("button", { name: /They answered/ }).click();
  await page.getByRole("button", { name: "Yes, go on" }).click();
  // Not by role: the question about the delivery day is a text box as well.
  const box = page.locator("textarea");
  await box.fill("please break down");
  await page.getByRole("button", { name: "Tell me what it means" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Your case has not changed" })).toBeVisible();
  await expect(box).toHaveValue("please break down");
  await box.fill("Sorry, no refund.");
  await page.getByRole("button", { name: "Tell me what it means" }).click();
  await expect(page.getByText("Reading their answer…")).toBeVisible();
  await expect(heading(page, "They will not return the money.")).toBeVisible();

  // An answer that waits for a yes is still there after a reload, and nothing has moved.
  await page.reload();
  await expect(heading(page, "Did we hear this right?")).toBeVisible();
  await page.getByRole("button", { name: "Yes. What do I do now?" }).click();
  await expect(heading(page, "Complain to the government")).toBeVisible();

  await page.getByRole("button", { name: "Download everything" }).click();
  const who = page.getByRole("dialog");
  await who.getByRole("textbox").first().fill("Test Buyer");
  await who.getByRole("textbox").nth(1).fill("01700000000");
  await who.getByRole("button", { name: "Put it in" }).click();
  await expect(who).toBeHidden();
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 30_000 }), page.getByRole("button", { name: "Download everything" }).click()]);
  expect(file.suggestedFilename()).toMatch(/^ainpath-.*\.zip$/);
  await expect(page.getByRole("button", { name: "Open the complaint website" })).toHaveAttribute("href", "https://www.dncrp.com/");
  await page.getByLabel(/Tracking number/).fill("TR-12");
  await page.getByRole("button", { name: "I submitted it" }).click();
  await expect(heading(page, "Your complaint is in")).toBeVisible();
  await expect(page.getByText("TR-12")).toBeVisible();

  await page.getByRole("button", { name: /I have a question/ }).click();
  await box.fill("Who won the cricket match?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText(/I can only talk about this case/).first()).toBeVisible();
  await page.getByRole("button", { name: "OK, back to my step" }).click();
  await page.getByRole("button", { name: /I got my money/ }).click();
  await expect(heading(page, "Solved. Well done!")).toBeVisible();
  await page.getByRole("button", { name: /Open it again/ }).click();
  await expect(heading(page, "Your complaint is in")).toBeVisible();
});

test("solve with AI: from the home page, with silence instead of an answer", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: /Solve with AI/ }).click();
  await expect(heading(page, "Solve it with AI")).toBeVisible();
  const id = await solved(page, "daraz", "roadmap");
  await expect(page.getByText("Do this now")).toBeVisible();
  await page.goto("/solve");
  await page.getByRole("button", { name: "Go on with my case" }).click();
  await page.waitForURL(`**/case/${id}/solve`);
  await page.getByRole("button", { name: /They did not answer/ }).click();
  await expect(heading(page, "Complain to the government")).toBeVisible();
  await page.getByRole("button", { name: /Go back one step/ }).click();
  await expect(heading(page, "Ask Daraz to look at the rejection again")).toBeVisible();
  await page.goto(`/case/${id}/chat`);
  await page.waitForURL(`**/case/${id}/solve`);
});

test("a lost connection and a missing case say different things", async ({ page }) => {
  await page.goto("/case/00000000000000000000000000000000/desk");
  await expect(heading(page, "Case not found")).toBeVisible();
  await page.route("**/api/cases/*", (r) => r.abort());
  await page.goto("/case/00000000000000000000000000000001/roadmap");
  await expect(heading(page, "Could not open the case")).toBeVisible();
  await page.goto("/no-such-page");
  await expect(heading(page, "This page does not exist")).toBeVisible();
});

test("a deleted case is really gone", async ({ page }) => {
  const id = await solved(page, "daraz", "export");
  await page.getByRole("button", { name: "Delete this case" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete it" }).click();
  await page.waitForURL((u) => u.pathname === "/");
  expect([404, 410]).toContain((await page.request.get(`/api/cases/${id}`)).status());
});

for (const lang of ["bn", "en"] as const)
  test(`bangla and english on a phone: no screen is too wide (${lang})`, async ({ page }) => {
    await page.addInitScript((l) => localStorage.setItem("ainpath.lang", l), lang);
    await page.setViewportSize({ width: 375, height: 780 });
    // Watches every frame, so something that is too wide only while it moves is found as well.
    await page.addInitScript(() => {
      const w = window as unknown as { widest: number };
      w.widest = 0;
      const look = () => {
        if (document.body) w.widest = Math.max(w.widest, document.documentElement.scrollWidth - innerWidth);
        requestAnimationFrame(look);
      };
      look();
    });
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(e.message));
    const id = await solved(page, "daraz", "desk");
    for (const path of ["/", "/demo", "/demo?own=1", "/solve", "/docs", "/about", ...["desk", "roadmap", "export", "solve", "compare", "memo"].map((s) => `/case/${id}/${s}`)]) {
      await page.goto(path);
      await expect(page.getByRole("heading").first()).toBeVisible();
      await page.waitForTimeout(250);
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
          scrollTo({ top: y, behavior: "instant" });
          await new Promise((r) => setTimeout(r, 110));
        }
      });
      if (path === "/") {
        // The verdict falls only when the reading is over.
        await page.locator("#live").scrollIntoViewIfNeeded();
        await expect(page.locator("#live").getByText(lang === "bn" ? "মিলছে না" : "Does not match")).toBeVisible({ timeout: 15_000 });
        await page.waitForTimeout(400);
      }
      expect(await page.evaluate(() => (window as unknown as { widest: number }).widest), path).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });

test("a page that fails says so in plain words, and opens again", async ({ page }) => {
  let broken = true;
  await page.route(/\/api\/cases\/[a-f0-9]+$/, async (route) => {
    if (!broken) return route.continue();
    const answer = await route.fetch();
    const data = await answer.json();
    data.roadmap.steps = 7;
    await route.fulfill({ response: answer, json: data });
  });
  await solved(page, "daraz", "roadmap");
  await expect(heading(page, "This page got stuck")).toBeVisible();
  broken = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Do this now")).toBeVisible();
});

test("case pages stay out of search engines, and a shared link has a preview card", async ({ request }) => {
  const { id } = await (await request.post("/api/cases", { data: { lang: "bn", fixture: "daraz", variant: "address" } })).json();
  const own = await (await request.get(`/case/${id}/desk`)).text();
  expect(own).toContain('<meta name="robots" content="noindex, nofollow"/>');
  const home = await (await request.get("/")).text();
  expect(home).not.toContain("noindex");
  const card = home.match(/property="og:image" content="[^"]*?(\/opengraph-image[^"]*)"/)?.[1];
  expect((await request.get(card!)).headers()["content-type"]).toBe("image/png");
});

test("a crowded server is not blamed on the visitor's internet", async ({ page }) => {
  await page.route("**/api/cases", (route) => route.fulfill({ status: 429, json: { error: "too-many-requests" } }));
  await page.goto("/demo");
  await page.getByRole("button", { name: /Daraz/ }).first().click();
  await expect(page.getByText("Many people are starting at once.")).toBeVisible();
});

test("bangla: the figure on the home page names its source", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("প্রতি ১০টা অভিযোগের ৬টাই অনলাইন কেনাকাটা নিয়ে")).toBeAttached();
  await expect(page.getByRole("link", { name: /^সূত্র: ইনডিপেনডেন্ট টেলিভিশন/ })).toHaveAttribute("href", "https://www.itvbd.com/economy/276865/");
});
