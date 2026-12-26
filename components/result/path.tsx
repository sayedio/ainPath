"use client";

import { Check, ChevronDown, ExternalLink } from "lucide-react";
import { formatDateDisplay } from "@/lib/bn-format";
import { useI18n } from "@/lib/i18n/context";
import { lawText } from "@/lib/law-text";
import type { CaseView, RouteStep } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The whole way as one line: what is done, where the buyer is, and what comes if this does not work. */
export function Path({ c, nowId }: { c: CaseView; nowId: string }) {
  const { T, bi } = useI18n();
  const steps = c.roadmap.steps;
  // -1: what to do now is not one of these steps, so all of them are still ahead.
  const at = steps.findIndex((s) => s.id === nowId);
  return (
    <section aria-labelledby="path">
      <h2 id="path" className="text-xl">{T("If that does not work", "এতে কাজ না হলে")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{T("Go to the next step. Tap one to see how.", "পরের ধাপে যান। কীভাবে করবেন দেখতে চাপ দিন।")}</p>
      <ol className="mt-3">
        {steps.map((s, i) => {
          const last = i === steps.length - 1;
          return (
            <li key={s.id} className={cn("grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-4", !last && "pb-2")}>
              <span aria-hidden className="relative flex justify-center">
                {!last && <span className={cn("absolute top-6 -bottom-6 w-0.5", i < at ? "bg-primary" : "metro-line")} />}
                <span className={cn("relative z-10 mt-3 grid size-5 place-items-center rounded-full border-2", i < at ? "border-primary bg-primary text-primary-foreground" : i === at ? "border-primary bg-background" : "border-foreground/30 bg-background")}>
                  {i < at ? <Check className="size-3" strokeWidth={3.5} /> : i === at && <span className="size-2 rounded-full bg-primary" />}
                </span>
              </span>
              {i === at ? (
                <p className="py-2.5 leading-snug font-medium">{bi(s.title)} <span className="text-sm font-normal text-primary">{T("(you are here)", "(এখন এখানে)")}</span></p>
              ) : (
                <Step c={c} s={s} quiet={i < at} />
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Step({ c, s, quiet }: { c: CaseView; s: RouteStep; quiet: boolean }) {
  const { T, bi } = useI18n();
  return (
    <details className="group">
      <summary className="flex min-h-11 cursor-pointer list-none items-start justify-between gap-3 rounded-sm py-2.5 leading-snug hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <span className={cn(quiet && "text-muted-foreground")}>{bi(s.title)}</span>
        <ChevronDown aria-hidden className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="grid gap-4 pt-1 pb-6">
        <p className="max-w-2xl leading-relaxed text-muted-foreground">{bi(s.detail)}</p>
        {s.where && (s.where.url ? (
          <a href={s.where.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 justify-self-start rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            {bi(s.where.label)}<ExternalLink aria-hidden className="size-4" />
          </a>
        ) : <p className="font-medium">{bi(s.where.label)}</p>)}
        {s.attach.length > 0 && (
          <div>
            <p className="text-sm text-muted-foreground">{T("Keep these with it", "সঙ্গে রাখুন")}</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 marker:text-primary">{s.attach.map((a, i) => <li key={i}>{bi(a)}</li>)}</ul>
          </div>
        )}
        {s.caveat && <p className="max-w-2xl border-l-2 border-warn pl-4 leading-relaxed">{bi(s.caveat)}</p>}
        <Sources c={c} ids={s.authorityIds} />
      </div>
    </details>
  );
}

/** The law or rule behind a step, with its link and the day it was checked. */
export function Sources({ c, ids, mark }: { c: CaseView; ids: string[]; /** say which ones are in our own words */ mark?: boolean }) {
  const { T, lang, fmt } = useI18n();
  const list = ids.map((id) => c.authorities.find((a) => a.id === id)).filter((a) => !!a);
  if (!list.length) return null;
  return (
    <div className="text-sm text-muted-foreground">
      <p>{T("Where this comes from", "কোথা থেকে জানি")}</p>
      <ul className="mt-1 grid gap-3">
        {list.map((a) => (
          <li key={a.id} className="max-w-2xl leading-relaxed">
            <span className="block text-base text-foreground">{lawText(a, lang).meaning}</span>
            <a href={a.url} target="_blank" rel="noreferrer" className="underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-primary">{lawText(a, lang).title}</a>{" "}
            <span>{fmt(T("(checked {d})", "({d} দেখা)"), { d: formatDateDisplay(a.dateChecked, lang) })}</span>
            {mark && (a.textKind === "paraphrase" || lawText(a, lang).needsCheck) && <span className="block">{T("In our own words. Check the original.", "আমাদের ভাষায় লেখা। মূলটা মিলিয়ে নিন।")}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
