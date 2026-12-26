"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ExternalLink, Pencil, UserRound } from "lucide-react";
import { BusySpinner } from "@/components/busy-overlay";
import { CopyButton } from "@/components/copy-button";
import { LetterBody } from "@/components/letter-body";
import { Listen } from "@/components/listen";
import { ReporterDetailsModal } from "@/components/reporter-details-modal";
import { DayStrip } from "@/components/result/day-strip";
import { Stamp } from "@/components/stamp";
import { Button } from "@/components/ui/button";
import { useCaseAction } from "@/hooks/use-case";
import { formatDateDisplay } from "@/lib/bn-format";
import { patchCase } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import type { NextAction } from "@/lib/next-action";
import type { Bi, CaseView, LetterTarget } from "@/lib/types";
import { cn } from "@/lib/utils";

const big = "h-13 px-7 text-lg max-sm:w-full";

/** The answer to "what do I do now?": one action, the days left for it, and the words to send. */
export function ActionCard({ c, action: a, was }: { c: CaseView; action: NextAction; /** the advice before the chat changed */ was?: Bi }) {
  const { T, bi, lang, fmt } = useI18n();
  const still = useReducedMotion();
  const clocks = c.roadmap.clocks ?? [];
  const clock = a.clock && (clocks.find((x) => x.clockId === a.clock && x.status !== "NOT_APPLICABLE") ?? clocks.find((x) => x.clockId === "CRPA_S60_30D"));
  const counting = clock && clock.status !== "REFUSED_UNCONFIRMED_TRIGGER" && clock.daysRemaining !== undefined ? clock : undefined;

  return (
    <section aria-labelledby="now">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <p className="text-base font-medium text-primary">{T("Do this now", "এখন এটা করুন")}</p>
        <Listen text={[bi(a.title), bi(a.detail), counting && fmt(T("{n} days left.", "{n} দিন বাকি।"), { n: counting.daysRemaining ?? 0 })].filter(Boolean).join("। ")} />
      </div>
      {was && was[lang] !== a.title[lang] && (
        <motion.p
          key={was[lang]}
          className="mt-2 font-serif text-xl leading-snug text-muted-foreground line-through decoration-risk decoration-2"
          initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}
        >
          {bi(was)}
        </motion.p>
      )}
      <h1 id="now" aria-live="polite" className="mt-2 text-3xl leading-tight text-balance sm:text-[2.6rem] sm:leading-[1.25]">
        <motion.span key={a.title[lang]} className="block" initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: "easeOut" }}>
          {bi(a.title)}
        </motion.span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">{bi(a.detail)}</p>

      {counting && <div className="mt-7 max-w-xl"><DayStrip key={counting.clockId + counting.dueDate} clock={counting} large /></div>}
      {clock?.status === "REFUSED_UNCONFIRMED_TRIGGER" && (
        <p className="mt-6 max-w-xl border-l-2 border-warn pl-4 leading-relaxed">
          {T("We cannot count the days yet, because the day it arrived is not certain.", "কত দিন বাকি, এখনো বলতে পারছি না। জিনিসটা কবে পেয়েছেন, নিশ্চিত নয়।")}{" "}
          <Link href={`/case/${c.id}/desk`} className="font-medium text-primary underline underline-offset-4">{T("Tell us the day", "তারিখটা বলুন")}</Link>
        </p>
      )}

      {a.do.kind === "copy" ? (
        <ReadyLetter key={`${a.do.target}-${c.drafts[`${a.do.target}_${lang}`]?.length}`} c={c} action={a} target={a.do.target} />
      ) : (
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          {a.do.kind === "link" ? (
            <Button size="lg" className={big} nativeButton={false} render={<a href={a.do.href} {...(a.do.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})} />}>
              {bi(a.button)}{a.do.href.startsWith("http") && <ExternalLink aria-hidden />}
            </Button>
          ) : (
            <Button size="lg" className={big} nativeButton={false} render={<Link href={`/case/${c.id}/${a.do.kind === "chat" ? "solve" : "desk"}`} />}>{bi(a.button)}<ArrowRight aria-hidden /></Button>
          )}
        </div>
      )}
    </section>
  );
}

