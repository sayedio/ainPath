"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, FileDown, Pencil, Phone, UserRound } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { NameForm } from "@/components/solve/name-form";
import { PdfButton } from "@/components/solve/pdf-button";
import { Words } from "@/components/solve/words";
import { TimeLeft } from "@/components/solve/time-left";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";
import type { SolveStep } from "@/lib/solve";
import type { CaseView } from "@/lib/types";

const big = "h-14 sm:h-14 px-7 text-lg max-sm:w-full";

/** What the buyer needs for this step: the words, the way there, and the days left. */
export function StepBody({ c, step }: { c: CaseView; step: SolveStep }) {
  const { T, bi, lang } = useI18n();
  const [naming, setNaming] = useState(false);
  // The letter to the shop has a place for the name. A short message to a seller has none.
  const nameless = step.target === "platform" && !c.reporter && !c.letters?.[`platform_${lang}`];
  const phone = step.link?.href.startsWith("tel:");
  if (step.kind === "closed")
    return (
      <div className="mt-7">
        <PdfButton c={c} size="lg" className={big}><FileDown aria-hidden />{T("Keep a record (PDF)", "রেকর্ড রেখে দিন (PDF)")}</PdfButton>
      </div>
    );
  return (
    <div className="mt-6 grid gap-6">
      <TimeLeft c={c} clock={step.clock} />
      {step.words && (
        <Words title={step.wordsFor ? bi(step.wordsFor) : ""} text={step.words}>
          <span className="flex items-center gap-5">
          {nameless && <button type="button" onClick={() => setNaming(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"><UserRound aria-hidden className="size-4" />{T("Put in my name", "আমার নাম বসান")}</button>}
          {step.target && <Link href={`/case/${c.id}/export?to=${step.target}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"><Pencil aria-hidden className="size-4" />{T("Change it", "লেখা বদলান")}</Link>}
          </span>
        </Words>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {step.words && <CopyButton size="lg" className={big} text={step.words} label={T("Copy the words", "লেখাটা কপি করুন")} />}
        {step.link && (
          <Button size="lg" variant={step.words ? "outline" : "default"} className={big} nativeButton={false} render={<a href={step.link.href} {...(phone ? {} : { target: "_blank", rel: "noreferrer" })} />}>
            {phone && <Phone aria-hidden />}{bi(step.link.label)}{!phone && <ExternalLink aria-hidden />}
          </Button>
        )}
        {step.page && <Button size="lg" variant={step.words || step.link ? "outline" : "default"} className={big} nativeButton={false} render={<Link href={`/case/${c.id}/${step.page.to}`} />}>{bi(step.page.label)}<ArrowRight aria-hidden /></Button>}
      </div>
      {step.words && <p className="-mt-3 text-sm text-muted-foreground">{T("Read it once. You send it yourself.", "একবার পড়ে নিন। পাঠাবেন আপনি নিজে।")}</p>}
      <NameForm c={c} open={naming} onOpenChange={setNaming} />
    </div>
  );
}
