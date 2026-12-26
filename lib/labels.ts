/** Plain-language names for stored codes. Users never see the codes themselves. */
import { lawName } from "./law-text";
import { formatDateDisplay } from "./bn-format";
import { isCalendarDate } from "./text";
import type { Authority, Bi, EvidenceKind, EvidenceMatch, Lang } from "./types";

export const FACT_LABEL: Record<string, Bi> = {
  item_ordered: { en: "Item ordered", bn: "অর্ডার করা পণ্য" },
  item_received: { en: "Item received", bn: "পাওয়া পণ্য" },
  seller: { en: "Seller", bn: "বিক্রেতা" },
  order_date: { en: "Order date", bn: "অর্ডারের তারিখ" },
  delivery_date: { en: "Delivery date", bn: "ডেলিভারির তারিখ" },
  delivery_date_alt: { en: "Other delivery date on record", bn: "রেকর্ডে থাকা অন্য ডেলিভারির তারিখ" },
  rejection_reason: { en: "Reason given for rejection", bn: "বাতিলের কারণ" },
  prior_action: { en: "Action already taken", bn: "ইতিমধ্যে নেওয়া পদক্ষেপ" },
  has_receipt: { en: "Proof of purchase", bn: "কেনার প্রমাণ" },
  chat_context: { en: "What the chat reply answered", bn: "চ্যাটের উত্তরটি কীসের জবাবে" },
  delivery_estimate_in_order: { en: "Delivery estimate in the order", bn: "অর্ডারে ডেলিভারির আনুমানিক সময়" },
  store_reply: { en: "The shop's latest answer", bn: "দোকানের সর্বশেষ উত্তর" },
  payment_reply: { en: "Answer from the bank or payment company", bn: "ব্যাংক বা পেমেন্ট কোম্পানির উত্তর" },
  outcome: { en: "How it ended", bn: "শেষে কী হলো" },
  payment_channel: { en: "How you paid", bn: "কীভাবে টাকা দিয়েছেন" },
};

export const VALUE_LABEL: Record<string, Bi> = {
  substitute_approved: { en: "Customer approved a substitute", bn: "ক্রেতা অন্য পণ্যে রাজি হয়েছেন" },
  item_as_described: { en: "Item matches the description", bn: "পণ্য বর্ণনার সঙ্গে মেলে" },
  outside_window: { en: "Return period is over", bn: "রিটার্নের সময় শেষ" },
  other: { en: "Another reason", bn: "অন্য কারণ" },
  none: { en: "None", bn: "নেই" },
  platform_return_rejected: { en: "Return asked for, and rejected", bn: "রিটার্ন চেয়েছি, বাতিল হয়েছে" },
  platform_return_pending: { en: "Return asked for, no answer yet", bn: "রিটার্ন চেয়েছি, উত্তর আসেনি" },
  seller_contacted: { en: "Seller contacted", bn: "বিক্রেতাকে জানিয়েছি" },
  yes: { en: "Yes", bn: "আছে" },
  no: { en: "No", bn: "নেই" },
  address_confirmation: { en: "A request to confirm the delivery address", bn: "ঠিকানা নিশ্চিত করার প্রশ্ন" },
  substitution_approval: { en: "An offer of a different item", bn: "অন্য পণ্য দেওয়ার প্রস্তাব" },
  admitted: { en: "They admit the wrong item", bn: "ভুল পণ্য দেওয়ার কথা মেনেছে" },
  refund: { en: "They offer the money back", bn: "টাকা ফেরত দেবে বলছে" },
  exchange: { en: "They offer the right item", bn: "সঠিক পণ্য দেবে বলছে" },
  proof: { en: "They ask for proof", bn: "প্রমাণ চাইছে" },
  fee: { en: "They ask for more money", bn: "আরও টাকা চাইছে" },
  wait: { en: "They ask you to wait", bn: "অপেক্ষা করতে বলছে" },
  agreed: { en: "They say you agreed to it", bn: "বলছে আপনি রাজি ছিলেন" },
  refuse: { en: "They refused", bn: "মানেনি" },
  no_reply: { en: "They did not answer", bn: "উত্তর দেয়নি" },
  solved: { en: "Solved", bn: "সমাধান হয়েছে" },
  MFS_BKASH: { en: "bKash", bn: "বিকাশ" },
  MFS_NAGAD: { en: "Nagad", bn: "নগদ অ্যাপ" },
  MFS_ROCKET: { en: "Rocket", bn: "রকেট" },
  CARD_DEBIT_CREDIT: { en: "Card", bn: "কার্ড" },
  CASH_ON_DELIVERY: { en: "Cash on delivery", bn: "ক্যাশ অন ডেলিভারি" },
  PLATFORM_WALLET: { en: "Wallet or payment gateway", bn: "ওয়ালেট বা পেমেন্ট গেটওয়ে" },
  unclear: { en: "Not clear", bn: "পরিষ্কার নয়" },
};

