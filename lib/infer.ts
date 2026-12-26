/** Works out what kind of paper a text is, and where the buyer bought and paid, from plain words. */
import type { CaseRecord, Channel, EvidenceKind, PaymentChannel } from "./types";

const CHAT_LINE = /^\s*(?:\[[^\]]*\]\s*|\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}(?:\s?[AP]M)?\s+-\s+)?[^:：\d]{1,40}[:：]\s*\S/iu;
const TALK = /^\s*(?:\[[^\]]*\]\s*|[\d/,: APM-]+-\s+)?(?:seller|buyer|shop|admin|me|you|বিক্রেতা|ক্রেতা|আমি|দোকান|পেজ)\s*[:：]/iu;

/** Two or more "Name: words" lines from at least two people. */
export function looksLikeChat(text: string): boolean {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const said = lines.filter((l) => CHAT_LINE.test(l));
  const people = new Set(said.map((l) => l.replace(/^\s*(?:\[[^\]]*\]\s*|[\d/,: APM-]+-\s+)/iu, "").split(/[:：]/)[0].trim().toLowerCase()));
  return lines.some((l) => TALK.test(l)) ? said.length >= 2 : said.length >= 3 && people.size === 2 && said.length / lines.length > 0.7;
}

export function kindOfText(text: string): EvidenceKind {
  if (looksLikeChat(text)) return "chat";
  if (/(return|refund)[^\n]{0,40}(reject|declin|denied|not approved)|(reject|declin)[^\n]{0,40}(return|refund)|status:?\s*rejected|রিটার্ন[^\n]{0,30}বাতিল|প্রত্যাখ্যান/iu.test(text)) return "rejection";
  if (/trx\s?id|txn\s?id|transaction id|send money|cash out|you have (?:received|paid|sent)|payment (?:received|successful)|লেনদেন/iu.test(text)) return "receipt";
  if (/courier|delivered|delivery (?:record|slip|man)|consignment|পার্সেল|ডেলিভার(?:ড| হয়েছে)/iu.test(text)) return "delivery";
  if (/order (?:number|no|id|date|details|confirm)|invoice|অর্ডার (?:নম্বর|নং|কনফার্ম)|sold by/iu.test(text)) return "order";
  if (/terms (?:and|&) conditions|terms of (?:sale|service)|return policy|শর্তাবলি/iu.test(text)) return "terms";
  return "other";
}

const PAID: [PaymentChannel, RegExp][] = [
  ["CASH_ON_DELIVERY", /cash on delivery|\bcod\b|ক্যাশ অন ডেলিভারি/iu],
  ["MFS_BKASH", /bkash|বিকাশ/iu],
  // "নগদ" alone also means cash, so only the brand as it is written in apps counts.
  ["MFS_NAGAD", /\bnagad\b|নগদ (?:অ্যাপ|একাউন্ট|অ্যাকাউন্ট)/iu],
  ["MFS_ROCKET", /\brocket\b|রকেট/iu],
  ["CARD_DEBIT_CREDIT", /\b(?:visa|mastercard|amex)\b|(?:debit|credit) card|card ending|(?:ডেবিট|ক্রেডিট) কার্ড/iu],
];

const DARAZ = /daraz|দারাজ/iu;
const PAGE = /facebook|ফেসবুক|messenger|মেসেঞ্জার|whatsapp|\bfb\b|\bpage\b|পেজ/iu;
/** Only a marketplace has these on its screens, even where its name is not on the screenshot. */
const MARKET = /return request|return\/refund|order (?:number|no\b|id)|sold by/iu;

/**
 * Fills in the shop and the payment until the buyer answers them. The whole route depends on the shop,
 * so it is never guessed: when the papers do not say it, the buyer is asked.
 */
export function inferCase(c: CaseRecord): void {
  if (c.fixture) return;
  const words = (kinds?: EvidenceKind[]) =>
    c.evidence.filter((e) => e.kind !== "terms" && (!kinds || kinds.includes(e.kind)))
      .map((e) => [e.app ?? "", ...e.pages.map((p) => p.text)].join("\n")).join("\n");
  if (!c.answered?.includes("channel")) {
    const papers = words(["order", "rejection", "delivery", "receipt"]);
    const shop: Channel = DARAZ.test(c.story) ? "daraz" : PAGE.test(c.story) ? "facebook"
      : DARAZ.test(words()) ? "daraz" : PAGE.test(papers) ? "facebook"
        : PAGE.test(words(["chat", "other"])) && !MARKET.test(papers) ? "facebook" : "other";
    c.channel = shop;
  }
  if (!c.answered?.includes("payment")) {
    // A seller asking for bKash is not proof that the buyer paid that way, so the chat is left out.
    const found = [words(["receipt"]), words(["order", "delivery"]), c.story]
      .map((text) => PAID.find(([, re]) => re.test(text))?.[0]).find(Boolean);
    c.paymentChannel = found ?? "UNKNOWN";
  }
}
