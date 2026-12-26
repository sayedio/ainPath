import type {
  Bi,
  CaseRecord,
  Fact,
  FactKey,
  Position,
  Question,
  Roadmap,
  RouteStep,
} from "./types";
import { readChat, type ChatReading } from "./chat";
import { enDays, toBnDigits } from "./bn-format";
import { isCalendarDate, normForMatch } from "./text";
import { addDaysIso, buildDeadlineClocks, caseNow, daysBetween, legacyDeadlineFromClocks, todayIso } from "./engines/deadline";
import { paymentOverlaySteps } from "./engines/route-payment";
import { closedStep, stageOf, storeStep } from "./stage";

export { addDaysIso, daysBetween, todayIso };

export const fact = (c: CaseRecord, k: FactKey): Fact | undefined => c.facts.find((f) => f.key === k);
export const val = (c: CaseRecord, k: FactKey): string => fact(c, k)?.value ?? "";

export function sameItem(a: string, b: string): boolean {
  const t = (s: string) =>
    new Set(
      normForMatch(s)
        .replace(/[—–\-_,.()]/g, " ")
        .split(" ")
        .filter(Boolean)
    );
  const A = t(a);
  const B = t(b);
  if (!A.size || !B.size) return false;
  return [...A].every((x) => B.has(x)) && [...B].every((x) => A.has(x));
}

type L = "source_confirmed" | "depends_on_disputed";
function labelFor(c: CaseRecord, keys: FactKey[]): L {
  return keys.every((k) => fact(c, k)?.status === "confirmed" && fact(c, k)?.value) ? "source_confirmed" : "depends_on_disputed";
}

const ATT = {
  order: { en: "Order confirmation (screenshot or PDF)", bn: "অর্ডার কনফার্মেশন (স্ক্রিনশট বা পিডিএফ)" },
  delivery: { en: "Photos of the delivered box and item; courier record", bn: "পাওয়া বক্স ও পণ্যের ছবি; কুরিয়ারের রেকর্ড" },
  reject: { en: "The rejection message from the platform or seller", bn: "প্ল্যাটফর্ম বা বিক্রেতার বাতিলের বার্তা" },
  chat: { en: "The full chat with timestamps (not just one reply)", bn: "সময়সহ পুরো চ্যাট (শুধু একটি উত্তর নয়)" },
  pay: { en: "Payment record (bKash / Nagad / card / COD slip)", bn: "পেমেন্টের রেকর্ড (বিকাশ / নগদ / কার্ড / ক্যাশ অন ডেলিভারি স্লিপ)" },
  terms: { en: "The seller's Terms of Sale", bn: "বিক্রেতার বিক্রয়ের শর্তাবলি" },
};

