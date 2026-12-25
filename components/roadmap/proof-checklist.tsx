"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, FileText, Plus } from "lucide-react";
import { Stamp } from "@/components/stamp";
import { proofChecklist } from "@/lib/checklist";
import { useI18n } from "@/lib/i18n/context";
import type { CaseView } from "@/lib/types";

/** On the screenshots step (compact) each new file drops from the upload box into its place. */
export function ProofChecklist({ data, compact }: { data: CaseView; compact?: boolean }) {
  const still = useReducedMotion();
  const { bi, T, fmt } = useI18n();
  const items = proofChecklist(data);
  const have = items.filter((i) => i.have).length;
  return (
    <section className="mt-8 rounded-xl border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-xl">{compact ? T("Where your proof goes", "কোন প্রমাণ আছে") : T("What you have, what you need", "আপনার হাতে যা আছে, যা লাগবে")}</h2>
        <Stamp tone={have === items.length ? "ok" : "warn"}>
          {fmt(T("{n} of {total} ready", "{total}টির {n}টি আছে"), { n: have, total: items.length })}
        </Stamp>
      </div>
      <ul className="mt-2 divide-y divide-border">
        {items.map((i) => (
          <li key={i.id} className="flex items-center gap-3 py-3">
            <span
              aria-hidden
              className={`flex size-6 shrink-0 items-center justify-center rounded-full border ${i.have ? "border-[var(--ok)] text-[var(--ok)]" : "border-dashed border-muted-foreground"}`}
            >
              {i.have && <Check className="size-3.5" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base font-medium">
                {bi(i.title)}
                <span className="sr-only">: {i.have ? T("you have it", "আছে") : T("missing", "নেই")}</span>
              </p>
              {!(compact && i.have) && <p className="text-sm text-muted-foreground">{bi(i.why)}</p>}
              {compact && (
                <ul className="mt-1.5 flex flex-wrap gap-1.5 empty:hidden">
                  <AnimatePresence initial={false}>
                    {data.evidence.filter((e) => e.kind === i.kind).map((e) => (
                      <motion.li
                        key={e.id}
                        initial={still ? false : { opacity: 0, y: -90, scale: 1.12 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="relative z-10 inline-flex max-w-full items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-2 py-1 text-sm"
                      >
                        <FileText aria-hidden className="size-3.5 shrink-0 text-primary" /><span className="truncate">{e.filename}</span>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>
            {!i.have && !compact && (
              <Link
                href={`/case/${data.id}/documents`}
                aria-label={`${T("Add", "যোগ করুন")}: ${bi(i.title)}`}
                className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-sm px-1 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <Plus aria-hidden className="size-4" />{T("Add", "যোগ করুন")}
              </Link>
            )}
          </li>
        ))}
      </ul>
      {!compact && <p className="text-sm text-muted-foreground">
        {T("A full list helps, but it does not guarantee a result. You can also continue with what you have.", "সব থাকলে সুবিধা হয়, তবে ফলের নিশ্চয়তা নেই। যা আছে তা নিয়েও এগোতে পারেন।")}
      </p>}
    </section>
  );
}
