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
      title: { en: "COD: keep courier & unboxing proof", bn: "সিওডি: কুরিয়ার ও আনবক্সিং প্রমাণ রাখুন" },
      detail: {
        en: "No bank chargeback exists for cash on delivery. Keep airway bill, unboxing photos/video, and seller contact for marketplace or DNCRP routes.",
        bn: "ক্যাশ অন ডেলিভারিতে ব্যাংক চার্জব্যাক নেই। এয়ারওয়ে বিল, আনবক্সিং ছবি/ভিডিও ও বিক্রেতার যোগাযোগ রাখুন।",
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
      title: { en: "bKash dispute: 16247 → BB CIPC 16236", bn: "বিকাশ বিরোধ: ১৬২৪৭ → বিবি সিআইপিসি ১৬২৩৬" },
      detail: {
        en: "For merchant or P2P Send Money: report the TxID to bKash 16247 immediately. If unresolved, escalate to Bangladesh Bank CIPC 16236 / cms.bb.org.bd / bb.cipc@bb.org.bd, then parallel DNCRP. P2P has no automatic chargeback — speed matters.",
        bn: "মার্চেন্ট বা পি২পি সেন্ড মানি: TxID সাথে সাথে বিকাশ ১৬২৪৭-এ জানান। অমীমাংসিত হলে বিবি সিআইপিসি ১৬২৩৬ / cms.bb.org.bd, তারপর সমান্তরাল ডিএনসিআরপি। পি২পিতে স্বয়ংক্রিয় চার্জব্যাক নেই।",
      },
      where: { label: { en: "BB CIPC", bn: "বিবি সিআইপিসি" }, url: "https://cms.bb.org.bd" },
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
      title: { en: "Nagad dispute: 16167 → BB CIPC 16236", bn: "নগদ বিরোধ: ১৬১৬৭ → বিবি সিআইপিসি ১৬২৩৬" },
      detail: {
        en: "Report TxID to Nagad 16167; escalate unresolved tickets to BB CIPC 16236, then DNCRP in parallel.",
        bn: "TxID নগদ ১৬১৬৭-এ জানান; অমীমাংসিত টিকিট বিবি সিআইপিসি ১৬২৩৬, তারপর ডিএনসিআরপি।",
      },
      where: { label: { en: "BB CIPC", bn: "বিবি সিআইপিসি" }, url: "https://cms.bb.org.bd" },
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
      title: { en: "Rocket dispute → BB CIPC 16236", bn: "রকেট বিরোধ → বিবি সিআইপিসি ১৬২৩৬" },
      detail: {
        en: "Log the dispute with Dutch-Bangla Rocket support using the TxID, then escalate to BB CIPC 16236 if unresolved.",
        bn: "TxID দিয়ে ডাচ-বাংলা রকেট সাপোর্টে লগ করুন; অমীমাংসিত হলে বিবি সিআইপিসি ১৬২৩৬।",
      },
      where: { label: { en: "BB CIPC", bn: "বিবি সিআইপিসি" }, url: "https://cms.bb.org.bd" },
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
      title: { en: "Issuing-bank card chargeback", bn: "ইস্যুয়িং ব্যাংক কার্ড চার্জব্যাক" },
      detail: {
        en: "File a chargeback with your issuing bank (Goods Not as Described / Incorrect Item). Attach order ID, promised specs, photo of received item, and rejection screenshot. Ask the bank for its dispute deadline today.",
        bn: "ইস্যুয়িং ব্যাংকে চার্জব্যাক দাখিল করুন (বর্ণিত পণ্য নয় / ভুল পণ্য)। অর্ডার আইডি, প্রতিশ্রুত স্পেক, পাওয়া পণ্যের ছবি ও বাতিলের স্ক্রিনশট যোগ করুন। ব্যাংকের অভিযোগের শেষ তারিখ আজই জেনে নিন।",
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
        title: { en: "Facebook purchase: fill payment proof gap", bn: "ফেসবুক কেনাকাটা: পেমেন্ট প্রমাণের ঘাটতি পূরণ" },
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
