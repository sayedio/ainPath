/**
 * The letters the buyer can send. Plain text, so the page, the copy button and the PDF all show
 * the same words. "- " starts a list item, "> " a quoted chat line, "## " a heading.
 */
import { caseChat, chatExcerpt } from "./rules";
import { factDisplay, KIND_LABEL, pick } from "./labels";
import { formatDateDisplay } from "./bn-format";
import { isCalendarDate } from "./text";
import type { CaseRecord, Lang, LetterTarget, ReporterDetails } from "./types";

export { letterTargets } from "./letter-text";

export function buildLetter(c: CaseRecord, l: Lang, target: LetterTarget, who: ReporterDetails | undefined = c.reporter): string {
  const T = (en: string, bn: string) => (l === "bn" ? bn : en);
  const get = (k: string) => c.facts.find((f) => f.key === k)?.value ?? "";
  const date = (k: string) => (isCalendarDate(get(k)) ? formatDateDisplay(get(k), l) : "");
  const line = (label: string, value?: string) => (value ? [`- ${label}: ${value}`] : []);
  const blank = (en: string, bn: string) => `[${T(en, bn)}]`;
  const ordered = get("item_ordered") || blank("item ordered", "অর্ডার করা পণ্য");
  const received = get("item_received") || blank("item received", "পাওয়া পণ্য");
  const out: string[] = [];
  if (target === "seller") return sellerMessage(c, l);

  if (target === "dncrp") {
    out.push(T("To\nDirector General\nDirectorate of National Consumer Rights Protection", "বরাবর\nমহাপরিচালক\nজাতীয় ভোক্তা-অধিকার সংরক্ষণ অধিদপ্তর"));
    out.push(T("Subject: Complaint about delivery of a wrong product", "বিষয়: ভুল পণ্য সরবরাহ সংক্রান্ত অভিযোগ"));
  } else {
    out.push(T("To\nCustomer Care, Daraz Bangladesh", "বরাবর\nকাস্টমার কেয়ার, দারাজ বাংলাদেশ"));
    out.push(get("prior_action") === "platform_return_rejected"
      ? T("Subject: Request to review a rejected return", "বিষয়: বাতিল হওয়া রিটার্ন পুনরায় দেখার অনুরোধ")
      : T("Subject: Return request for a wrong product", "বিষয়: ভুল পণ্যের জন্য রিটার্নের অনুরোধ"));
  }

  out.push("## " + T("Details", "বিবরণ"));
  out.push([
    `- ${T("Name", "নাম")}: ${who?.fullName || blank("your name", "আপনার নাম")}`,
    `- ${T("Mobile", "মোবাইল")}: ${who?.mobile || blank("your mobile", "আপনার মোবাইল")}`,
    ...line(T("Email", "ইমেইল"), who?.email),
    ...line(T("Address", "ঠিকানা"), who?.address),
    ...line(T("Order number", "অর্ডার নম্বর"), who?.orderRef),
    ...line(T("Seller", "বিক্রেতা"), get("seller")),
    ...line(T("Order date", "অর্ডারের তারিখ"), date("order_date")),
    ...line(T("Delivery date", "ডেলিভারির তারিখ"), date("delivery_date")),
  ].join("\n"));

  out.push("## " + T("What happened", "কী ঘটেছে"));
  out.push(T(`I ordered "${ordered}". I received "${received}".`, `আমি "${ordered}" অর্ডার করেছিলাম। আমাকে দেওয়া হয়েছে "${received}"।`));

  if (get("prior_action") === "platform_return_rejected") {
    const reason = get("rejection_reason");
    out.push(reason && reason !== "none"
      ? T(`I asked for a return. It was rejected for this reason: "${factDisplay("rejection_reason", reason, l)}".`,
          `আমি রিটার্ন চেয়েছিলাম। এই কারণ দেখিয়ে তা বাতিল করা হয়েছে: "${factDisplay("rejection_reason", reason, l)}"।`)
      : T("I asked for a return and it was rejected.", "আমি রিটার্ন চেয়েছিলাম, তা বাতিল করা হয়েছে।"));
  }

  if (caseChat(c)?.turns.length) {
    const context = get("chat_context");
    if (context === "address_confirmation")
      out.push(T("My reply in the chat only confirmed my delivery address. These are the messages:", "চ্যাটে আমার উত্তরটি শুধু ডেলিভারির ঠিকানা নিশ্চিত করার জন্য ছিল। বার্তাগুলো এই:"));
    else if (context === "substitution_approval")
      out.push(T("I replied after the seller offered a different item. This is what I was told at that time:", "বিক্রেতা অন্য পণ্যের প্রস্তাব দেওয়ার পর আমি উত্তর দিয়েছিলাম। তখন আমাকে যা জানানো হয়েছিল:"));
    else out.push(T("These are the relevant chat messages:", "সংশ্লিষ্ট চ্যাটের বার্তা:"));
    out.push(chatExcerpt(c, T("Me", "আমি"), T("Seller", "বিক্রেতা")).split("\n").map((s) => "> " + s).join("\n"));
  }

  if (target === "dncrp") {
    const failed = (k: string) => ["refuse", "no_reply"].includes(get(k));
    if (failed("store_reply")) {
      out.push(get("store_reply") === "no_reply"
        ? T("I told the seller or the platform about this. I did not get an answer.", "বিষয়টি বিক্রেতা বা প্ল্যাটফর্মকে জানিয়েছিলাম। কোনো উত্তর পাইনি।")
        : T("I told the seller or the platform about this. They refused to solve it.", "বিষয়টি বিক্রেতা বা প্ল্যাটফর্মকে জানিয়েছিলাম। তারা সমাধান দিতে রাজি হয়নি।"));
      const words = get("store_reply") === "refuse" && refusalWords(c);
      if (words) out.push(T("This is what they wrote:", "তারা যা লিখেছে:"), words.split(/\n+/).map((s) => "> " + s).join("\n"));
    }
    if (failed("payment_reply"))
      out.push(get("payment_reply") === "no_reply"
        ? T("I also told the bank or payment company. I did not get an answer.", "ব্যাংক বা পেমেন্ট কোম্পানিকেও জানিয়েছি। কোনো উত্তর পাইনি।")
        : T("I also told the bank or payment company. They did not return the money.", "ব্যাংক বা পেমেন্ট কোম্পানিকেও জানিয়েছি। তারা টাকা ফেরত দেয়নি।"));
  }

  out.push("## " + T("My request", "আমার অনুরোধ"));
  if (target === "dncrp") {
    out.push(T(
      "Please look into this complaint under the Consumers' Right Protection Act, 2009 and help me get the item I ordered or a refund.",
      "ভোক্তা-অধিকার সংরক্ষণ আইন, ২০০৯ অনুযায়ী অভিযোগটি তদন্ত করে আমার অর্ডার করা পণ্য অথবা টাকা ফেরত পেতে সহায়তা করার অনুরোধ করছি।"));
  } else {
    out.push(T(
      "Please check this against the attached order and delivery records, and arrange the correct item or a refund.",
      "সংযুক্ত অর্ডার ও ডেলিভারির রেকর্ডের সঙ্গে মিলিয়ে দেখে সঠিক পণ্য অথবা টাকা ফেরতের ব্যবস্থা করার অনুরোধ করছি।"));
  }

  const files = c.evidence.filter((e) => e.kind !== "terms");
  if (files.length) {
    out.push("## " + T("Attached", "সংযুক্তি"));
    out.push(files.map((e) => `- ${pick(KIND_LABEL[e.kind], l)} (${e.filename})`).join("\n"));
  }
  return out.join("\n\n");
}

