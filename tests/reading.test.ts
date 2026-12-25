import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as create } from "@/app/api/cases/route";
import { GET as read, PATCH as patch } from "@/app/api/cases/[id]/route";
import { POST as consent } from "@/app/api/cases/[id]/consent/route";
import { POST as upload } from "@/app/api/cases/[id]/documents/route";
import { classifyChat, readChat } from "@/lib/chat";
import { deadlineCalendar } from "@/lib/calendar";
import { runPipeline } from "@/lib/pipeline";
import { buildDeadlineClocks } from "@/lib/engines/deadline";
import { getCase, saveCase } from "@/lib/db";
import { buildCasePdf } from "@/lib/pdf-report";
import { buildRoadmap } from "@/lib/rules";
import { findDates } from "@/lib/text";
import type { CaseView } from "@/lib/types";

const base = "http://localhost/api/cases";
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const json = (body: unknown, method = "POST") =>
  new Request(base, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const start = async (body: unknown) => (await create(json(body))).json() as Promise<CaseView>;

beforeEach(() => {
  vi.stubEnv("AINPATH_SQLITE_PATH", ":memory:");
  vi.stubEnv("GROQ_API_KEY", "");
  // The samples are pictures, read from the AI answers saved for them. A buyer's own case never uses those.
  vi.stubEnv("AINPATH_SAVED_AI", "1");
  vi.stubEnv("AINPATH_LOCAL_MODEL", "");
  vi.stubEnv("VERCEL", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("chat reading", () => {
  it.each([
    ["a refusal is not consent", "Seller: Model A is out of stock. Do you approve Model B?\nBuyer: ok, but I do not want Model B, cancel it", "unclear"],
    ["real names", "GadgetHub: Apu 25W stock nai, 15W pathai?\nNusrat Jahan: na bhai 25W e lagbe\nGadgetHub: address ta confirm koren\nNusrat Jahan: ji thik ache", "address_confirmation"],
    ["Bangla consent", "বিক্রেতা: Model A স্টকে নেই, Model B পাঠাই?\nক্রেতা: জি ঠিক আছে", "substitution_approval"],
    ["one yes to two questions", "Seller: Model A is out of stock, Model B instead?\nSeller: Also confirm your address\nBuyer: yes", "unclear"],
    ["no reply", "Seller: Your parcel is on the way", "none"],
  ])("%s", (_name, text, want) => expect(classifyChat(text)).toBe(want));

  it("points at the question that was answered and notices a missing buyer", () => {
    const r = readChat("Seller: hello\nSeller: confirm your address\nBuyer: yes");
    expect([r.ask, r.reply]).toEqual([1, 2]);
    expect(readChat("Seller: 25W stock nai").buyerMissing).toBe(true);
  });
});

it("reads the date formats receipts use, and never guesses a year", () => {
  expect(findDates("Delivered 16 Dec 2026")).toEqual(["2026-12-16"]);
  expect(findDates("Dec 5, 2026 and 07/12/2026")).toEqual(["2026-12-05", "2026-12-07"]);
  expect(findDates("১৬ ডিসেম্বর ২০২৬")).toEqual(["2026-12-16"]);
  expect(findDates("16 Dec")).toEqual([]);
  expect(findDates("31/02/2026")).toEqual([]);
});

it("finds facts in an unlabelled order and delivery note", async () => {
  const c = await start({ channel: "facebook" });
  await consent(json({ processingMode: "LOCAL_OFFLINE", retentionDays: 1, sensitiveDataAck: true }), ctx(c.id));
  const form = new FormData();
  form.append("file", new File(["Order #6899\nPlaced on 12 Dec 2026\nSold by GadgetHub\nExpected delivery by 20 Dec 2026"], "order.txt", { type: "text/plain" }));
  form.append("file", new File(["Your package was delivered on 16 Dec 2026"], "delivery.txt", { type: "text/plain" }));
  const view = (await (await upload(new Request(base, { method: "POST", body: form }), ctx(c.id))).json()).case as CaseView;
  const value = (k: string) => view.facts.find((f) => f.key === k)?.value;
  expect([value("order_date"), value("delivery_date"), value("seller")]).toEqual(["2026-12-12", "2026-12-16", "GadgetHub"]);
});

it("refuses half-typed dates and still opens a case that already holds one", async () => {
  const c = await start({ fixture: "daraz" });
  for (const value of ["2026-12-1", "13/12/2026", "2026-02-31"]) {
    expect((await patch(json({ facts: [{ key: "delivery_date", value }] }, "PATCH"), ctx(c.id))).status).toBe(400);
  }
  expect((await patch(json({ facts: [{ key: "chat_context", value: "nonsense" }] }, "PATCH"), ctx(c.id))).status).toBe(400);
  const cleared = await patch(json({ facts: [{ key: "delivery_date", value: "", status: "confirmed" }] }, "PATCH"), ctx(c.id));
  expect(cleared.status).toBe(200);
  expect(((await cleared.json()) as CaseView).facts.find((f) => f.key === "delivery_date")?.status).toBe("candidate");

  const record = (await getCase(c.id))!;
  record.facts.find((f) => f.key === "delivery_date")!.value = "2026-12-1";
  await saveCase(record);
  expect((await read(new Request(base), ctx(c.id))).status).toBe(200);
});

it("keeps an edited letter until a fact changes, and starts the 90-day clock on filing", async () => {
  const c = await start({ fixture: "daraz", lang: "bn" });
  expect(c.drafts.dncrp_bn).toContain("জাতীয় ভোক্তা-অধিকার সংরক্ষণ অধিদপ্তর");
  expect(c.drafts.platform_en).toContain("Me: হ্যাঁ, ঠিক আছে");
  expect(c.drafts.platform_bn).toContain("আমি: হ্যাঁ, ঠিক আছে");
  const send = async (body: unknown) => (await patch(json(body, "PATCH"), ctx(c.id))).json() as Promise<CaseView>;
  expect((await send({ letter: { target: "dncrp", lang: "bn", text: "আমার লেখা" } })).drafts.dncrp_bn).toBe("আমার লেখা");
  expect((await send({ facts: [{ key: "seller", value: "New Shop" }] })).drafts.dncrp_bn).toContain("New Shop");

  const record = (await getCase(c.id))!;
  record.filings = [{ target: "dncrp", date: "2026-11-01" }];
  const clock = buildDeadlineClocks(record, new Date("2026-11-10T00:00:00Z")).find((x) => x.clockId === "CRPA_S61_90D");
  expect(clock).toMatchObject({ status: "ACTIVE", dueDate: "2027-01-30" });
  expect((await patch(json({ filing: { target: "dncrp", date: "2999-01-01" } }, "PATCH"), ctx(c.id))).status).toBe(400);
});

it("puts the buyer's name in the letter before anything is approved", async () => {
  const c = await start({ fixture: "daraz" });
  const res = await patch(json({ reporter: { fullName: "নমুনা ক্রেতা", mobile: "01700000000" } }, "PATCH"), ctx(c.id));
  expect(((await res.json()) as CaseView).drafts.platform_bn).toContain("নমুনা ক্রেতা");
});

it("writes calendar lines short enough for calendar apps", () => {
  const text = deadlineCalendar("AP-1", [{ clockId: "CRPA_S60_30D", name: { en: "Complaint, 30 days", bn: "ভোক্তা অভিযোগ, ধারা ৬০ (৩০ দিন)" }, authorityId: "CRPA-60", dueDate: "2027-01-12", status: "ACTIVE", note: { en: "n", bn: "ডেলিভারির দিন থেকে ধরা হয়েছে, এটিই আগের ও নিরাপদ তারিখ।" } }], "bn");
  expect(text).toContain("DTSTART;VALUE=DATE:20270112");
  expect(text).toContain("DTEND;VALUE=DATE:20270113");
  expect(Math.max(...text.split("\r\n").map((l) => Buffer.byteLength(l)))).toBeLessThanOrEqual(75);
});

it("answers the samples from saved AI, and says so", async () => {
  const c = (await getCase((await start({ fixture: "daraz", lang: "bn" })).id))!;
  for (const fact of c.facts) if (fact.value) fact.status = "confirmed";
  await runPipeline(c, () => {});
  const runs = c.analysis!.runs.filter((r) => ["intake", "research", "review", "verify_p2"].includes(r.agent));
  expect(runs.map((r) => [r.agent, r.status, !!r.savedAt])).toEqual(runs.map((r) => [r.agent, "done", true]));
});

it("does not call a payment step confirmed before its facts are", async () => {
  const c = (await getCase((await start({ fixture: "daraz" })).id))!;
  const label = () => buildRoadmap(c).steps.find((s) => s.id === "pay-cod")?.label;
  expect(label()).toBe("depends_on_disputed");
  c.facts.find((f) => f.key === "has_receipt")!.status = "confirmed";
  expect(label()).toBe("source_confirmed");
});

it("draws every letter of a mixed Bangla and English report", async () => {
  const { default: PDFDocument } = await import("pdfkit");
  const c = (await getCase((await start({ fixture: "daraz", lang: "bn" })).id))!;
  c.reporter = { fullName: "Nusrat নুসরাত", mobile: "01700000000" };
  const missing = new Set<string>();
  let checked = 0;
  const real = PDFDocument.prototype.text;
  const spy = vi.spyOn(PDFDocument.prototype, "text").mockImplementation(function (this: PDFKit.PDFDocument, ...args: unknown[]) {
    const font = (this as unknown as { _font: { font: { hasGlyphForCodePoint(cp: number): boolean } } })._font.font;
    for (const ch of String(args[0])) {
      checked++;
      if (!/[\s\u200c\u200d]/.test(ch) && !font.hasGlyphForCodePoint(ch.codePointAt(0)!)) missing.add(ch);
    }
    return (real as (...a: unknown[]) => PDFKit.PDFDocument).apply(this, args);
  });
  for (const lang of ["bn", "en"] as const) {
    expect((await buildCasePdf(c, lang, false)).subarray(0, 5).toString()).toBe("%PDF-");
  }
  spy.mockRestore();
  expect(checked).toBeGreaterThan(5000);
  expect([...missing]).toEqual([]);
});
