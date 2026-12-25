"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { authorityTitle } from "@/lib/labels";
import type { CaseView, RouteStep } from "@/lib/types";

/** One later step: the title is always readable, the rest opens on tap. */
export function RouteStepItem({ step, n, data }: { step: RouteStep; n?: number; data: CaseView }) {
  const { t, bi, fmt } = useI18n();
  const R = t.roadmap;
  return (
    <li>
      <details className="group">
        <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 rounded-sm py-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full border border-primary/60 text-base text-primary">{n ? fmt("{n}", { n }) : <span className="size-1.5 rounded-full bg-primary" />}</span>
          <span className="flex-1 text-lg leading-snug">{bi(step.title)}</span>
          <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <div className="grid gap-3 pb-5 pl-13 text-base leading-relaxed">
          <p className="text-muted-foreground">{bi(step.detail)}</p>
          {step.where && (step.where.url ? (
            <a href={step.where.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              {bi(step.where.label)}<ExternalLink aria-hidden className="size-4" />
            </a>
          ) : <p>{R.where}: {bi(step.where.label)}</p>)}
          {step.attach.length > 0 && (
            <div>
              <p>{R.attach}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground marker:text-primary">{step.attach.map((a, i) => <li key={i}>{bi(a)}</li>)}</ul>
            </div>
          )}
          {step.caveat && <p className="rounded-md bg-[color-mix(in_oklch,var(--warn)_10%,transparent)] px-3 py-2">{bi(step.caveat)}</p>}
          {step.authorityIds.length > 0 && <p className="text-sm text-muted-foreground">{R.sources}: {step.authorityIds.map((a) => bi(authorityTitle(data.authorities, a))).join(" · ")}</p>}
        </div>
      </details>
    </li>
  );
}
