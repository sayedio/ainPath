"use client";

import { ChatThread } from "@/components/chat-thread";
import { LetterBody } from "@/components/letter-body";
import { Stamp } from "@/components/stamp";
import { proofChecklist } from "@/lib/checklist";
import { buildLetter } from "@/lib/complaint";
import { useI18n } from "@/lib/i18n/context";
import { nextAction } from "@/lib/next-action";
import { buildRoadmap, caseChat } from "@/lib/rules";
import type { CaseRecord, Evidence, EvidenceKind, Fact } from "@/lib/types";
import { claimVerdict } from "@/lib/verdict";
import { cn } from "@/lib/utils";

/** A made-up case run through the real rules, so these previews are what the app really writes. */
function sample(bn: boolean): CaseRecord {
  const facts = {
    item_ordered: bn ? "কালো ফোন" : "Black phone",
    item_received: bn ? "নীল ফোন" : "Blue phone",
    prior_action: "platform_return_rejected",
    rejection_reason: "substitute_approved",
    chat_context: "address_confirmation",
  };
  const ev = (kind: EvidenceKind, filename: string, text: string) =>
    ({ id: kind, kind, filename, pages: [{ page: 1, text, confidence: 1 }] }) as unknown as Evidence;
  return {
    id: "preview", lang: bn ? "bn" : "en", channel: "daraz", story: "", paymentChannel: "CASH_ON_DELIVERY",
    facts: Object.entries(facts).map(([key, value]) => ({ key, value, status: "confirmed", evidenceIds: [], source: "user" }) as unknown as Fact),
    evidence: [
      ev("order", "order.png", "x"), ev("delivery", "box.jpg", "x"), ev("rejection", "rejected.png", "x"),
      ev("chat", "chat.png", bn ? "Seller: ডেলিভারি ঠিকানা নিশ্চিত করুন।\nBuyer: হ্যাঁ" : "Seller: Please confirm your delivery address.\nBuyer: yes"),
    ],
  } as unknown as CaseRecord;
}

function Item({ n, title, body, children, className }: { n: string; title: string; body: string; children: React.ReactNode; className?: string }) {
  return (
    <li className={cn("grid gap-5 border-t border-border py-8 md:grid-cols-[17rem_1fr] md:gap-12 md:py-10", className)}>
      <div>
        <p className="font-serif text-2xl leading-snug"><span className="mr-2 text-primary">{n}.</span>{title}</p>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">{body}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </li>
  );
}

export function OutputPreviews() {
  const { T, bi, lang, fmt } = useI18n();
  const c = sample(lang === "bn");
  const action = nextAction(c, buildRoadmap(c));
  const chat = caseChat(c);
  const verdict = claimVerdict("address_confirmation");
  const num = (n: number) => fmt("{n}", { n });
  return (
    <ol>
      <Item n={num(1)} title={T("What to do now", "এখন কী করবেন")} body={T("One step at a time. Not a list of laws.", "একবারে একটা কাজ। আইনের তালিকা নয়।")}>
        <div className="rounded-xl bg-primary p-5 text-primary-foreground sm:p-6">
          <p className="font-serif text-2xl leading-snug">{bi(action.title)}</p>
          <p className="mt-2 max-w-xl text-base leading-relaxed opacity-90">{bi(action.detail)}</p>
        </div>
      </Item>
      <Item n={num(2)} title={T("Does the seller's claim fit?", "বিক্রেতার কথা কি মেলে?")} body={T("We show the exact line in your chat.", "আপনার চ্যাটের ঠিক কোন লাইন, সেটাই দেখাই।")}>
        <div className="max-w-md">
          {chat && <ChatThread reading={chat} />}
          <p className="mt-5 flex flex-wrap items-center gap-2 text-base">{T("“You agreed to another item”", "“আপনি অন্য পণ্যে রাজি ছিলেন”")}<Stamp tone={verdict.tone}>{bi(verdict.word)}</Stamp></p>
        </div>
      </Item>
      <Item n={num(3)} title={T("Proof you have and need", "কী প্রমাণ আছে, কী লাগবে")} body={T("Know what is missing before you complain.", "অভিযোগের আগেই জানুন কী বাকি।")}>
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {proofChecklist(c).map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-3 border-b border-border/70 py-3 text-base">
              <span className={cn(!i.have && "text-muted-foreground")}>{bi(i.title)}</span>
              <Stamp tone={i.have ? "ok" : "warn"} className="shrink-0">{i.have ? T("Have it", "আছে") : T("Needed", "লাগবে")}</Stamp>
            </li>
          ))}
        </ul>
      </Item>
      <Item n={num(4)} title={T("Message to the seller", "বিক্রেতাকে বার্তা")} body={T("Copy it and send it in chat.", "কপি করে চ্যাটে পাঠান।")}>
        <div className="max-w-lg rounded-2xl rounded-br-sm border border-primary/40 bg-primary/10 px-5 py-4 text-base leading-relaxed">
          <div className="grid gap-3"><LetterBody text={buildLetter(c, lang, "seller")} /></div>
        </div>
      </Item>
      <Item n={num(5)} title={T("Complaint letter", "অভিযোগের চিঠি")} body={T("For Daraz and for the consumer directorate. You can change it and save it as a PDF.", "দারাজ আর ভোক্তা অধিদপ্তরের জন্য। বদলাতে পারবেন, পিডিএফও নিতে পারবেন।")} className="border-b">
        <div className="relative max-h-[34rem] overflow-hidden rounded-t-sm border border-b-0 border-border bg-[oklch(0.985_0.006_85)] px-6 pt-7 text-base text-[oklch(0.25_0.02_255)] sm:px-10">
          <div className="grid gap-3 leading-relaxed"><LetterBody text={buildLetter(c, lang, "dncrp")} /></div>
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[oklch(0.985_0.006_85)] to-transparent" />
        </div>
      </Item>
    </ol>
  );
}