export function buildRoadmap(c: CaseRecord, now = caseNow(c), clocks = buildDeadlineClocks(c, now)): Roadmap {
  const dl = legacyDeadlineFromClocks(clocks);
  const steps: RouteStep[] = [];
  const chat = val(c, "chat_context");
  const prior = val(c, "prior_action");
  const reason = val(c, "rejection_reason");
  const ordered = val(c, "item_ordered");
  const received = val(c, "item_received");
  const mismatch = ordered && received ? !sameItem(ordered, received) : null;

  if (c.channel === "other") {
    return {
      routeId: "out_of_scope",
      headline: {
        en: "AinPath cannot show a path for this kind of case yet.",
        bn: "আইনপথ এখনো এ ধরনের কেসের পথ দেখাতে পারে না।",
      },
      clocks,
      deadline: dl,
      steps: [
        {
          id: "oos-review",
          dependsOn: [],
          kind: "review",
          label: "needs_review",
          title: { en: "Ask a volunteer or a lawyer", bn: "স্বেচ্ছাসেবক বা আইনজীবীর সাহায্য নিন" },
          detail: {
            en: "AinPath currently focuses on wrong-item deliveries from online marketplaces and Facebook shops. Use the case summary to explain your situation to a consumer-rights volunteer or lawyer.",
            bn: "আইনপথ এখন প্রধানত অনলাইন মার্কেটপ্লেস ও ফেসবুক শপের ভুল পণ্য ডেলিভারি নিয়ে কাজ করে। আপনার অবস্থা বোঝাতে কেস সারসংক্ষেপটি কোনো ভোক্তা-অধিকার স্বেচ্ছাসেবক বা আইনজীবীকে দেখান।",
          },
          where: { label: { en: "DNCRP hotline 16121", bn: "ডিএনসিআরপি হটলাইন ১৬১২১" }, url: "https://www.dncrp.com/" },
          attach: [ATT.order, ATT.pay, ATT.chat],
          authorityIds: ["DNCRP-FILE"],
        },
      ],
    };
  }

  // 1. compare identifiers (both channels)
  steps.push({
    id: "compare-ids",
    dependsOn: ["item_ordered", "item_received"],
    kind: "evidence",
    label: mismatch === false ? "needs_review" : labelFor(c, ["item_ordered", "item_received"]),
    title: { en: "Compare what you ordered with what arrived", bn: "যা অর্ডার করেছিলেন আর যা এসেছে তা মিলিয়ে দেখুন" },
    detail:
      mismatch === false
        ? {
            en: "The order and the delivered item look like the same product in your records. Check the model name on the box and the order page before going further.",
            bn: "আপনার রেকর্ডে অর্ডার ও পাওয়া পণ্য একই মনে হচ্ছে। এগোনোর আগে বক্সের মডেল নাম ও অর্ডার পেজ মিলিয়ে নিন।",
          }
        : {
            en: `Order records say "${ordered || "—"}"; the delivery record says "${received || "—"}". Keep both identifiers side by side.`,
            bn: `অর্ডারে লেখা "${ordered || "—"}"; ডেলিভারি রেকর্ডে "${received || "—"}"। দুটি নাম পাশাপাশি রাখুন।`,
          },
    attach: [ATT.order, ATT.delivery],
    authorityIds: [],
  });

  if (c.channel === "daraz") {
    const dd = fact(c, "delivery_date");
    const windowEnd = dd?.value && isCalendarDate(dd.value) ? addDaysIso(dd.value, 14) : "";
    const left = windowEnd ? daysBetween(todayIso(now), windowEnd) : null;
    const winNote: Bi | undefined =
      dd?.status === "confirmed" && left !== null
        ? left >= 0
          ? { en: `Many marketplaces publish a 14-day return window from delivery: about ${enDays(left)} left. Check your order page for the exact period.`, bn: `অনেক মার্কেটপ্লেসে ডেলিভারি থেকে ১৪ দিনের রিটার্ন সময়সীমা থাকে: প্রায় ${toBnDigits(left)} দিন বাকি। সঠিক সময় অর্ডার পেজে দেখুন।` }
          : { en: `The published 14-day window ended about ${enDays(-left)} ago. Say so honestly; the platform may still review, and the order page shows what applies.`, bn: `প্রকাশিত ১৪ দিনের সময়সীমা প্রায় ${toBnDigits(-left)} দিন আগে শেষ হয়েছে। অর্ডার পেজে কী প্রযোজ্য তা দেখুন; প্ল্যাটফর্ম তবুও পর্যালোচনা করতে পারে।` }
        : { en: "Many marketplaces publish a 14-day window from delivery; confirm your delivery date to see where you stand.", bn: "অনেক মার্কেটপ্লেস ডেলিভারি থেকে ১৪ দিনের সময়সীমা প্রকাশ করে; আপনি কোথায় আছেন দেখতে ডেলিভারির তারিখ নিশ্চিত করুন।" };

    if (prior === "none" || prior === "") {
      steps.push({
        id: "daraz-return",
        dependsOn: ["prior_action", "delivery_date"],
        kind: "official",
        label: labelFor(c, ["prior_action", "delivery_date"]),
        title: { en: "Open a return request on the marketplace", bn: "মার্কেটপ্লেসে রিটার্নের অনুরোধ করুন" },
        detail: {
          en: "In the marketplace app or site: My Orders → Return/Refund → choose “I received the wrong item”. Add photos of the box label and the item.",
          bn: "মার্কেটপ্লেস অ্যাপ বা সাইটে: My Orders → Return/Refund → “I received the wrong item” বেছে নিন। বক্সের লেবেল ও পণ্যের ছবি যোগ করুন।",
        },
        where: { label: { en: "Marketplace returns help", bn: "মার্কেটপ্লেস রিটার্ন সহায়তা" }, url: "https://pages.daraz.com.bd/wow/i/bd/help-pages/return-policy" },
        attach: [ATT.order, ATT.delivery],
        caveat: winNote,
        authorityIds: ["DARAZ-RETURN"],
      });
    } else if (prior === "platform_return_rejected" || prior === "platform_return_pending") {
      const subReason = reason === "substitute_approved";
      if (subReason && chat === "address_confirmation") {
        steps.push({
          id: "daraz-followup",
          dependsOn: ["prior_action", "rejection_reason", "chat_context"],
          kind: "official",
          label: labelFor(c, ["prior_action", "rejection_reason", "chat_context"]),
          title: { en: "Send the chat to customer care and ask again", bn: "চ্যাটসহ কাস্টমার কেয়ারকে আবার জানান" },
          detail: {
            en: "The rejection says you approved a substitute, but the message you replied to asked you to confirm an address. Quote the timestamped lines and ask for the rejection to be reviewed against them.",
            bn: "বাতিলের কারণে বলা হয়েছে আপনি বিকল্প মেনেছেন, কিন্তু আপনি যে বার্তার উত্তর দিয়েছেন সেটি ঠিকানা নিশ্চিত করতে বলেছিল। সময়সহ লাইনগুলো উদ্ধৃত করে পর্যালোচনার অনুরোধ করুন।",
          },
          where: { label: { en: "Platform customer care (in-app chat)", bn: "প্ল্যাটফর্ম কাস্টমার কেয়ার (অ্যাপে চ্যাট)" }, url: "https://pages.daraz.com.bd/wow/i/bd/help-pages/return-policy" },
          attach: [ATT.reject, ATT.chat, ATT.order, ATT.delivery],
          caveat: winNote,
          authorityIds: ["DARAZ-RETURN"],
        });
      } else if (subReason && chat === "substitution_approval") {
        steps.push({
          id: "daraz-followup",
          dependsOn: ["prior_action", "rejection_reason", "chat_context"],
          kind: "review",
          label: "needs_review",
          title: { en: "The chat may show you agreed. Check it before you go further", bn: "চ্যাটে মনে হচ্ছে আপনি রাজি ছিলেন। এগোনোর আগে মিলিয়ে দেখুন" },
          detail: {
            en: "Your reply came right after an offer of a different item, so their reason may be right. Check whether the offer named the model and the price. Do not write that you never agreed.",
            bn: "অন্য পণ্যের প্রস্তাবের ঠিক পরেই আপনি উত্তর দিয়েছেন, তাই ওদের কারণটি ঠিক হতে পারে। প্রস্তাবে মডেল আর দাম পরিষ্কার লেখা ছিল কি না দেখুন। “কখনো রাজি হইনি” লিখবেন না।",
          },
          where: { label: { en: "Consumer-rights volunteer or lawyer", bn: "ভোক্তা-অধিকার স্বেচ্ছাসেবক বা আইনজীবী" } },
          attach: [ATT.chat, ATT.reject, ATT.order],
          caveat: { en: "Agreement to a substitute can change the outcome. The full message history matters.", bn: "বিকল্পে সম্মতি ফলাফল বদলাতে পারে। পুরো বার্তা-ইতিহাস গুরুত্বপূর্ণ।" },
          authorityIds: ["CRPA-45"],
        });
      } else if (subReason) {
        steps.push({
          id: "daraz-followup",
          dependsOn: ["prior_action", "rejection_reason", "chat_context"],
          kind: "evidence",
          label: "depends_on_disputed",
          title: { en: "Get the full chat before you answer the rejection", bn: "বাতিলের জবাব দেওয়ার আগে পুরো চ্যাট জোগাড় করুন" },
          detail: {
            en: "We can't tell what your reply was answering. Export the complete chat with timestamps and ask the seller for the underlying order details.",
            bn: "আপনার উত্তর কীসের জবাবে ছিল তা বোঝা যাচ্ছে না। সময়সহ পুরো চ্যাট এক্সপোর্ট করুন এবং বিক্রেতার কাছে অর্ডারের মূল তথ্য চান।",
          },
          attach: [ATT.chat, ATT.order],
          authorityIds: [],
        });
      } else {
        steps.push({
          id: "daraz-followup",
          dependsOn: ["prior_action", "rejection_reason"],
          kind: "official",
          label: labelFor(c, ["prior_action", "rejection_reason"]),
          title: { en: "Answer the rejection with your proof", bn: "প্রমাণসহ বাতিলের জবাব দিন" },
          detail: {
            en: "Compare the stated reason with your order and delivery records, then answer that specific reason through platform customer care.",
            bn: "উল্লেখিত কারণ আপনার অর্ডার ও ডেলিভারি রেকর্ডের সঙ্গে মিলিয়ে নিন, তারপর সেই নির্দিষ্ট কারণের জবাব কাস্টমার কেয়ারের মাধ্যমে দিন।",
          },
          where: { label: { en: "Platform customer care", bn: "প্ল্যাটফর্ম কাস্টমার কেয়ার" }, url: "https://pages.daraz.com.bd/wow/i/bd/help-pages/return-policy" },
          attach: [ATT.reject, ATT.order, ATT.delivery],
          caveat: winNote,
          authorityIds: ["DARAZ-RETURN"],
        });
      }
    } else {
      steps.push({
        id: "daraz-seller",
        dependsOn: ["prior_action"],
        kind: "info",
        label: labelFor(c, ["prior_action"]),
        title: { en: "Tell the marketplace first", bn: "আগে মার্কেটপ্লেসে জানান" },
        detail: { en: "You contacted the seller. Also open a return request on the marketplace so the platform has the case on record.", bn: "আপনি বিক্রেতার সঙ্গে যোগাযোগ করেছেন। প্ল্যাটফর্মে রেকর্ডের জন্য মার্কেটপ্লেসেও রিটার্নের অনুরোধ করুন।" },
        where: { label: { en: "Marketplace returns help", bn: "মার্কেটপ্লেস রিটার্ন সহায়তা" }, url: "https://pages.daraz.com.bd/wow/i/bd/help-pages/return-policy" },
        attach: [ATT.order, ATT.delivery, ATT.chat],
        caveat: winNote,
        authorityIds: ["DARAZ-RETURN"],
      });
    }
  } else {
    // facebook
    const receipt = val(c, "has_receipt");
    steps.push(
      receipt === "yes"
        ? {
            id: "fb-evidence",
            dependsOn: ["has_receipt"],
            kind: "evidence",
            label: labelFor(c, ["has_receipt"]),
            title: { en: "Put your proof of purchase in one folder", bn: "ক্রয়ের প্রমাণ এক জায়গায় রাখুন" },
            detail: { en: "Collect the payment record, the page's order message and the chat. These are what the Directorate's guide asks for.", bn: "পেমেন্টের রেকর্ড, পেজের অর্ডার বার্তা ও চ্যাট এক করুন। অধিদপ্তরের নির্দেশিকায় এগুলোই চাওয়া হয়।" },
            attach: [ATT.pay, ATT.order, ATT.chat],
            authorityIds: ["DNCRP-FILE"],
          }
        : {
            id: "fb-evidence",
            dependsOn: ["has_receipt"],
            kind: "evidence",
            label: labelFor(c, ["has_receipt"]),
            title: { en: "First, find proof that you paid", bn: "আগে টাকা দেওয়ার প্রমাণ জোগাড় করুন" },
            detail: { en: "You have no receipt. Get your bKash/Nagad/bank statement entry for the payment, and screenshots of the page's order message. Ask the page in writing for an invoice and keep their reply.", bn: "আপনার রসিদ নেই। পেমেন্টের বিকাশ/নগদ/ব্যাংক স্টেটমেন্ট এন্ট্রি এবং পেজের অর্ডার বার্তার স্ক্রিনশট জোগাড় করুন। পেজের কাছে লিখিতভাবে ইনভয়েস চান এবং উত্তর রেখে দিন।" },
            attach: [ATT.pay, ATT.chat],
            caveat: { en: "Missing proof weakens a complaint but doesn't end it. Payment records and chat can stand in.", bn: "প্রমাণ না থাকলে অভিযোগ দুর্বল হয়, শেষ হয় না। পেমেন্ট রেকর্ড ও চ্যাট বিকল্প হতে পারে।" },
            authorityIds: ["DNCRP-FILE"],
          }
    );
    if (chat === "substitution_approval") {
      steps.push({
        id: "fb-chat-review",
        dependsOn: ["chat_context"],
        kind: "review",
        label: "needs_review",
        title: { en: "Check the other offer before you complain", bn: "অভিযোগের আগে অন্য পণ্যের প্রস্তাবটি মিলিয়ে দেখুন" },
        detail: { en: "The chat shows a reply after a substitute was offered. A complaint that says you never agreed would be contradicted by it. Frame it around what was offered and shown.", bn: "বিকল্প প্রস্তাবের পরে আপনার উত্তর চ্যাটে আছে। রাজি হননি বললে চ্যাট তার বিপরীত দেখাবে। কী প্রস্তাব ও দেখানো হয়েছিল তার ভিত্তিতে বলুন।" },
        attach: [ATT.chat],
        authorityIds: ["CRPA-45"],
      });
    }
  }

  // What the shop answered to the letter, once the buyer confirmed it in the case chat
  const answered = storeStep(c);
  if (answered) steps.push(answered);

  // Payment-channel overlays (bKash / Nagad / Card / COD / wallet)
  steps.push(...paymentOverlaySteps(c));

  // DNCRP step (both channels)
  const fbMain = c.channel === "facebook";
  steps.push({
    id: "dncrp",
    dependsOn: ["delivery_date", "delivery_date_alt", "has_receipt"],
    kind: "official",
    label: dl.state === "computed" ? "source_confirmed" : "depends_on_disputed",
    title: fbMain
      ? { en: "Complain to the consumer directorate (DNCRP)", bn: "ভোক্তা অধিদপ্তরে অভিযোগ করুন" }
      : { en: "Complain to the consumer directorate (DNCRP)", bn: "ভোক্তা অধিদপ্তরে অভিযোগ করুন" },
    detail: {
      en: "Complain in writing on their website. Write who the seller is and what happened, and attach your proof. You can call 16121 for advice. AinPath writes the draft. You submit it yourself.",
      bn: "ওদের ওয়েবসাইটে লিখিত অভিযোগ দিন। বিক্রেতা কে আর কী হয়েছে লিখুন, সঙ্গে প্রমাণ দিন। পরামর্শের জন্য ১৬১২১-এ ফোন করতে পারেন। খসড়া আইনপথ লিখে দেয়, জমা আপনি নিজে দেবেন।",
    },
    where: { label: { en: "DNCRP — dncrp.com", bn: "ভোক্তা অধিদপ্তর: dncrp.com" }, url: "https://www.dncrp.com/" },
    attach: [ATT.order, ATT.pay, ATT.chat, ATT.delivery],
    caveat: dl.note,
    authorityIds: ["DNCRP-FILE", "CRPA-60", "CRPA-45"],
  });

  if (stageOf(c) === "closed") {
    // Steps the buyer never needed are left out, so the path ends where the case ended.
    const reached = stageOf({ ...c, facts: c.facts.filter((f) => f.key !== "outcome") });
    const filed = c.filings?.some((f) => f.target === "dncrp");
    const kept = steps.filter((s) => s.id === "dncrp" ? filed : !(s.id.startsWith("pay-") && reached === "store"));
    return {
      routeId: c.channel === "daraz" ? "daraz_wrong_item" : "facebook_wrong_item",
      headline: closedStep.title,
      steps: [...kept, closedStep],
      clocks,
      deadline: dl,
    };
  }

  const headline: Bi = answered && stageOf(c) !== "store"
    ? { en: "The shop did not fix it. The path goes on from here.", bn: "দোকান সমাধান দেয়নি। পথ এখান থেকে এগোবে।" }
    :
    c.channel === "daraz"
      ? prior === "platform_return_rejected"
        ? { en: "Your marketplace return was rejected. Here is the next step your evidence supports.", bn: "আপনার মার্কেটপ্লেস রিটার্ন বাতিল হয়েছে। আপনার প্রমাণ অনুযায়ী পরবর্তী ধাপ এখানে।" }
        : { en: "Start with the marketplace return route, then DNCRP if needed.", bn: "প্রথমে মার্কেটপ্লেসের রিটার্ন পথ, দরকার হলে ডিএনসিআরপি।" }
      : { en: "This is a Facebook shop purchase: the route is the DNCRP complaint, once your proof is in order.", bn: "এটি ফেসবুক শপের কেনাকাটা: প্রমাণ গুছিয়ে ডিএনসিআরপি-তে অভিযোগই পথ।" };

  return {
    routeId: c.channel === "daraz" ? "daraz_wrong_item" : "facebook_wrong_item",
    headline,
    steps,
    clocks,
    deadline: dl,
  };
}

