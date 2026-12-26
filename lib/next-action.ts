/** The one thing to do now, chosen from the same route steps the full path shows. */
import { stageOf } from "./stage";
import type { Bi, CaseRecord, ClockId, LetterTarget, Roadmap } from "./types";

export interface NextAction {
  /** the route step this comes from, so the list below does not repeat it; empty when it is none of them */
  stepId: string;
  title: Bi;
  detail: Bi;
  button: Bi;
  do: { kind: "copy"; target: LetterTarget } | { kind: "documents" | "facts" | "chat" } | { kind: "link"; href: string };
  /** a second, smaller link: where to paste what was copied */
  where?: { label: Bi; href: string };
  clock?: ClockId;
}

const DARAZ_HELP = "https://pages.daraz.com.bd/wow/i/bd/help-pages/return-policy";
const PORTAL = "https://www.dncrp.com/";

export function nextAction(c: Pick<CaseRecord, "channel" | "facts"> & Partial<Pick<CaseRecord, "paymentChannel">>, road: Roadmap): NextAction {
  const val = (k: string) => c.facts.find((f) => f.key === k)?.value ?? "";
  const step = (id: string) => road.steps.find((s) => s.id === id);
  const chat = val("chat_context");

  const openChat: Pick<NextAction, "button" | "do"> = { button: { en: "Open the case chat", bn: "কেস চ্যাট খুলুন" }, do: { kind: "chat" } };
  const stage = stageOf(c);

  if (stage === "closed")
    return {
      stepId: "case-closed",
      title: { en: "This case is closed", bn: "এই কেস শেষ" },
      detail: {
        en: "You said the problem is solved. Keep the PDF and your screenshots for a while.",
        bn: "আপনি বলেছেন সমস্যার সমাধান হয়েছে। PDF আর স্ক্রিনশটগুলো কিছুদিন রেখে দিন।",
      },
      ...openChat,
    };

  if (c.channel === "other")
    return {
      stepId: "",
      title: { en: "Call the consumer helpline: 16121", bn: "ভোক্তা হটলাইনে ফোন করুন: ১৬১২১" },
      detail: {
        en: "AinPath only knows the path for online marketplaces and Facebook shops. Tell them what happened and ask where to complain.",
        bn: "আইনপথ শুধু অনলাইন মার্কেটপ্লেস আর ফেসবুক শপের পথ জানে। ওদের ঘটনাটা বলুন, কোথায় অভিযোগ করবেন জেনে নিন।",
      },
      button: { en: "Call 16121", bn: "১৬১২১-এ ফোন করুন" },
      do: { kind: "link", href: "tel:16121" },
    };

  if (step("compare-ids")?.label === "needs_review")
    return {
      stepId: "compare-ids",
      title: { en: "Check the two product names again", bn: "পণ্যের নাম দুটি আবার মিলিয়ে দেখুন" },
      detail: {
        en: "What you ordered and what arrived look the same in your answers. Look at the box and the order page.",
        bn: "আপনার উত্তরে চাওয়া আর পাওয়া পণ্য একই মনে হচ্ছে। বাক্স আর অর্ডারের পেজ দেখে মিলিয়ে নিন।",
      },
      button: { en: "Correct my answers", bn: "আমার উত্তর ঠিক করি" },
      do: { kind: "facts" },
    };

  // After the shop's answer: first the shop, then the payment company, then the complaint below.
  const answer = step("store-followup");
  if (answer && stage === "store")
    return { stepId: answer.id, title: answer.title, detail: answer.detail, ...openChat, clock: c.channel === "daraz" ? "DARAZ_RETURN_14D" : "CRPA_S60_30D" };
  const pay = road.steps.find((s) => s.id.startsWith("pay-") && s.kind === "official");
  if (answer && stage === "payment" && pay)
    return { stepId: pay.id, title: pay.title, detail: pay.detail, ...openChat, clock: "CRPA_S60_30D" };

  if (!answer && (step("fb-chat-review") || (step("daraz-followup") && val("rejection_reason") === "substitute_approved" && chat === "substitution_approval")))
    return {
      stepId: step("fb-chat-review") ? "fb-chat-review" : "daraz-followup",
      title: { en: "Ask the seller what exactly was offered", bn: "বিক্রেতাকে জিজ্ঞেস করুন, ঠিক কী প্রস্তাব ছিল" },
      detail: {
        en: "The chat may show that you agreed to another item. Get the model and price in writing before you complain.",
        bn: "চ্যাট দেখে মনে হতে পারে আপনি অন্য পণ্যে রাজি ছিলেন। অভিযোগের আগে মডেল আর দাম লিখিতভাবে জেনে নিন।",
      },
      button: { en: "Copy the message to the seller", bn: "বিক্রেতার বার্তা কপি করুন" },
      do: { kind: "copy", target: "seller" },
    };

  if (!answer && step("daraz-followup")) {
    if (val("rejection_reason") === "substitute_approved" && chat !== "address_confirmation")
      return {
        stepId: "daraz-followup",
        title: { en: "Add the full chat with the seller", bn: "বিক্রেতার সঙ্গে পুরো চ্যাট দিন" },
        detail: {
          en: "They say you agreed. Only the chat can show what your reply was about.",
          bn: "ওরা বলছে আপনি রাজি ছিলেন। আপনার উত্তরটি কীসের ছিল, তা শুধু চ্যাটই দেখাতে পারে।",
        },
        button: { en: "Add the chat", bn: "চ্যাটের ছবি দিন" },
        do: { kind: "documents" },
        clock: "DARAZ_RETURN_14D",
      };
    return {
      stepId: "daraz-followup",
      title: { en: "Ask Daraz to look at the rejection again", bn: "দারাজকে বাতিলের সিদ্ধান্ত আবার দেখতে বলুন" },
      detail: {
        en: "Copy this letter and paste it in the customer care chat in the Daraz app. Add your screenshots there.",
        bn: "চিঠিটি কপি করে দারাজ অ্যাপের কাস্টমার কেয়ার চ্যাটে পেস্ট করুন। সঙ্গে স্ক্রিনশটগুলো দিন।",
      },
      button: { en: "Copy the letter to Daraz", bn: "দারাজের চিঠি কপি করুন" },
      do: { kind: "copy", target: "platform" },
      where: { label: { en: "Daraz return rules", bn: "দারাজের রিটার্নের নিয়ম" }, href: DARAZ_HELP },
      clock: "DARAZ_RETURN_14D",
    };
  }

  if (!answer && (step("daraz-return") || step("daraz-seller")))
    return {
      stepId: step("daraz-return") ? "daraz-return" : "daraz-seller",
      title: { en: "Ask for a return in the Daraz app", bn: "দারাজ অ্যাপে রিটার্ন চান" },
      detail: {
        en: "Open My Orders, then Return/Refund, and choose “I received the wrong item”. Add photos of the box and the item.",
        bn: "My Orders খুলে Return/Refund চাপুন, তারপর “I received the wrong item” বেছে নিন। বাক্স আর পণ্যের ছবি দিন।",
      },
      button: { en: "See Daraz return rules", bn: "দারাজের রিটার্নের নিয়ম দেখুন" },
      do: { kind: "link", href: DARAZ_HELP },
      clock: "DARAZ_RETURN_14D",
    };

  if (!answer && step("fb-evidence") && val("has_receipt") !== "yes")
    return {
      stepId: "fb-evidence",
      title: { en: "First, find proof that you paid", bn: "আগে টাকা দেওয়ার প্রমাণ জোগাড় করুন" },
      detail: {
        en: "A screenshot of the payment message or app history is enough. Without it the complaint is weaker, but not over.",
        bn: "টাকা পাঠানোর মেসেজ বা অ্যাপের হিস্ট্রির স্ক্রিনশট হলেই চলবে। না থাকলে অভিযোগ দুর্বল হয়, তবে শেষ হয়ে যায় না।",
      },
      button: { en: "Add the payment proof", bn: "টাকা দেওয়ার প্রমাণ দিন" },
      do: { kind: "documents" },
      clock: "CRPA_S60_30D",
    };

  return {
    stepId: "dncrp",
    title: { en: "Complain to the consumer directorate", bn: "ভোক্তা অধিদপ্তরে অভিযোগ করুন" },
    detail: {
      en: "Copy this complaint and paste it on their website. Attach your screenshots there. You submit it yourself.",
      bn: "অভিযোগটি কপি করে ওদের ওয়েবসাইটে পেস্ট করুন। সঙ্গে স্ক্রিনশটগুলো দিন। জমা আপনি নিজে দেবেন।",
    },
    button: { en: "Copy the complaint", bn: "অভিযোগ কপি করুন" },
    do: { kind: "copy", target: "dncrp" },
    where: { label: { en: "Open the complaint website", bn: "অভিযোগের ওয়েবসাইট খুলুন" }, href: PORTAL },
    clock: "CRPA_S60_30D",
  };
}
