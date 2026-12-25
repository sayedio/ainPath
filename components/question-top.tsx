"use client";

import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

/** The whole journey: 6 questions, the screenshots, then "what we understood". */
export const TOTAL = 8;

/** Back, and how far along the buyer is. The same on every question screen. */
export function QuestionTop({ n, onBack }: { n: number; onBack?: () => void }) {
  const { T, fmt } = useI18n();
  return (
    <div className="mb-8">
      <div className="flex min-h-11 items-center justify-between">
        {onBack ? (
          <button type="button" onClick={onBack} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-base text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <ArrowLeft aria-hidden className="size-5" />{T("Back", "পেছনে")}
          </button>
        ) : <span />}
        <p className="text-base text-muted-foreground">{fmt(T("Step {n} of {total}", "ধাপ {n} / {total}"), { n, total: TOTAL })}</p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={n} aria-label={T("Progress", "কত দূর হলো")}>
        <div className="h-full origin-left rounded-full bg-primary transition-transform duration-300 motion-reduce:transition-none" style={{ transform: `scaleX(${n / TOTAL})` }} />
      </div>
    </div>
  );
}
