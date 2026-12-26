/**
 * How far the case has come after the letter was sent: the shop, then the payment company, then the
 * consumer directorate, then closed. Fixed rules on facts the buyer confirmed. The AI does not decide it.
 */
import { paymentOverlaySteps } from "./engines/route-payment";
import { replyAdvice, type ReplyKind } from "./seller-reply";
import type { Bi, CaseRecord, RouteStep } from "./types";

export type Stage = "store" | "payment" | "government" | "closed";

const FAILED = ["refuse", "no_reply"];
type Progress = Pick<CaseRecord, "channel" | "facts"> & Partial<Pick<CaseRecord, "paymentChannel">>;

const confirmed = (c: Progress, key: string) => {
  const f = c.facts.find((x) => x.key === key);
  return f?.status === "confirmed" ? f.value : "";
};

export function stageOf(c: Progress): Stage {
  if (confirmed(c, "outcome") === "solved") return "closed";
  if (!FAILED.includes(confirmed(c, "store_reply"))) return "store";
  const canAskPayment = paymentOverlaySteps(c as CaseRecord).some((s) => s.kind === "official");
  return canAskPayment && !FAILED.includes(confirmed(c, "payment_reply")) ? "payment" : "government";
}

const OWN: Record<"admitted" | "no_reply", { title: Bi; detail: Bi }> = {
  admitted: {
    title: { en: "They admit the wrong item. Get the solution in writing", bn: "ভুল পণ্যের কথা ওরা মেনেছে। সমাধানটা লিখিত নিন" },
    detail: {
      en: "Keep a screenshot of this message. Ask on which date you will get the right item or your money, and who pays for the return.",
      bn: "এই বার্তার স্ক্রিনশট রাখুন। কত তারিখে সঠিক পণ্য বা টাকা পাবেন আর ফেরত পাঠানোর খরচ কে দেবে, জানতে চান।",
    },
  },
  no_reply: {
    title: { en: "They did not answer. Keep proof that you asked", bn: "ওরা উত্তর দেয়নি। আপনি যে জানিয়েছেন, তার প্রমাণ রাখুন" },
    detail: {
      en: "Take a screenshot of your message with its date. You do not have to wait for them before the next step.",
      bn: "তারিখসহ আপনার বার্তার স্ক্রিনশট রাখুন। পরের ধাপে যেতে ওদের জন্য বসে থাকতে হবে না।",
    },
  },
};

const SOURCES: Record<string, string[]> = { refund: ["DCOG-3.5.1"], wait: ["DCOG-3.4.2"], no_reply: ["DCOG-3.4.2"] };

/** The step for what the shop answered, or nothing when no answer was confirmed yet. */
export function storeStep(c: CaseRecord): RouteStep | null {
  const kind = confirmed(c, "store_reply");
  if (!kind) return null;
  const words = kind === "admitted" || kind === "no_reply" ? OWN[kind] : (() => {
    const advice = replyAdvice(kind as ReplyKind, c.facts.find((f) => f.key === "chat_context")?.value);
    return { title: advice.meaning, detail: advice.next };
  })();
  return {
    id: "store-followup",
    dependsOn: ["store_reply"],
    kind: "official",
    label: "source_confirmed",
    title: words.title,
    detail: words.detail,
    attach: [
      kind === "no_reply"
        ? { en: "Screenshot of your message, with its date", bn: "তারিখসহ আপনার বার্তার স্ক্রিনশট" }
        : { en: "Screenshot of their answer, with its date", bn: "তারিখসহ ওদের উত্তরের স্ক্রিনশট" },
      { en: "Order page, and photos of the box and the item", bn: "অর্ডারের পেজ, আর বাক্স ও পণ্যের ছবি" },
    ],
    authorityIds: SOURCES[kind] ?? [],
  };
}

export const closedStep: RouteStep = {
  id: "case-closed",
  dependsOn: ["outcome"],
  kind: "info",
  label: "source_confirmed",
  title: { en: "The problem is solved", bn: "সমস্যার সমাধান হয়েছে" },
  detail: {
    en: "You confirmed it. If the money or the item does not really arrive, open the case again under “Solve with AI”.",
    bn: "আপনি নিশ্চিত করেছেন। টাকা বা পণ্য সত্যিই না এলে “এআই দিয়ে সমাধান” থেকে কেসটি আবার খুলুন।",
  },
  attach: [],
  authorityIds: [],
};

/** What to say to the payment company, from the facts of the case. It claims proof only when the buyer has it. */
export function paymentWords(c: CaseRecord, lang: "en" | "bn"): string {
  const get = (key: string) => c.facts.find((f) => f.key === key)?.value ?? "";
  const ordered = get("item_ordered"), received = get("item_received");
  const proof = get("has_receipt") === "yes";
  const card = c.paymentChannel === "CARD_DEBIT_CREDIT";
  if (lang === "bn")
    return [
      card ? "একটি অনলাইন অর্ডারের দাম আমি আপনাদের কার্ডে দিয়েছি।" : "একটি অনলাইন অর্ডারের দাম আমি আপনাদের মাধ্যমে দিয়েছি।",
      ordered && received ? `চেয়েছিলাম ${ordered}, এসেছে ${received}।` : "ভুল পণ্য এসেছে।",
      "বিক্রেতা সমাধান দেননি।",
      card ? "আমি চার্জব্যাক চাই।" : "আমার অভিযোগটি নিন এবং টাকা ফেরতের কী উপায় আছে জানান।",
      "অভিযোগের নম্বরটিও দিন।",
      ...(proof ? ["টাকা দেওয়ার প্রমাণ আমার কাছে আছে।"] : []),
    ].join(" ");
  return [
    card ? "I paid for an online order with your card." : "I paid for an online order through you.",
    ordered && received ? `I ordered ${ordered}, but ${received} came.` : "The wrong item came.",
    "The seller has not solved it.",
    card ? "I want a chargeback." : "Please take my complaint and tell me how I can get the money back.",
    "Please give me the complaint number too.",
    ...(proof ? ["I have the proof of payment."] : []),
  ].join(" ");
}
