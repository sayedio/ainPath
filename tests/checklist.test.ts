import { describe, expect, it } from "vitest";
import { proofChecklist } from "@/lib/checklist";
import type { Evidence, EvidenceKind, Fact } from "@/lib/types";

const ev = (kind: EvidenceKind, text = "x") => ({ id: kind, kind, pages: [{ page: 1, text, confidence: 1 }] }) as unknown as Evidence;
const fact = (key: string, value: string) => ({ key, value, status: "confirmed" }) as unknown as Fact;
const base = { channel: "facebook" as const, paymentChannel: "MFS_BKASH" as const, evidence: [] as Evidence[], facts: [] as Fact[] };
const missing = (c: typeof base) => proofChecklist(c).filter((i) => !i.have).map((i) => i.id);

describe("proof checklist", () => {
  it("lists everything as missing for an empty case, without a rejection that never happened", () => {
    expect(missing(base)).toEqual(["order", "delivery", "payment", "chat"]);
  });
  it("asks for the rejection message only after a rejected return", () => {
    expect(missing({ ...base, facts: [fact("prior_action", "platform_return_rejected")] })).toContain("rejection");
  });
  it("does not count a file nobody could read", () => {
    expect(missing({ ...base, evidence: [ev("order"), ev("chat", " ")] })).toEqual(["delivery", "payment", "chat"]);
  });
});
