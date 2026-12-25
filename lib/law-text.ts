import type { Authority, Bi } from "./types";

/**
 * The corpus carries notes to a legal reviewer ("VERIFY …"). Readers get the text without them,
 * and one plain sign that this source still needs a lawyer's eye.
 */
const plain = (s: string) =>
  s.replace(/\s*\([^()]*\bVERIFY\b[^()]*\)/g, "")
    .replace(/(^|(?<=[.;]\s))[^.;]*\b(?:VERIFY|OUT_OF_SCOPE)\b.*?(?:\.(?=\s|$)|$)/g, "")
    .replace(/\s{2,}/g, " ").trim();

/** One line in everyday words for each source. It says no more than the source's own text does. */
const MEANING: Record<string, Bi> = {
  "CRPA-44": { en: "Selling something with a false advertisement is an offence: up to 1 year in jail, a fine of up to 2 lakh taka, or both.", bn: "মিথ্যা বিজ্ঞাপন দিয়ে কিছু বিক্রি করা অপরাধ। সাজা ১ বছর পর্যন্ত জেল, ২ লাখ টাকা পর্যন্ত জরিমানা, বা দুটোই।" },
  "CRPA-45": { en: "Taking money and not giving what was promised is an offence: up to 1 year in jail, a fine of up to 50,000 taka, or both.", bn: "টাকা নিয়ে কথামতো পণ্য বা সেবা না দেওয়া অপরাধ। সাজা ১ বছর পর্যন্ত জেল, ৫০ হাজার টাকা পর্যন্ত জরিমানা, বা দুটোই।" },
  "CRPA-53": { en: "It is about carelessness by someone who gives a service, when it costs you money or harms your health.", bn: "সেবাদাতার অবহেলায় আপনার টাকা, স্বাস্থ্য বা জীবনের ক্ষতি হলে, সেটা নিয়ে এই ধারা।" },
  "CRPA-60": { en: "Complain within 30 days of the problem. After that, the complaint is not accepted.", bn: "সমস্যা হওয়ার ৩০ দিনের মধ্যে অভিযোগ করতে হয়। তার পরে অভিযোগ নেওয়া হয় না।" },
  "CRPA-61": { en: "If the charge sheet is not submitted within 90 days of the complaint, the court cannot take the case.", bn: "অভিযোগের ৯০ দিনের মধ্যে আদালতে অভিযোগপত্র জমা না পড়লে ম্যাজিস্ট্রেট মামলাটা নিতে পারেন না।" },
  "CRPA-66": { en: "You can also ask a civil court for compensation. Get a lawyer’s help for that.", bn: "দেওয়ানি আদালতে ক্ষতিপূরণও চাওয়া যায়। এর জন্য আইনজীবীর সাহায্য নিন।" },
  "CRPA-76": { en: "The complaint has to be in writing. If the seller is fined, a part of the fine may go to you.", bn: "অভিযোগ লিখে দিতে হয়। বিক্রেতার জরিমানা হলে তার একটা অংশ আপনি পেতে পারেন।" },
  "DCOG-3.1.2": { en: "The seller has to say clearly how and by when the item will reach you.", bn: "পণ্য কীভাবে আর কত দিনে আসবে, বিক্রেতাকে পরিষ্কার করে বলতে হবে।" },
  "DCOG-3.1.7": { en: "Before taking your personal details, the shop has to ask you, and say why it needs them and where it keeps them.", bn: "আপনার ব্যক্তিগত তথ্য নেওয়ার আগে দোকানকে অনুমতি নিতে হবে। কেন নিচ্ছে আর কোথায় রাখবে, সেটাও বলতে হবে।" },
  "DCOG-BANGLA-TERMS": { en: "Terms, refunds and delivery should be explained in Bangla too.", bn: "শর্ত, টাকা ফেরত আর ডেলিভারির কথা বাংলায়ও লেখা থাকা উচিত।" },
  "DCOG-3.4.2": { en: "The shop should have someone who handles complaints, and settle them within 72 hours.", bn: "দোকানে অভিযোগ দেখার একজন থাকা উচিত, আর ৭২ ঘণ্টার মধ্যে অভিযোগ মেটানো উচিত।" },
  "DCOG-3.5.1": { en: "A refund should come back the way you paid, in about 10 days, at the seller’s cost.", bn: "যেভাবে টাকা দিয়েছিলেন, ফেরতও সেভাবেই আসা উচিত, প্রায় ১০ দিনের মধ্যে। খরচ বিক্রেতার।" },
  "DNCRP-FILE": { en: "Call 16121 for advice, or register online to complain. Keep proof of the order, the payment and the chat ready.", bn: "পরামর্শের জন্য ১৬১২১ নম্বরে ফোন করা যায়। অভিযোগ করতে অনলাইনে নিবন্ধন করতে হয়। অর্ডার, টাকা দেওয়া আর চ্যাটের প্রমাণ হাতে রাখুন।" },
  "DARAZ-RETURN": { en: "Wrong item? Ask for a return within 14 days of getting it. Do not use it, and keep the box. For some items the rule may not apply.", bn: "ভুল পণ্য এলে হাতে পাওয়ার ১৪ দিনের মধ্যে রিটার্ন চাইতে হয়। পণ্য ব্যবহার করবেন না, প্যাকেটসহ রাখুন। কিছু পণ্যে এই নিয়ম না-ও খাটতে পারে।" },
  "BB-PAYMENT": { en: "Problem with a payment? First tell bKash (16247), Nagad (16167) or your bank. If that does not help, tell Bangladesh Bank (16236).", bn: "টাকা দেওয়া নিয়ে সমস্যা হলে আগে বিকাশ (১৬২৪৭), নগদ (১৬১৬৭) বা আপনার ব্যাংককে জানান। কাজ না হলে বাংলাদেশ ব্যাংককে (১৬২৩৬)।" },
  "PDPA-2026": { en: "Your personal data can only be used after your clear yes, and you can take that yes back.", bn: "আপনার ব্যক্তিগত তথ্য ব্যবহার করতে আপনার স্পষ্ট অনুমতি লাগে। সেই অনুমতি ফিরিয়েও নেওয়া যায়।" },
};

/** Short names are written out. */
const named = (s: string) =>
  s.replace(/^DCOG 2021/, "Digital Commerce Operation Guidelines, 2021").replace(/^ডিসিওজি ২০২১/, "ডিজিটাল কমার্স পরিচালনা নির্দেশিকা, ২০২১");

export const lawName = (a: Authority): Bi => ({ en: named(a.title.en), bn: named(a.title.bn) });

export function lawText(a: Authority, lang: "bn" | "en") {
  const official = lang === "bn" && a.passageBn ? a.passageBn : a.passage;
  return {
    title: lawName(a)[lang],
    meaning: MEANING[a.id]?.[lang],
    passage: plain(official),
    section: plain(a.section),
    needsCheck: !!a.verifyRequired || /\bVERIFY\b/.test(`${a.passage} ${a.section} ${a.neighbours ?? ""}`),
  };
}