/** The chat that matters: the one where the buyer's reply can be tied to a question. */
export function caseChat(c: Pick<CaseRecord, "evidence" | "facts">): (ChatReading & { evidenceId: string }) | null {
  const seller = c.facts.find((f) => f.key === "seller")?.value;
  const chats = c.evidence.filter((e) => e.kind === "chat")
    .map((e) => ({ evidenceId: e.id, ...readChat(e.pages.map((p) => p.text).join("\n"), seller) }));
  return chats.find((r) => r.reply !== undefined) ?? chats.find((r) => r.turns.length) ?? chats[0] ?? null;
}

/** The question and the reply, word for word. Pictures have no names in them, so the two sides get one. */
export function chatExcerpt(c: CaseRecord, buyer: string, seller: string): string {
  const chat = caseChat(c);
  if (!chat) return "";
  const line = (i: number) => {
    const t = chat.turns[i];
    const who = t.who === "Buyer" ? buyer : t.who === "Seller" ? seller : t.who;
    return `${t.time ? `[${t.time}] ` : ""}${who}: ${t.text}`;
  };
  if (chat.reply !== undefined) return [chat.ask, chat.reply].filter((i): i is number => i !== undefined).map(line).join("\n");
  return chat.turns.slice(0, 2).map((_, i) => line(i)).join("\n");
}

