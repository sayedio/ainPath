import { describe, expect, it } from "vitest";
import { buildLetter } from "@/lib/complaint";
import { nextAction } from "@/lib/next-action";
import { buildRoadmap } from "@/lib/rules";
import { readSellerReply, replyAdvice, REPLY_KINDS } from "@/lib/seller-reply";
import { claimVerdict } from "@/lib/verdict";
import type { CaseRecord, Channel, Fact } from "@/lib/types";

const make = (channel: Channel, facts: Record<string, string>): CaseRecord =>
  ({ id: "x", lang: "bn", channel, story: "", paymentChannel: "UNKNOWN", evidence: [],
    facts: Object.entries(facts).map(([key, value]) => ({ key, value, status: "confirmed", evidenceIds: [], source: "user" }) as unknown as Fact) }) as unknown as CaseRecord;
const act = (c: CaseRecord) => nextAction(c, buildRoadmap(c));
const items = { item_ordered: "Black phone", item_received: "Blue phone" };
const rejected = { ...items, prior_action: "platform_return_rejected", rejection_reason: "substitute_approved" };

describe("the one next action", () => {
  it("follows what the reply answered", () => {
    expect(act(make("daraz", { ...rejected, chat_context: "address_confirmation" })).do).toEqual({ kind: "copy", target: "platform" });
    expect(act(make("daraz", { ...rejected, chat_context: "substitution_approval" })).do).toEqual({ kind: "copy", target: "seller" });
    expect(act(make("daraz", rejected)).do).toEqual({ kind: "documents" });
  });
  it("asks for payment proof first, then the complaint, for a Facebook shop", () => {
    expect(act(make("facebook", items)).stepId).toBe("fb-evidence");
    expect(act(make("facebook", { ...items, has_receipt: "yes" })).do).toEqual({ kind: "copy", target: "dncrp" });
  });
  it("does not complain when both items are the same, and is honest outside its scope", () => {
    expect(act(make("facebook", { item_ordered: "Pen", item_received: "Pen", has_receipt: "yes" })).stepId).toBe("compare-ids");
    expect(act(make("other", items)).do).toEqual({ kind: "link", href: "tel:16121" });
  });
  it("always names a step that is in the path", () => {
    for (const channel of ["daraz", "facebook", "other"] as const)
      for (const prior_action of ["", "none", "seller_contacted", "platform_return_pending", "platform_return_rejected"])
        for (const chat_context of ["", "unclear", "address_confirmation", "substitution_approval"]) {
          const c = make(channel, { ...items, prior_action, chat_context, rejection_reason: "substitute_approved" });
          // Outside its scope the first thing is a phone call, which is not a step of a path.
          if (channel === "other") expect(act(c).stepId).toBe("");
          else expect(buildRoadmap(c).steps.map((s) => s.id)).toContain(act(c).stepId);
        }
  });
});

describe("message to the seller", () => {
  it("never denies an agreement the chat may show", () => {
    const c = make("facebook", { ...items, chat_context: "substitution_approval" });
    expect(buildLetter(c, "en", "seller")).not.toMatch(/did not agree/);
    expect(claimVerdict("substitution_approval").word.en).toBe("Matches");
    expect(buildLetter(make("facebook", { ...items, chat_context: "address_confirmation" }), "en", "seller")).toMatch(/only to confirm my delivery address/);
  });
  it("has no empty blanks when the names are missing", () => {
    expect(buildLetter(make("facebook", {}), "bn", "seller")).not.toMatch(/\[/);
  });
});

describe("the seller's new reply", () => {
  it.each([
    ["আপনি তো রাজি ছিলেন, এখন ফেরত হবে না", "agreed"],
    ["apni to ok bolechen", "agreed"],
    ["You agreed to the blue one.", "agreed"],
    ["দুঃখিত, পণ্য ফেরত নেওয়া হয় না", "refuse"],
    ["ferot nibo na vai", "refuse"],
    ["Sorry, no refund.", "refuse"],
    ["ডেলিভারি চার্জ ১৫০ টাকা দিতে হবে", "fee"],
    ["একটু অপেক্ষা করুন, পরে জানাচ্ছি", "wait"],
    ["পণ্যের ছবি পাঠান", "proof"],
    ["ঠিক আছে, বদলে দেব", "exchange"],
    ["আপনার টাকা ফেরত দেওয়া হবে", "refund"],
    ["We will refund you tomorrow", "refund"],
    ["শুভ সকাল", null],
    ["", null],
  ])("%s", (text, kind) => expect(readSellerReply(text)).toBe(kind));

  it("warns against sending a PIN or money, and admits when the chat may support the seller", () => {
    expect(replyAdvice("fee", undefined).next.en).toMatch(/Do not send money/);
    expect(replyAdvice("agreed", "substitution_approval").next.en).toMatch(/Do not deny/);
    for (const k of REPLY_KINDS) expect(replyAdvice(k.id, undefined).answer.bn.length).toBeGreaterThan(20);
  });
});
