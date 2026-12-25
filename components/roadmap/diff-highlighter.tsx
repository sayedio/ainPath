"use client";

import { useI18n } from "@/lib/i18n/context";

const STAGE: Record<string, { en: string; bn: string }> = {
  intake: { en: "Facts", bn: "তথ্য" },
  research: { en: "Seller's terms", bn: "বিক্রেতার শর্ত" },
  verify: { en: "Quote check", bn: "উদ্ধৃতি যাচাই" },
  review: { en: "AI review", bn: "AI পর্যালোচনা" },
  verify_p2: { en: "Second check", bn: "দ্বিতীয় যাচাই" },
  deadlines: { en: "Deadlines", bn: "সময়সীমা" },
  routes: { en: "Next steps", bn: "পরের ধাপ" },
};

export function DiffHighlighter({
  reusedStages,
  recomputedStages,
  changes,
}: {
  reusedStages: string[];
  recomputedStages: string[];
  changes: { before?: string; after?: string; type: string }[];
}) {
  const { t, T, bi } = useI18n();
  const names = (stages: string[]) => stages.map((s) => (STAGE[s] ? bi(STAGE[s]) : s)).join(", ");
  return (
    <div className="mt-4 space-y-3 rounded-xl border border-dashed border-primary/30 bg-primary/5 p-4 text-sm" role="status">
      <p className="font-medium">{t.roadmap.diffBanner}</p>
      <ul className="space-y-3">
        {changes.map((c, i) => (
          <li key={i} className="space-y-1">
            {c.before ? (
              <p className="border-l-4 border-[var(--risk)] bg-[color-mix(in_oklch,var(--risk)_8%,transparent)] px-3 py-2 text-muted-foreground line-through">
                <span className="sr-only">{T("Before: ", "আগে: ")}</span>
                {c.before}
              </p>
            ) : null}
            {c.after ? (
              <p className="border-l-4 border-[var(--ok)] bg-[color-mix(in_oklch,var(--ok)_10%,transparent)] px-3 py-2">
                <span className="sr-only">{T("Now: ", "এখন: ")}</span>
                {c.after}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="space-y-0.5 text-sm text-muted-foreground">
        {recomputedStages.length > 0 && <p>{T("Worked out again:", "আবার হিসাব হয়েছে:")} <span className="font-medium text-foreground">{names(recomputedStages)}</span></p>}
        {reusedStages.length > 0 && <p>{T("Not affected:", "বদলায়নি:")} {names(reusedStages)}</p>}
      </div>
    </div>
  );
}