export const STATUS_LABEL: Record<string, Bi> = {
  confirmed: { en: "Confirmed", bn: "নিশ্চিত" },
  candidate: { en: "Check this", bn: "যাচাই দরকার" },
  disputed: { en: "Does not match", bn: "মিলছে না" },
  unreadable: { en: "Check this", bn: "যাচাই দরকার" },
  missing: { en: "Check this", bn: "যাচাই দরকার" },
};

export const KIND_LABEL: Record<EvidenceKind, Bi> = {
  terms: { en: "Seller's terms", bn: "বিক্রেতার শর্ত" },
  order: { en: "Order", bn: "অর্ডার" },
  chat: { en: "Chat", bn: "চ্যাট" },
  receipt: { en: "Payment proof", bn: "টাকা দেওয়ার প্রমাণ" },
  rejection: { en: "Rejection message", bn: "বাতিলের বার্তা" },
  delivery: { en: "Delivery record", bn: "ডেলিভারির রেকর্ড" },
  other: { en: "Other", bn: "অন্য" },
};

/** Case chat: does the reply fit what the buyer has? */
export const MATCH_LABEL: Record<EvidenceMatch, { en: string; bn: string }> = {
  yes: { en: "Matches your proof", bn: "আপনার প্রমাণের সঙ্গে মেলে" },
  no: { en: "Does not match your proof", bn: "আপনার প্রমাণের সঙ্গে মেলে না" },
  partly: { en: "Matches in part", bn: "কিছুটা মেলে" },
  cannot_tell: { en: "Your proof does not show it", bn: "আপনার প্রমাণে বোঝা যায় না" },
};

export const OFF_TOPIC: Bi = {
  en: "I can only talk about this case. Ask me about the order, the shop's answer, your proof, the last dates, or what to do next.",
  bn: "আমি শুধু এই কেস নিয়ে কথা বলতে পারি। অর্ডার, দোকানের উত্তর, আপনার প্রমাণ, শেষ তারিখ বা এরপর কী করবেন, তা জিজ্ঞেস করুন।",
};

/** The readable name of a law or rule, from its code. */
export const authorityTitle = (list: Authority[], id: string): Bi => {
  const a = list.find((x) => x.id === id);
  return a ? lawName(a) : { en: id, bn: id };
};

export const pick = (b: Bi, l: Lang) => b[l] || b.en;

export const factDisplay = (key: string, value: string, l: Lang): string => {
  if (!value) return l === "bn" ? "দেওয়া হয়নি" : "not provided";
  if (VALUE_LABEL[value]) return pick(VALUE_LABEL[value], l);
  return isCalendarDate(value) ? formatDateDisplay(value, l) : value;
};

/** What the buyer tapped under "What happened then?" */
export const NOTE_TEXT: Record<string, Bi> = {
  no_reply: { en: "You said they did not answer.", bn: "আপনি জানিয়েছেন, ওরা উত্তর দেয়নি।" },
  refuse: { en: "You said they refused.", bn: "আপনি জানিয়েছেন, ওরা মানেনি।" },
  solved: { en: "You said the problem is solved.", bn: "আপনি জানিয়েছেন, সমস্যার সমাধান হয়েছে।" },
};
