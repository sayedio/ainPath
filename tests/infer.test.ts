import { beforeEach, describe, expect, it, vi } from "vitest";
import { createCase } from "@/lib/cases";
import { inferCase, kindOfText, looksLikeChat } from "@/lib/infer";
import { runIntake } from "@/lib/pipeline/intake";
import { isValidFactValue } from "@/lib/facts";
import { openQuestions } from "@/lib/questions";
import type { CaseRecord, Evidence, EvidenceKind } from "@/lib/types";

beforeEach(() => {
  vi.stubEnv("AINPATH_SQLITE_PATH", ":memory:");
  vi.stubEnv("GROQ_API_KEY", "");
});

const paper = (kind: EvidenceKind, text: string, app?: string): Evidence => ({
  id: `E-${kind}`, kind, filename: `${kind}.png`, mime: "image/png", sha256: kind, bytes: 1, pages: [{ page: 1, text, confidence: 1 }], extraction: "vision", createdAt: "2026-12-26T00:00:00Z", ...(app ? { app } : {}),
});
async function own(story: string, ...evidence: Evidence[]): Promise<CaseRecord> {
  const c = await createCase({ lang: "en", channel: "other" });
  c.story = story;
  c.evidence = evidence;
  inferCase(c);
  c.facts = (await runIntake(c, { model: false })).facts;
  return c;
}
const value = (c: CaseRecord, key: string) => c.facts.find((f) => f.key === key)?.value;

describe("the shop is read from the papers, never guessed", () => {
  const order = paper("order", "Order details\nOrder number: DZ-1\nSold by: TechNest BD");
  const chat = paper("chat", "Seller: Please confirm your address\nBuyer: Yes", "Messenger");
  it.each([
    ["the story names Daraz", "I bought it on Daraz", [chat], "daraz"],
    ["the story names a page", "ফেসবুক পেজ থেকে কিনেছি", [order], "facebook"],
    ["an order page that says Facebook", "", [paper("order", "Order from Facebook page\nSold by: TechNest BD")], "facebook"],
    ["a Messenger chat alone", "", [chat], "facebook"],
    ["a marketplace order next to a Messenger chat", "", [order, chat], "other"],
    ["a chat with no app name", "", [paper("chat", "Seller: hello\nBuyer: hi")], "other"],
  ] as const)("%s", async (_name, story, evidence, channel) => {
    const c = await own(story, ...evidence);
    expect(c.channel).toBe(channel);
    expect(openQuestions(c).includes("channel")).toBe(channel === "other");
  });
  it("the buyer's own answer is kept", async () => {
    const c = await own("I bought it on Daraz");
    c.channel = "facebook";
    c.answered = ["channel"];
    inferCase(c);
    expect(c.channel).toBe("facebook");
  });
});

describe("dates", () => {
  it("reads full dates from a typed story without AI", async () => {
    const c = await own("I ordered Model A on 5 December 2026. Model B arrived on 14 December 2026.");
    expect([value(c, "order_date"), value(c, "delivery_date")]).toEqual(["2026-12-05", "2026-12-14"]);
    const bn = await own("৫ ডিসেম্বর ২০২৬ তারিখে অর্ডার করি। ১৪ ডিসেম্বর ২০২৬ হাতে পেয়েছি।");
    expect([value(bn, "order_date"), value(bn, "delivery_date")]).toEqual(["2026-12-05", "2026-12-14"]);
  });
  it("asks when one sentence mixes both, or the year is missing", async () => {
    const c = await own("I ordered it and it arrived on 14 December 2026. It came on 14 December.");
    expect(value(c, "delivery_date")).toBe("");
    expect(openQuestions(c)).toContain("delivery_date");
  });
  it("a day that has not come yet was read wrong", async () => {
    const c = await own("", paper("delivery", "Courier slip\nDelivered: 14 Dec 2062"));
    expect(value(c, "delivery_date")).toBe("");
    expect(isValidFactValue("delivery_date", "2026-12-27", "2026-12-26")).toBe(false);
    expect(isValidFactValue("delivery_date", "2026-12-26", "2026-12-26")).toBe(true);
  });
});

it("tells papers apart by their words", () => {
  expect(kindOfText("Return request\nStatus: Rejected")).toBe("rejection");
  expect(kindOfText("You have sent Tk 4,500\nTrxID 9AB12CD")).toBe("receipt");
  expect(kindOfText("Courier slip\nDelivered: 14 Dec 2026")).toBe("delivery");
  expect(kindOfText("দোকান: ঠিকানা কনফার্ম করুন\nআমি: হ্যাঁ")).toBe("chat");
  expect(kindOfText("A nice day")).toBe("other");
  expect(looksLikeChat("Total: 4500")).toBe(false);
});