export function buildPositions(c: CaseRecord): Position[] {
  const chat = val(c, "chat_context");
  const ex: Bi = { en: chatExcerpt(c, "You", "Seller"), bn: chatExcerpt(c, "আপনি", "বিক্রেতা") };
  const ordered = val(c, "item_ordered");
  const received = val(c, "item_received");
  const support: Bi[] = [];
  if (ordered && received) support.push({
    en: "Ordered: " + ordered + ". Received: " + received + ".",
    bn: "অর্ডার করা হয়েছিল " + ordered + ", এসেছে " + received + "।",
  });
  const chatSupport = ex.en ? [ex] : [];
  const hasRejection = c.evidence.some((e) => e.kind === "rejection" && e.pages.some((p) => p.text.trim()));
  const sellerClaim: Bi = {
    en: "The seller may say that the buyer agreed to a different item.",
    bn: "বিক্রেতা বলতে পারে, ক্রেতা অন্য পণ্যে রাজি হয়েছিলেন।",
  };

  if (chat === "substitution_approval") {
    return [
      {
        side: "buyer",
        claim: { en: "I did not knowingly agree to a different model.", bn: "আমি জেনেশুনে অন্য মডেলে রাজি হইনি।" },
        support,
        missing: [
          { en: "Did the offer clearly name the model, and any difference in price or warranty?", bn: "প্রস্তাবে মডেলের নাম আর দাম বা ওয়ারেন্টির পার্থক্য পরিষ্কার বলা ছিল কি?" },
          { en: "What was said by phone or in other chats?", bn: "ফোনে বা অন্য চ্যাটে কী বলা হয়েছিল?" },
        ],
        authorityIds: ["CRPA-45"],
      },
      {
        side: "seller",
        claim: { en: "The buyer said yes when another item was offered.", bn: "অন্য পণ্যের প্রস্তাবে ক্রেতা “হ্যাঁ” বলেছেন।" },
        support: chatSupport,
        missing: [{ en: "Proof that the buyer knew which model would be sent.", bn: "কোন মডেল যাবে, ক্রেতা তা জানতেন, এমন প্রমাণ।" }],
        authorityIds: ["CRPA-45"],
      },
    ];
  }
  if (chat === "address_confirmation") {
    return [
      {
        side: "buyer",
        claim: { en: "My “yes” was about my delivery address. In this chat I did not agree to another item.", bn: "আমার “হ্যাঁ” ছিল ডেলিভারির ঠিকানার উত্তর। এই চ্যাটে আমি অন্য পণ্যে রাজি হইনি।" },
        support: [...support, ...chatSupport],
        missing: [{ en: "Did any other message offer the model that came?", bn: "যে মডেল এসেছে, অন্য কোনো মেসেজে সেটার প্রস্তাব ছিল কি?" }],
        authorityIds: ["CRPA-45"],
      },
      {
        side: "seller",
        claim: sellerClaim,
        support: hasRejection && val(c, "rejection_reason") === "substitute_approved" ? [{ en: "The rejection message gives “buyer agreed to another item” as the reason.", bn: "বাতিলের মেসেজে কারণ লেখা আছে, ক্রেতা অন্য পণ্যে রাজি ছিলেন।" }] : [],
        missing: [{ en: "A message that offers the other item, and the buyer’s reply to it.", bn: "অন্য পণ্যের প্রস্তাবের মেসেজ, আর তাতে ক্রেতার উত্তর।" }],
        authorityIds: ["CRPA-45"],
      },
    ];
  }
  return [
    {
      side: "buyer",
      claim: { en: "I ordered one model and received another.", bn: "আমি এক মডেল অর্ডার করেছি, অন্যটি পেয়েছি।" },
      support,
      missing: [{ en: "The full chat, to see what was agreed.", bn: "পুরো চ্যাট, কী কথা হয়েছিল দেখার জন্য।" }],
      authorityIds: ["CRPA-45"],
    },
    {
      side: "seller",
      claim: sellerClaim,
      support: [],
      missing: [{ en: "The surrounding messages, with timestamps.", bn: "সময়সহ আশেপাশের বার্তাগুলো।" }],
      authorityIds: ["CRPA-45"],
    },
  ];
}

export function buildQuestions(c: CaseRecord): Question[] {
  const route: FactKey[] =
    c.channel === "daraz"
      ? ["item_ordered", "item_received", "prior_action", "rejection_reason", "chat_context", "delivery_date"]
      : c.channel === "facebook"
        ? ["item_ordered", "item_received", "has_receipt", "chat_context", "delivery_date"]
        : [];
  const rest: FactKey[] = ["seller", "order_date", "delivery_estimate_in_order", "has_receipt", "prior_action", "rejection_reason"];
  const qs: Question[] = route.map((key) => ({ key, affectsRoute: true }));
  for (const key of rest) if (!route.includes(key)) qs.push({ key, affectsRoute: false });
  if (fact(c, "delivery_date_alt")) qs.splice(qs.findIndex((q) => q.key === "delivery_date") + 1, 0, { key: "delivery_date_alt", affectsRoute: true });
  return qs;
}