/** The shop's own words from the message where the buyer confirmed the refusal. */
function refusalWords(c: CaseRecord): string | undefined {
  const at = c.chat?.findLastIndex((m) => m.changeStatus === "confirmed" && m.changes?.some((x) => x.key === "store_reply")) ?? -1;
  return at > 0 ? c.chat!.slice(0, at).findLast((m) => m.role === "user")?.storeText?.trim().slice(0, 600) : undefined;
}

/** Short enough to send in Messenger. It never denies an agreement the chat may show. */
function sellerMessage(c: CaseRecord, l: Lang): string {
  const T = (en: string, bn: string) => (l === "bn" ? bn : en);
  const get = (k: string) => c.facts.find((f) => f.key === k)?.value ?? "";
  const ordered = get("item_ordered");
  const received = get("item_received");
  const on = isCalendarDate(get("delivery_date")) ? formatDateDisplay(get("delivery_date"), l) : "";
  const context = get("chat_context");
  const out = [T("Hello,", "আসসালামু আলাইকুম,")];
  out.push(ordered && received
    ? T(`I ordered "${ordered}" from you, but I received "${received}"${on ? ` on ${on}` : ""}.`, `আমি আপনার কাছে "${ordered}" অর্ডার করেছিলাম, কিন্তু ${on ? `${on} তারিখে ` : ""}"${received}" পেয়েছি।`)
    : T("The item I received from you is not the one I ordered.", "আপনার কাছ থেকে যে পণ্য পেয়েছি, সেটি আমার অর্ডার করা পণ্য নয়।"));
  if (context === "address_confirmation")
    out.push(T("My reply in the chat was only to confirm my delivery address. I did not agree to a different item there.", "চ্যাটে আমার উত্তরটি শুধু ডেলিভারির ঠিকানা নিশ্চিত করার জন্য ছিল। সেখানে আমি অন্য পণ্যে রাজি হইনি।"));
  if (context === "substitution_approval") {
    out.push(T("In the chat you offered me a different item. Please tell me in writing exactly which model you offered, at what price, and how it differs from my order.", "চ্যাটে আপনি অন্য একটি পণ্যের প্রস্তাব দিয়েছিলেন। ঠিক কোন মডেল, কত দাম আর আমার অর্ডারের সঙ্গে কী পার্থক্য ছিল, লিখে জানান।"));
    out.push(T("I would like to know if I can still get the item I ordered, or my money back.", "আমার অর্ডার করা পণ্যটি বা টাকা ফেরত পাওয়া যাবে কি না, সেটাও জানান।"));
  } else out.push(T("Please send me the item I ordered, or return my money. Tell me in writing by which date you will do this.", "আমার অর্ডার করা পণ্যটি দিন, অথবা টাকা ফেরত দিন। কত তারিখের মধ্যে দেবেন, লিখে জানান।"));
  out.push(T("Thank you.", "ধন্যবাদ।"));
  return out.join("\n\n");
}

/** The buyer's own edit wins over the generated letter. */
export const currentLetter = (c: CaseRecord, l: Lang, target: LetterTarget) =>
  c.letters?.[`${target}_${l}`] ?? buildLetter(c, l, target);
