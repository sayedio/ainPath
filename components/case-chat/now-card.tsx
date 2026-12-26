"use client";

import Link from "next/link";
import { ArrowRight, Check, ExternalLink } from "lucide-react";
import { BusySpinner } from "@/components/busy-overlay";
import { DayStrip } from "@/components/result/day-strip";
import { Button } from "@/components/ui/button";
import { useCaseAction } from "@/hooks/use-case";
import { actInChat } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import { nextAction } from "@/lib/next-action";
import { stageOf } from "@/lib/stage";
import type { CaseView } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Where the case stands, from the fixed rules: the shop, the payment company, the directorate, or closed. */
export function NowCard({ c }: { c: CaseView }) {
  const { T, bi } = useI18n();
  const { busy, run } = useCaseAction(c.id);
  const action = nextAction(c, c.roadmap);
  const stage = stageOf(c);
  const payStep = c.roadmap.steps.some((s) => s.id.startsWith("pay-") && s.kind === "official");
  // Without an answer from the shop yet, a Facebook case can already be at the complaint.
  const at = stage === "store" && action.stepId === "dncrp" ? "government" : stage;
  const stops = [
    { id: "store", name: T("The shop or platform", "দোকান বা প্ল্যাটফর্ম") },
    ...(payStep ? [{ id: "payment", name: T("Bank or payment company", "ব্যাংক বা পেমেন্ট কোম্পানি") }] : []),
    { id: "government", name: T("Consumer directorate (DNCRP)", "ভোক্তা অধিদপ্তর") },
    { id: "closed", name: T("Solved", "সমাধান") },
  ];
  const reached = stops.findIndex((s) => s.id === at);
  const clock = action.clock && c.roadmap.clocks.find((x) => x.clockId === action.clock);
  const link = "inline-flex min-h-11 items-center gap-1.5 rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

  return (
    <section aria-labelledby="chat-now">
      <p className="font-medium text-primary">{stage === "closed" ? T("How it ended", "শেষে কী হলো") : T("Do this now", "এখন এটা করুন")}</p>
      <h2 id="chat-now" className="mt-1 text-2xl leading-snug" aria-live="polite">{bi(action.title)}</h2>
      <p className="mt-2 leading-relaxed text-muted-foreground">{bi(action.detail)}</p>
      {clock && clock.daysRemaining !== undefined && clock.dueDate && <div className="mt-5"><DayStrip key={clock.clockId + clock.dueDate} clock={clock} /></div>}
      {clock?.status === "REFUSED_UNCONFIRMED_TRIGGER" && (
        <p className="mt-4 border-l-2 border-warn pl-4 leading-relaxed">{bi(clock.refusalReason ?? clock.note)}{" "}
          <Link href={`/case/${c.id}/desk`} className="font-medium text-primary underline underline-offset-4">{T("Tell us the day", "তারিখটা বলুন")}</Link>
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-x-6">
        {action.do.kind === "copy" && <Link className={link} href={`/case/${c.id}/export?to=${action.do.target}`}>{action.do.target === "dncrp" ? T("Read and copy the complaint", "অভিযোগ পড়ুন ও কপি করুন") : T("Read and copy the letter", "চিঠি পড়ুন ও কপি করুন")}<ArrowRight aria-hidden className="size-4" /></Link>}
        {action.where && <a className={link} href={action.where.href} target="_blank" rel="noreferrer">{bi(action.where.label)}<ExternalLink aria-hidden className="size-4" /></a>}
        {action.do.kind === "link" && <a className={link} href={action.do.href}>{bi(action.button)}</a>}
        {c.analysis && <Link className={link} href={`/case/${c.id}/roadmap`}>{T("See the whole path", "পুরো পথ দেখুন")}<ArrowRight aria-hidden className="size-4" /></Link>}
      </div>

      {c.channel !== "other" && (
        <ol aria-label={T("Where the case is", "কেস এখন কোথায়")} className="mt-5 grid gap-1">
          {stops.map((s, i) => (
            <li key={s.id} aria-current={i === reached ? "step" : undefined} className={cn("flex min-h-9 items-center gap-3", i === reached ? "font-medium" : "text-muted-foreground")}>
              <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", i < reached && stage !== "closed" || s.id === stage && stage === "closed" ? "border-primary bg-primary text-primary-foreground" : i === reached ? "border-primary" : "border-foreground/30")}>
                {i < reached && stage !== "closed" || s.id === stage && stage === "closed" ? <Check className="size-3" strokeWidth={3.5} /> : i === reached && <span className="size-2 rounded-full bg-primary" />}
              </span>
              {s.name}
            </li>
          ))}
        </ol>
      )}

      {stage !== "closed" && c.channel !== "other" && !!c.consent && !c.consent.withdrawnAt && (
        <div className="mt-4">
          <Button type="button" variant="outline" className="h-11 max-sm:w-full" disabled={!!busy} onClick={() => void run("solved", () => actInChat(c.id, { solved: true }))}>
            {busy ? <BusySpinner className="size-4" /> : <Check aria-hidden />}{T("I got my money or the right item", "টাকা বা সঠিক পণ্য পেয়ে গেছি")}
          </Button>
          <p className="mt-1.5 text-sm text-muted-foreground">{T("Tap only when it is really in your hand. This closes the case.", "সত্যিই হাতে পেলে তবেই চাপুন। এতে কেস শেষ হবে।")}</p>
        </div>
      )}
    </section>
  );
}
