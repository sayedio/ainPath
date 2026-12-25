/**
 * The letters the buyer can send. Plain text, so the page, the copy button and the PDF all show
 * the same words. "- " starts a list item, "> " a quoted chat line, "## " a heading.
 */
import { caseChat, chatExcerpt } from "./rules";
import { factDisplay, KIND_LABEL, pick } from "./labels";
import { formatDateDisplay } from "./bn-format";
import { isCalendarDate } from "./text";
import type { CaseRecord, Lang, LetterTarget, ReporterDetails } from "./types";

export function letterTargets(c: Pick<CaseRecord, "channel">): LetterTarget[] {
  return c.channel === "daraz" ? ["platform", "dncrp"] : ["dncrp"];
}

export function buildLetter(c: CaseRecord, l: Lang, target: LetterTarget, who: ReporterDetails | undefined = c.reporter): string {
  const T = (en: string, bn: string) => (l === "bn" ? bn : en);
  const get = (k: string) => c.facts.find((f) => f.key === k)?.value ?? "";
  const date = (k: string) => (isCalendarDate(get(k)) ? formatDateDisplay(get(k), l) : "");
  const line = (label: string, value?: string) => (value ? [`- ${label}: ${value}`] : []);
  const blank = (en: string, bn: string) => `[${T(en, bn)}]`;
  const ordered = get("item_ordered") || blank("item ordered", "অর্ডার করা পণ্য");
  const received = get("item_received") || blank("item received", "পাওয়া পণ্য");
  const out: string[] = [];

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
    out.push(chatExcerpt(c).split("\n").map((s) => "> " + s).join("\n"));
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

/** The buyer's own edit wins over the generated letter. */
export const currentLetter = (c: CaseRecord, l: Lang, target: LetterTarget) =>
  c.letters?.[`${target}_${l}`] ?? buildLetter(c, l, target);
