"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AiNote } from "@/components/ai-note";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { ActionCard } from "@/components/result/action-card";
import { Deadlines } from "@/components/result/deadlines";
import { Path } from "@/components/result/path";
import { ProofList } from "@/components/result/proof-list";
import { Why } from "@/components/result/why";
import { SellerReply } from "@/components/seller-reply";
import { Button } from "@/components/ui/button";
import { useCase, useCaseAction } from "@/hooks/use-case";
import { analyzeCase, swapChat } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import { nextAction } from "@/lib/next-action";
import { openQuestions } from "@/lib/questions";
import type { Bi } from "@/lib/types";

/** The answer: one thing to do now with the words ready to send, why, and what comes after it. */
export default function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { T, fmt } = useI18n();
  const { data: c, loading, error } = useCase(id);
  const { busy, run } = useCaseAction(id);
  const [was, setWas] = useState<Bi>();

  if (loading) return <CaseLoading />;
  if (error || !c) return <CaseMissing />;

  if (!c.analysis)
    return (
      <div className="mx-auto max-w-xl py-12 text-center">
        <h1 className="text-3xl">{T("Something changed", "কিছু তথ্য বদলেছে")}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{T("Check what we understood once more. Then we show you what to do.", "আমরা যা বুঝেছি, আরেকবার দেখে নিন। তারপর কী করবেন দেখাচ্ছি।")}</p>
        <Button size="lg" className="mt-6 h-12 px-6 text-base" nativeButton={false} render={<Link href={`/case/${id}/desk`} />}>{T("Check it", "দেখে নিন")}<ArrowRight aria-hidden /></Button>
      </div>
    );

  const action = nextAction(c, c.roadmap);
  const open = openQuestions(c).length;
  async function swap() {
    const next = c!.facts.find((f) => f.key === "chat_context")?.value === "substitution_approval" ? "address" : "substitution";
    const old = action.title;
    if (await run("swap", async () => { await swapChat(id, next); return analyzeCase(id, () => {}); })) {
      setWas(old);
      document.getElementById("now")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    }
  }
  const more = "flex min-h-14 items-center justify-between gap-4 rounded-sm py-3 text-lg hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

  return (
    <div>
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-12">
          <ActionCard c={c} action={action} was={was} />
          {open > 0 && (
            <div className="-mt-4 border-l-2 border-warn pl-4">
              <p className="leading-relaxed">{open === 1
                ? T("One short question is still open. Your answer makes this advice more exact.", "একটি ছোট প্রশ্ন বাকি আছে। উত্তর দিলে পরামর্শ আরও ঠিক হবে।")
                : fmt(T("{n} short questions are still open. Your answers make this advice more exact.", "{n}টি ছোট প্রশ্ন বাকি আছে। উত্তর দিলে পরামর্শ আরও ঠিক হবে।"), { n: open })}</p>
              <Link href={`/case/${id}/desk#question`} className="inline-flex min-h-11 items-center gap-1.5 rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{T("Answer now", "এখনই উত্তর দিন")}<ArrowRight aria-hidden className="size-4" /></Link>
            </div>
          )}
          <Why c={c} swapping={busy === "swap"} onSwap={c.fixture ? () => void swap() : undefined} />
        </div>
        <aside className="grid min-w-0 content-start gap-10 lg:border-l lg:border-border lg:pl-10">
          <ProofList c={c} />
          <Path c={c} nowId={action.stepId} />
          <Deadlines c={c} except={action.clock} />
        </aside>
      </div>

      {c.channel !== "other" && <div className="mt-14"><SellerReply c={c} /></div>}

      <section aria-labelledby="more" className="mt-14 border-t border-border pt-8">
        <h2 id="more" className="text-sm font-medium text-muted-foreground">{T("More detail", "বিস্তারিত")}</h2>
        <ul className="mt-1 divide-y divide-border">
          <li><Link className={more} href={`/case/${id}/export`}>{T("All letters and the PDF to print", "সব চিঠি আর ছাপানোর PDF")}<ArrowRight aria-hidden className="size-5 shrink-0" /></Link></li>
          <li><Link className={more} href={`/case/${id}/compare`}>{T("Both sides, and the risks in the shop’s terms", "দুই পক্ষের কথা, আর দোকানের শর্তে কী ঝুঁকি")}<ArrowRight aria-hidden className="size-5 shrink-0" /></Link></li>
          <li><Link className={more} href={`/case/${id}/memo`}>{T("The full case, for a lawyer or volunteer", "পুরো কেস, আইনজীবী বা স্বেচ্ছাসেবকের জন্য")}<ArrowRight aria-hidden className="size-5 shrink-0" /></Link></li>
        </ul>
        <AiNote data={c} className="mt-5 max-w-2xl text-sm text-muted-foreground" />
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{T("This is information, not a lawyer’s advice.", "এটি তথ্য, আইনজীবীর পরামর্শ নয়।")}</p>
      </section>
    </div>
  );
}
