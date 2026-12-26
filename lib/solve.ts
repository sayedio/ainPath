/**
 * "Solve with AI" shows one step at a time. Which step that is comes from the same fixed rules as the
 * rest of the case: the shop, then the payment company, then the complaint, then done.
 */
import { nextAction } from "./next-action";
import { paymentWords, stageOf } from "./stage";
import type { Bi, CaseView, ClockId, Lang, LetterTarget } from "./types";

/** Checked on 26 December 2026: dncrp.gov.bd, the directorate's own site, links to this address for complaints. */
export const COMPLAINT_SITE = {
  home: "https://www.dncrp.com/",
  register: "https://www.dncrp.com/auth/registration",
  login: "https://www.dncrp.com/auth/login",
  official: "https://dncrp.gov.bd/",
};

export interface SolveStep {
  kind: "answers" | "help" | "store" | "payment" | "complaint" | "closed";
  /** changes when the step changes, so the screen can show the new one */
  id: string;
  title: Bi;
  detail: Bi;
  /** the words to send, and the letter they come from when there is one */
  words?: string;
  target?: LetterTarget;
  wordsFor?: Bi;
  link?: { label: Bi; href: string };
  /** a page of this case where the buyer has to do something first */
  page?: { label: Bi; to: string };
  clock?: ClockId;
}

const CALL: Record<string, { label: Bi; href: string }> = {
  "pay-bkash": { label: { en: "Call bKash: 16247", bn: "বিকাশে ফোন করুন: ১৬২৪৭" }, href: "tel:16247" },
  "pay-nagad": { label: { en: "Call Nagad: 16167", bn: "নগদে ফোন করুন: ১৬১৬৭" }, href: "tel:16167" },
};

const TO: Record<LetterTarget, Bi> = {
  platform: { en: "Letter to Daraz", bn: "দারাজকে চিঠি" },
  seller: { en: "Message to the seller", bn: "বিক্রেতাকে বার্তা" },
  dncrp: { en: "Complaint to the consumer directorate", bn: "ভোক্তা অধিদপ্তরে অভিযোগ" },
};

export function solveStep(c: CaseView, lang: Lang): SolveStep {
  const action = nextAction(c, c.roadmap);
  const stage = stageOf(c);
  const base = { id: action.stepId || action.title.en, title: action.title, detail: action.detail, clock: action.clock };
  const letter = (target: LetterTarget) => ({ words: c.drafts[`${target}_${lang}`] ?? "", target, wordsFor: TO[target] });

  if (stage === "closed") return { ...base, kind: "closed" };
  if (action.do.kind === "facts") return { ...base, kind: "answers", page: { label: action.button, to: "desk" } };
  if (c.channel === "other")
    return { ...base, kind: "help", link: { label: action.button, href: "tel:16121" }, page: { label: { en: "Tell us where you bought it", bn: "কোথা থেকে কিনেছেন, বলুন" }, to: "desk" } };
  if (stage === "payment")
    return { ...base, kind: "payment", words: paymentWords(c, lang), wordsFor: { en: "What to say", bn: "যা বলবেন" }, link: CALL[action.stepId] };

  const answered = c.facts.some((f) => f.key === "store_reply" && f.value && f.status === "confirmed");
  if (stage === "store" && answered) {
    // The newest words written for this answer, and never older ones.
    const said = c.chat?.findLast((m) => m.changeStatus === "confirmed" && m.changes?.some((x) => x.key === "store_reply"));
    return { ...base, kind: "store", words: said?.draft, wordsFor: said?.draft ? { en: "What to write back", bn: "উত্তরে যা লিখবেন" } : undefined };
  }
  if (stage === "store" && action.do.kind === "copy" && action.do.target !== "dncrp")
    return { ...base, kind: "store", ...letter(action.do.target), link: action.where };
  if (stage === "store" && action.do.kind === "link")
    return { ...base, kind: "store", link: { label: action.button, href: action.do.href } };
  if (stage === "store" && c.channel === "daraz" && action.do.kind === "documents")
    return { ...base, kind: "store", ...letter("platform"), page: { label: action.button, to: "desk" } };
  // A Facebook page has no return button. The shop still gets one clear message before anybody else does.
  if (stage === "store" && c.channel === "facebook" && !c.filings?.some((f) => f.target === "dncrp"))
    return {
      id: "tell-seller", kind: "store", clock: action.clock, ...letter("seller"),
      title: { en: "Write to the seller first", bn: "আগে বিক্রেতাকে লিখুন" },
      detail: {
        en: "Copy this message and send it to the page. Keep a screenshot of it, with the date.",
        bn: "বার্তাটি কপি করে পেজে পাঠান। তারিখসহ একটা স্ক্রিনশট রেখে দিন।",
      },
    };
  if (c.filings?.some((f) => f.target === "dncrp"))
    return {
      ...base, kind: "complaint", ...letter("dncrp"),
      title: { en: "Now wait for the government", bn: "এখন সরকারের উত্তরের অপেক্ষা" },
      detail: { en: "You did your part. Keep every paper safe until it is over.", bn: "আপনার কাজ শেষ। মিটে না যাওয়া পর্যন্ত সব কাগজ রেখে দিন।" },
    };
  return {
    ...base, kind: "complaint", ...letter("dncrp"),
    title: { en: "Complain to the government", bn: "সরকারের কাছে অভিযোগ করুন" },
    detail: {
      en: "The consumer directorate (DNCRP) takes this complaint, free of charge. Everything you need is ready below.",
      bn: "ভোক্তা অধিদপ্তর এই অভিযোগ নেয়, কোনো টাকা লাগে না। যা যা লাগবে, সব নিচে তৈরি আছে।",
    },
  };
}
