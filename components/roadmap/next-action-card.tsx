"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateDisplay } from "@/lib/bn-format";
import { useI18n } from "@/lib/i18n/context";
import { nextAction } from "@/lib/next-action";
import type { CaseView } from "@/lib/types";

/** The first thing to do, on top of the full path. */
export function NextActionCard({ data }: { data: CaseView }) {
  const { T, bi, lang, fmt } = useI18n();
  const a = nextAction(data, data.roadmap);
  const clocks = data.roadmap.clocks ?? [];
  const clock = a.clock && (clocks.find((c) => c.clockId === a.clock && c.status !== "NOT_APPLICABLE") ?? clocks.find((c) => c.clockId === "CRPA_S60_30D"));
  const days = clock && clock.status !== "REFUSED_UNCONFIRMED_TRIGGER" && clock.dueDate ? clock.daysRemaining : undefined;
  const day = clock?.dueDate ? formatDateDisplay(clock.dueDate, lang) : "";
  const cls = "h-12 px-6 text-base max-sm:w-full sm:h-12";
  const page = a.do.kind === "copy" ? "export" : a.do.kind === "facts" ? "confirm" : "documents";

  return (
    <section aria-labelledby="now" className="mt-6 rounded-xl border border-primary/50 bg-card p-5 sm:p-6">
      <p className="text-sm font-medium text-primary">{T("Do this first", "আগে এটা করুন")}</p>
      <h2 id="now" className="mt-2 font-serif text-2xl leading-snug text-balance" aria-live="polite">{bi(a.title)}</h2>
      <p className="mt-2 text-base leading-relaxed text-muted-foreground">{bi(a.detail)}</p>
      {days !== undefined && (
        <p className="mt-3 text-base font-medium">
          {days < 0
            ? fmt(T("The last day was {day}. You can still ask, but they may refuse.", "শেষ দিন ছিল {day}। তবু চাইতে পারেন, তবে ওরা না-ও মানতে পারে।"), { day })
            : days === 0
              ? T("Today is the last day.", "আজই শেষ দিন।")
              : fmt(T("Last day: {day}. Days left: {n}.", "শেষ দিন: {day}। আর {n} দিন বাকি।"), { day, n: days })}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        {a.do.kind === "link" ? (
          <Button size="lg" className={cls} nativeButton={false} render={<a href={a.do.href} {...(a.do.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})} />}>{bi(a.button)}</Button>
        ) : (
          <Button size="lg" className={cls} nativeButton={false} render={<Link href={`/case/${data.id}/${page}`} />}>
            {a.do.kind !== "copy" ? bi(a.button) : a.do.target === "seller" ? T("See the message", "বার্তাটি দেখুন") : a.do.target === "platform" ? T("See the letter", "চিঠিটি দেখুন") : T("See the complaint", "অভিযোগটি দেখুন")}
          </Button>
        )}
        {a.where && (
          <a href={a.where.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            {bi(a.where.label)}<ExternalLink aria-hidden className="size-3.5" />
          </a>
        )}
      </div>
    </section>
  );
}
