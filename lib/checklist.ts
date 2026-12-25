/** What the buyer already has as proof, and what is still missing. Rules only. */
import type { Bi, CaseRecord, EvidenceKind } from "./types";

export interface ProofItem {
  id: string;
  title: Bi;
  why: Bi;
  have: boolean;
}

export function proofChecklist(c: Pick<CaseRecord, "channel" | "paymentChannel" | "evidence" | "facts">): ProofItem[] {
  const has = (...kinds: EvidenceKind[]) =>
    c.evidence.some((e) => kinds.includes(e.kind) && e.pages.some((p) => p.text.trim()));
  const cod = c.paymentChannel === "CASH_ON_DELIVERY";
  const rejected = c.facts.find((f) => f.key === "prior_action")?.value === "platform_return_rejected";
  const items: (ProofItem | false)[] = [
    {
      id: "order",
      title: { en: "Order page or confirmation", bn: "অর্ডারের পেজ বা কনফার্মেশন" },
      why: { en: "Shows exactly what you were promised.", bn: "আপনাকে ঠিক কী দেওয়ার কথা ছিল, তা দেখায়।" },
      have: has("order"),
    },
    {
      id: "delivery",
      title: { en: "Delivery slip, or a photo of the item and box", bn: "ডেলিভারির স্লিপ, অথবা পণ্য ও বাক্সের ছবি" },
      why: { en: "Shows what really arrived, and when.", bn: "আসলে কী এসেছে আর কবে এসেছে, তা দেখায়।" },
      have: has("delivery"),
    },
    {
      id: "payment",
      title: cod
        ? { en: "Cash on delivery receipt or invoice", bn: "ক্যাশ অন ডেলিভারির রসিদ বা চালান" }
        : { en: "Payment message or receipt", bn: "পেমেন্টের মেসেজ বা রসিদ" },
      why: { en: "DNCRP asks for proof that you bought it.", bn: "কেনার প্রমাণ ডিএনসিআরপি চাইতে পারে।" },
      have: has("receipt"),
    },
    {
      id: "chat",
      title: { en: "The full chat with the seller", bn: "বিক্রেতার সঙ্গে পুরো চ্যাট" },
      why: { en: "Shows which question your reply answered.", bn: "আপনার উত্তরটি কোন প্রশ্নের ছিল, তা দেখায়।" },
      have: has("chat"),
    },
    (rejected || has("rejection")) && {
      id: "rejection",
      title: { en: "The message that rejected your return", bn: "রিটার্ন বাতিলের বার্তা" },
      why: { en: "Your letter must answer the reason given.", bn: "যে কারণ দেখানো হয়েছে, চিঠিতে তার জবাব দিতে হবে।" },
      have: has("rejection"),
    },
  ];
  return items.filter((i): i is ProofItem => !!i);
}
