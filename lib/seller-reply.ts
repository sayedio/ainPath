/**
 * Explains a seller's new reply in plain words and drafts an answer. Fixed rules, no AI and no
 * internet: when the words do not match a known kind, the buyer picks the kind.
 */
import type { Bi } from "./types";

export type ReplyKind = "agreed" | "refund" | "exchange" | "fee" | "wait" | "proof" | "refuse";

export const REPLY_KINDS: { id: ReplyKind; label: Bi }[] = [
  { id: "agreed", label: { en: "Says I agreed", bn: "বলছে আমি রাজি ছিলাম" } },
  { id: "refuse", label: { en: "Refuses", bn: "ফেরত নেবে না বলছে" } },
  { id: "fee", label: { en: "Asks for more money", bn: "আরও টাকা চাইছে" } },
  { id: "wait", label: { en: "Tells me to wait", bn: "অপেক্ষা করতে বলছে" } },
  { id: "proof", label: { en: "Asks for photos or proof", bn: "ছবি বা প্রমাণ চাইছে" } },
  { id: "exchange", label: { en: "Will change the item", bn: "পণ্য বদলে দেবে বলছে" } },
  { id: "refund", label: { en: "Will give the money back", bn: "টাকা ফেরত দেবে বলছে" } },
];

const NO = /না\b|না[।!? ]|নাই|নেই|নয়|পারব না|সম্ভব না|হবে না|\b(no|not|cannot|can't|won't|don't|nai|na|hobe na|nibo na|dibo na)\b/i;

/** Order matters: the more specific meaning is tried first. */
const RULES: [ReplyKind, RegExp][] = [
  ["agreed", /রাজি (ছিলেন|হয়েছ)|আপনি(ই| নিজে)? (তো )?(হ্যাঁ|ওকে|ঠিক আছে)|সম্মতি|you (agreed|approved|accepted|said (yes|ok))|raji (chilen|hoi|hoye)|apni (to )?(ha|ok|yes) bol/i],
  ["proof", /(ছবি|ভিডিও|প্রমাণ|স্ক্রিনশট).{0,24}(দিন|দেন|পাঠান|লাগবে)|(send|share|need|provide).{0,24}(photo|picture|video|proof|screenshot|image)|(chobi|video|screenshot|proof).{0,20}(den|din|pathan|lagbe)/i],
  ["fee", /(চার্জ|খরচ|টাকা).{0,20}(দিতে হবে|লাগবে|পাঠান|আপনাকে দিতে)|(pay|send).{0,24}(charge|fee|cost|extra|tk|taka)|(charge|khoroch|taka).{0,20}(lagbe|dite hobe|pathan)/i],
  ["wait", /অপেক্ষা|পরে জানা|সময় লাগবে|দেখছি|দেখে জানা|\bwait\b|get back to you|look into|opekkha|pore jana|dekhtesi|dekhchi/i],
  ["refund", /টাকা.{0,16}(ফেরত|ব্যাক)|refund|money back|taka.{0,12}(ferot|back)/i],
  ["exchange", /(বদলে|পাল্টে|এক্সচেঞ্জ|সঠিক পণ্য|আবার পাঠা)|exchange|replace|send the (right|correct)|bodle|palte|abar patha/i],
  ["refuse", /(ফেরত|রিটার্ন).{0,16}(না|নেই|নয়)|কিছু করার নেই|পারব না|সম্ভব না|(no|not|cannot|can't|won't).{0,24}(return|refund|exchange|possible|help)|ferot.{0,12}na|kichu korar nai|somvob na|parbo na/i],
];

export function readSellerReply(text: string): ReplyKind | null {
  const s = text.normalize("NFC").trim();
  if (!s) return null;
  const hit = RULES.find(([, re]) => re.test(s))?.[0] ?? null;
  // "No refund" names a refund but refuses it.
  if ((hit === "refund" || hit === "exchange") && NO.test(s)) return "refuse";
  return hit;
}

export interface ReplyAdvice {
  meaning: Bi;
  next: Bi;
  answer: Bi;
}

export function replyAdvice(kind: ReplyKind, chatContext: string | undefined): ReplyAdvice {
  switch (kind) {
    case "agreed":
      if (chatContext === "address_confirmation")
        return {
          meaning: { en: "They say you accepted another item. Your chat does not show that.", bn: "ওরা বলছে আপনি অন্য পণ্যে রাজি ছিলেন। আপনার চ্যাটে সেটা দেখা যায় না।" },
          next: { en: "Ask them to show the exact message, and point to what your reply was about.", bn: "ঠিক কোন বার্তায় রাজি হয়েছেন, দেখাতে বলুন। আর আপনার উত্তরটি কীসের ছিল, মনে করিয়ে দিন।" },
          answer: {
            en: "My reply in the chat was only about my delivery address. If you offered me a different item, please send a screenshot of that message with its date. Otherwise please send the item I ordered or return my money.",
            bn: "চ্যাটে আমার উত্তরটি শুধু ডেলিভারির ঠিকানার জন্য ছিল। অন্য পণ্যের প্রস্তাব দিয়ে থাকলে তারিখসহ সেই বার্তার স্ক্রিনশট দিন। না হলে আমার অর্ডার করা পণ্যটি দিন, অথবা টাকা ফেরত দিন।",
          },
        };
      return {
        meaning: { en: "They say you accepted another item.", bn: "ওরা বলছে আপনি অন্য পণ্যে রাজি ছিলেন।" },
        next: chatContext === "substitution_approval"
          ? { en: "Your chat may support them. Do not deny it. Ask which model and price you were told.", bn: "আপনার চ্যাট ওদের কথার সঙ্গে মিলতে পারে। অস্বীকার করবেন না। কোন মডেল আর কত দাম বলা হয়েছিল, জানতে চান।" }
          : { en: "Do not agree or deny yet. Ask them to show the message.", bn: "এখনই হ্যাঁ বা না বলবেন না। বার্তাটি দেখাতে বলুন।" },
        answer: {
          en: "Please send a screenshot of the message where the other item was offered, with the date, the model name and the price.",
          bn: "যে বার্তায় অন্য পণ্যের প্রস্তাব দিয়েছিলেন, তারিখ, মডেলের নাম আর দামসহ তার স্ক্রিনশট দিন।",
        },
      };
    case "refuse":
      return {
        meaning: { en: "They will not take it back.", bn: "ওরা পণ্য ফেরত নেবে না।" },
        next: { en: "Ask for the reason in writing and keep a screenshot. If they still refuse, use “If that does not work” below.", bn: "কারণটা লিখে দিতে বলুন, স্ক্রিনশট রাখুন। তবুও না মানলে নিচের “কাজ না হলে” অংশ দেখুন।" },
        answer: {
          en: "I received a different item from the one I ordered. Please tell me in writing why you will not exchange it or return my money. If this is not solved, I will complain to the consumer directorate.",
          bn: "আমি যা অর্ডার করেছি তার বদলে অন্য পণ্য পেয়েছি। কেন বদলে দেবেন না বা টাকা ফেরত দেবেন না, লিখে জানান। সমাধান না হলে আমি ভোক্তা অধিদপ্তরে অভিযোগ করব।",
        },
      };
    case "fee":
      return {
        meaning: { en: "They want more money before they fix it.", bn: "সমাধানের আগে ওরা আরও টাকা চাইছে।" },
        next: { en: "Do not send money yet. Ask what it is for and get the promise in writing. Never share a PIN or OTP.", bn: "এখনই টাকা পাঠাবেন না। কীসের টাকা জানতে চান, কথাটা লিখিত নিন। পিন বা ওটিপি কাউকে দেবেন না।" },
        answer: {
          en: "You sent the wrong item. Please tell me in writing what this charge is for, why I should pay it, and on which date I will get the right item or my money.",
          bn: "ভুল পণ্যটি আপনারা পাঠিয়েছেন। এই টাকা কীসের, কেন আমি দেব, আর কত তারিখে সঠিক পণ্য বা টাকা ফেরত পাব, লিখে জানান।",
        },
      };
    case "wait":
      return {
        meaning: { en: "They have not decided. They want time.", bn: "ওরা এখনো সিদ্ধান্ত দেয়নি, সময় চাইছে।" },
        next: { en: "Ask for a date. Do not let your own complaint deadline pass while you wait.", bn: "নির্দিষ্ট তারিখ চান। অপেক্ষা করতে গিয়ে আপনার অভিযোগের সময় যেন শেষ না হয়।" },
        answer: {
          en: "Thank you. Please tell me the exact date by which you will solve this. I received the wrong item and I have a deadline to complain.",
          bn: "ধন্যবাদ। কত তারিখের মধ্যে সমাধান দেবেন, নির্দিষ্ট করে জানান। আমি ভুল পণ্য পেয়েছি, আর অভিযোগ করার সময়সীমা আছে।",
        },
      };
    case "proof":
      return {
        meaning: { en: "They want to see proof. That is normal.", bn: "ওরা প্রমাণ দেখতে চাইছে। এটা স্বাভাবিক।" },
        next: { en: "Send photos of the item, the box label and the order page. Keep the originals. Never send your NID, PIN or OTP.", bn: "পণ্য, বাক্সের লেবেল আর অর্ডারের পেজের ছবি দিন। আসলগুলো নিজের কাছে রাখুন। এনআইডি, পিন বা ওটিপি দেবেন না।" },
        answer: {
          en: "I am sending photos of the item I received, the box label and my order page. Please check them and tell me when I will get the right item or my money.",
          bn: "পাওয়া পণ্য, বাক্সের লেবেল আর আমার অর্ডারের পেজের ছবি দিচ্ছি। দেখে জানান, কবে সঠিক পণ্য বা টাকা ফেরত পাব।",
        },
      };
    case "exchange":
      return {
        meaning: { en: "They agree to send the right item.", bn: "ওরা সঠিক পণ্য দিতে রাজি।" },
        next: { en: "Get the model, the date and who pays for delivery in writing before you send the wrong item back.", bn: "ভুল পণ্য ফেরত দেওয়ার আগে মডেল, তারিখ আর ডেলিভারির খরচ কে দেবে, লিখিত নিন।" },
        answer: {
          en: "Thank you. Please confirm in writing: the exact model you will send, the delivery date, and that I will not pay any extra charge.",
          bn: "ধন্যবাদ। লিখে নিশ্চিত করুন: ঠিক কোন মডেল পাঠাবেন, কত তারিখে পাব, আর আমাকে বাড়তি টাকা দিতে হবে না।",
        },
      };
    case "refund":
      return {
        meaning: { en: "They agree to return your money.", bn: "ওরা টাকা ফেরত দিতে রাজি।" },
        next: { en: "Get the amount and date in writing. To receive money you never need to give a PIN or OTP.", bn: "কত টাকা, কত তারিখে, লিখিত নিন। টাকা পেতে কখনো পিন বা ওটিপি দিতে হয় না।" },
        answer: {
          en: "Thank you. Please confirm in writing the amount you will return, the date, and how you will send it.",
          bn: "ধন্যবাদ। কত টাকা, কত তারিখে আর কীভাবে ফেরত দেবেন, লিখে নিশ্চিত করুন।",
        },
      };
  }
}
