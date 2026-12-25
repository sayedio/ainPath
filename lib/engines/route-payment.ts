/**
 * Payment-channel overlay steps (plan §11.2).
 */
import type { Bi, CaseRecord, FactKey, RouteStep } from "../types";

const ATT_PAY: Bi = {
  en: "Payment record (bKash / Nagad / card / COD slip)",
  bn: "পেমেন্টের রেকর্ড (বিকাশ / নগদ / কার্ড / ক্যাশ অন ডেলিভারি স্লিপ)",
};

export function paymentOverlaySteps(c: CaseRecord): RouteStep[] {
  const pay = c.paymentChannel ?? "UNKNOWN";
  const steps: RouteStep[] = [];
  const labelFor = (keys: FactKey[]): RouteStep["label"] =>
    keys.every((k) => c.facts.some((f) => f.key === k && f.value && f.status === "confirmed")) ? "source_confirmed" : "depends_on_disputed";

  if (pay === "CASH_ON_DELIVERY") {
    steps.push({
      id: "pay-cod",
      dependsOn: ["has_receipt"],
      kind: "evidence",
      label: labelFor(["has_receipt"]),
      title: { en: "Keep the courier slip and the box", bn: "কুরিয়ারের স্লিপ আর বাক্স রেখে দিন" },
      detail: {
        en: "You paid in cash, so a bank cannot return the money. Keep the courier slip, photos or video of opening the box, and the seller's contact.",
        bn: "নগদ টাকা দিয়েছেন, তাই ব্যাংক টাকা ফেরাতে পারবে না। কুরিয়ারের স্লিপ, বাক্স খোলার ছবি বা ভিডিও আর বিক্রেতার নম্বর রেখে দিন।",
      },
      attach: [ATT_PAY],
      authorityIds: ["DNCRP-FILE"],
    });
  }

  if (pay === "MFS_BKASH") {
    steps.push({
      id: "pay-bkash",
      dependsOn: ["has_receipt"],
      kind: "official",
      label: labelFor(["has_receipt"]),
      title: { en: "Tell bKash about the payment", bn: "টাকার কথা বিকাশকে জানান" },
      detail: {
        en: "Call bKash on 16247 and give the transaction ID (TxID). If they do not solve it, complain to Bangladesh Bank: 16236 or cms.bb.org.bd. Money sent by Send Money does not come back by itself, so call soon.",
        bn: "বিকাশের ১৬২৪৭ নম্বরে ফোন করে লেনদেনের নম্বর (TxID) দিন। সমাধান না হলে বাংলাদেশ ব্যাংকে জানান: ১৬২৩৬ বা cms.bb.org.bd। সেন্ড মানির টাকা নিজে থেকে ফেরত আসে না, তাই দেরি করবেন না।",
      },
      where: { label: { en: "Bangladesh Bank complaint page", bn: "বাংলাদেশ ব্যাংকের অভিযোগের পেজ" }, url: "https://cms.bb.org.bd" },
      attach: [ATT_PAY],
      authorityIds: ["BB-PAYMENT", "DNCRP-FILE"],
    });
  }

  if (pay === "MFS_NAGAD") {
    steps.push({
      id: "pay-nagad",
      dependsOn: ["has_receipt"],
      kind: "official",
      label: labelFor(["has_receipt"]),
      title: { en: "Tell Nagad about the payment", bn: "টাকার কথা নগদ অ্যাপের হেল্পলাইনে জানান" },
      detail: {
        en: "Call Nagad on 16167 and give the transaction ID (TxID). If they do not solve it, complain to Bangladesh Bank: 16236 or cms.bb.org.bd.",
        bn: "নগদের ১৬১৬৭ নম্বরে ফোন করে লেনদেনের নম্বর (TxID) দিন। সমাধান না হলে বাংলাদেশ ব্যাংকে জানান: ১৬২৩৬ বা cms.bb.org.bd।",
      },
      where: { label: { en: "Bangladesh Bank complaint page", bn: "বাংলাদেশ ব্যাংকের অভিযোগের পেজ" }, url: "https://cms.bb.org.bd" },
      attach: [ATT_PAY],
      authorityIds: ["BB-PAYMENT", "DNCRP-FILE"],
    });
  }

  if (pay === "MFS_ROCKET") {
    steps.push({
      id: "pay-rocket",
      dependsOn: ["has_receipt"],
      kind: "official",
      label: labelFor(["has_receipt"]),
      title: { en: "Tell Rocket about the payment", bn: "টাকার কথা রকেটকে জানান" },
      detail: {
        en: "Tell Dutch-Bangla Rocket support and give the transaction ID (TxID). If they do not solve it, complain to Bangladesh Bank: 16236 or cms.bb.org.bd.",
        bn: "ডাচ-বাংলা রকেটের সাপোর্টে লেনদেনের নম্বর (TxID) দিয়ে জানান। সমাধান না হলে বাংলাদেশ ব্যাংকে জানান: ১৬২৩৬ বা cms.bb.org.bd।",
      },
      where: { label: { en: "Bangladesh Bank complaint page", bn: "বাংলাদেশ ব্যাংকের অভিযোগের পেজ" }, url: "https://cms.bb.org.bd" },
      attach: [ATT_PAY],
      authorityIds: ["BB-PAYMENT"],
    });
  }

  if (pay === "CARD_DEBIT_CREDIT") {
    steps.push({
      id: "pay-card",
      dependsOn: ["has_receipt", "delivery_date"],
      kind: "official",
      label: labelFor(["has_receipt", "delivery_date"]),
      title: { en: "Ask your card's bank to take the money back", bn: "কার্ডের ব্যাংককে টাকা ফেরাতে বলুন" },
      detail: {
        en: "Call the bank that gave you the card and ask for a “chargeback” because the wrong item came. Give the order ID, photos of the item and the rejection. Ask today what their last date is.",
        bn: "যে ব্যাংকের কার্ড, সেখানে ফোন করে বলুন ভুল পণ্য এসেছে, “চার্জব্যাক” চাই। অর্ডার নম্বর, পণ্যের ছবি আর বাতিলের স্ক্রিনশট দিন। ওদের শেষ তারিখ কবে, আজই জেনে নিন।",
      },
      attach: [ATT_PAY],
      authorityIds: ["BB-PAYMENT", "DCOG-3.5.1"],
    });
  }

  if (pay === "PLATFORM_WALLET") {
    steps.push({
      id: "pay-wallet",
      dependsOn: ["has_receipt"],
      kind: "official",
      label: labelFor(["has_receipt"]),
      title: { en: "Gateway / wallet escrow ticket", bn: "গেটওয়ে / ওয়ালেট এসক্রো টিকিট" },
      detail: {
        en: "Open an escrow/hold ticket with the payment gateway (SSLCOMMERZ / aamarPay / platform wallet). Ask for any refund to come back the same way you paid.",
        bn: "পেমেন্ট গেটওয়েতে (SSLCOMMERZ / aamarPay / প্ল্যাটফর্ম ওয়ালেট) হোল্ড টিকিট খুলুন। যেভাবে টাকা দিয়েছেন সেভাবেই ফেরত চান।",
      },
      attach: [ATT_PAY],
      authorityIds: ["BB-PAYMENT", "DCOG-3.5.1"],
    });
  }

  if (c.channel === "facebook" && (pay === "MFS_BKASH" || pay === "MFS_NAGAD" || pay === "UNKNOWN")) {
    const receipt = c.facts.find((f) => f.key === "has_receipt")?.value;
    if (receipt !== "yes") {
      steps.push({
        id: "pay-fb-gap",
        dependsOn: ["has_receipt"],
        kind: "evidence",
        label: "needs_review",
        title: { en: "Save the page link and the full chat", bn: "পেজের লিংক আর পুরো চ্যাট রেখে দিন" },
        detail: {
          en: "A Facebook shop has no return portal. Collect the transaction ID, the page link and the full chat before you complain.",
          bn: "ফেসবুক শপের কোনো রিটার্ন পোর্টাল নেই। অভিযোগের আগে লেনদেনের আইডি, পেজের লিংক ও পুরো চ্যাট জোগাড় করুন।",
        },
        attach: [ATT_PAY],
        authorityIds: ["DNCRP-FILE"],
      });
    }
  }

  return steps;
}