/** The letter for this step: read, copy, and note that it was sent. AinPath sends nothing itself. */
function ReadyLetter({ c, action: a, target }: { c: CaseView; action: NextAction; target: LetterTarget }) {
  const { T, bi, lang, fmt } = useI18n();
  const still = useReducedMotion();
  const { busy, run } = useCaseAction(c.id);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [naming, setNaming] = useState(false);
  const text = c.drafts[`${target}_${lang}`] ?? "";
  const sent = c.filings?.find((f) => f.target === target);
  const short = text.length < 420;
  const mark = (date: string | null) => run("sent", () => patchCase(c.id, { filing: { target, date } }));

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <CopyButton size="lg" className={big} text={text} label={bi(a.button)} onCopied={() => setCopied(true)} />
        {a.where && (
          <a href={a.where.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            {bi(a.where.label)}<ExternalLink aria-hidden className="size-4" />
          </a>
        )}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{T("Read it once before you send it. You send it yourself. AinPath sends nothing.", "পাঠানোর আগে একবার পড়ে নিন। পাঠাবেন আপনি নিজে, আইনপথ কিছু পাঠায় না।")}</p>

      <AnimatePresence initial={false}>
        {(copied || sent) && (
          <motion.div
            initial={still ? { opacity: 0 } : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }} className="overflow-hidden"
          >
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-primary/40 bg-primary/[0.06] px-5 py-4">
              {sent ? (
                <>
                  <Stamp tone="ok">{T("Sent", "পাঠিয়েছেন")}</Stamp>
                  <p className="min-w-0 flex-1 basis-56">{fmt(T("On {d}. When they answer, paste it below. If they do not, go to the next step.", "{d}। উত্তর এলে নিচে দিন। না এলে পরের ধাপে যান।"), { d: formatDateDisplay(sent.date, lang) })}</p>
                  <Button type="button" variant="ghost" className="h-11" disabled={!!busy} onClick={() => void mark(null)}>{T("Undo", "ভুল হয়েছে")}</Button>
                </>
              ) : (
                <>
                  <p className="min-w-0 flex-1 basis-56 font-medium">{T("Pasted and sent it? We will remember the day.", "পেস্ট করে পাঠিয়েছেন? তারিখটা মনে রাখব।")}</p>
                  <Button type="button" variant="outline" className="h-11" disabled={!!busy} onClick={() => void mark(c.today)}>
                    {busy && <BusySpinner className="size-4" />}{T("Yes, I sent it", "হ্যাঁ, পাঠিয়েছি")}
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="sheet mt-7 overflow-hidden rounded-xl border border-border bg-card"
        initial={still ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.15, ease: "easeOut" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-6 border-b border-border px-5 py-2 sm:px-7">
          <h2 className="pt-1 font-sans text-sm font-normal text-muted-foreground sm:pt-0">
            {target === "platform" ? T("Letter to Daraz", "দারাজকে চিঠি") : target === "seller" ? T("Message to the seller", "বিক্রেতাকে বার্তা") : T("Complaint to the consumer directorate", "ভোক্তা অধিদপ্তরে অভিযোগ")}
          </h2>
          <div className="flex flex-wrap items-center gap-x-5">
            {target !== "seller" && !c.reporter && !c.letters?.[`${target}_${lang}`] && (
              <button type="button" onClick={() => setNaming(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                <UserRound aria-hidden className="size-3.5" />{T("Put in my name", "আমার নাম বসান")}
              </button>
            )}
            <Listen text={text} className="-mx-2.5 text-sm text-primary" />
            <Link href={`/case/${c.id}/export?to=${target}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <Pencil aria-hidden className="size-3.5" />{T("Change it", "লেখা বদলান")}
            </Link>
          </div>
        </div>
        <div className="relative px-5 sm:px-7">
          <div className={cn("grid gap-3.5 py-5 leading-relaxed", !open && !short && "max-h-72 overflow-hidden sm:max-h-96")}><LetterBody text={text} /></div>
          {!open && !short && <div aria-hidden className="absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-card to-transparent" />}
        </div>
        {!short && (
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-12 w-full border-t border-border text-sm font-medium text-primary hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset">
            {open ? T("Show less", "কম দেখান") : T("Read all of it", "পুরোটা পড়ুন")}
          </button>
        )}
      </motion.div>

      <ReporterDetailsModal
        open={naming} initial={c.reporter} busy={busy === "who"} onOpenChange={setNaming}
        submitLabel={T("Put this in the letter", "চিঠিতে বসান")} busyLabel={T("Saving…", "সংরক্ষণ হচ্ছে…")}
        onSubmit={async (reporter) => { if (await run("who", () => patchCase(c.id, { reporter }))) setNaming(false); }}
      />
    </div>
  );
}
