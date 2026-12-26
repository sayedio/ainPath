"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Check, FileText, Plus } from "lucide-react";
import { fileUrl } from "@/lib/client";
import { toBnDigits } from "@/lib/bn-format";
import { proofChecklist } from "@/lib/checklist";
import { useI18n } from "@/lib/i18n/context";
import type { CaseView } from "@/lib/types";

/** What is in hand, shown as the buyer's own pictures, and what is still missing. */
export function ProofList({ c }: { c: CaseView }) {
  const { T, bi, lang, fmt } = useI18n();
  const still = useReducedMotion();
  const items = proofChecklist(c);
  const have = items.filter((i) => i.have).length;
  const num = (n: number) => (lang === "bn" ? toBnDigits(n) : n);
  return (
    <section aria-labelledby="proof">
      <h2 id="proof" className="text-xl">{T("What you have, and what is missing", "হাতে কী আছে, কী নেই")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{fmt(T("{n} of {total} ready", "{total}টির মধ্যে {n}টি আছে"), { n: num(have), total: num(items.length) })}</p>
      <ul className="mt-3 divide-y divide-border">
        {items.map((item, i) => {
          const ev = c.evidence.find((e) => e.kind === item.kind);
          return (
            <li key={item.id} className="flex items-center gap-4 py-3">
              {item.have ? (
                <motion.span
                  className="relative grid h-16 w-13 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-muted"
                  initial={still ? false : { opacity: 0, x: 40, rotate: 6 }} animate={{ opacity: 1, x: 0, rotate: 0 }} transition={{ delay: 0.25 + i * 0.09, duration: 0.3, ease: "easeOut" }}
                >
                  {ev?.mime.startsWith("image/")
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={fileUrl(c.id, ev.id)} alt="" className="size-full object-cover object-top" />
                    : <FileText aria-hidden className="size-5 text-muted-foreground" />}
                  <span className="absolute right-0.5 bottom-0.5 grid size-5 place-items-center rounded-full bg-reader text-white"><Check aria-hidden className="size-3" strokeWidth={3.5} /></span>
                </motion.span>
              ) : (
                <Link
                  href={`/case/${c.id}/desk`}
                  aria-label={`${T("Add", "যোগ করুন")}: ${bi(item.title)}`}
                  className="grid h-16 w-13 shrink-0 place-items-center rounded-md border-2 border-dashed border-foreground/25 text-primary transition-colors hover:border-primary focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <Plus aria-hidden className="size-5" />
                </Link>
              )}
              <div className="min-w-0">
                <p className="leading-snug font-medium">{bi(item.title)}<span className="sr-only">: {item.have ? T("you have it", "আছে") : T("missing", "নেই")}</span></p>
                <p className="mt-0.5 text-sm text-muted-foreground">{bi(item.why)}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-1 text-sm text-muted-foreground">{T("You can go on with what you have. More proof makes it stronger, but nobody can promise the result.", "যা আছে তা নিয়েই এগোতে পারেন। প্রমাণ বেশি হলে জোর বাড়ে, তবে ফল কী হবে কেউ বলতে পারে না।")}</p>
    </section>
  );
}
