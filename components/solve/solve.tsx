"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Check, PartyPopper, RotateCcw } from "lucide-react";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { ComplaintGuide } from "@/components/solve/complaint-guide";
import { Happened } from "@/components/solve/happened";
import { History } from "@/components/solve/history";
import { Reading } from "@/components/solve/reading";
import { StepBody } from "@/components/solve/step-body";
import { Button } from "@/components/ui/button";
import { useCase, useCaseAction } from "@/hooks/use-case";
import { actInChat } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import { solveStep, type SolveStep } from "@/lib/solve";
import { stageOf } from "@/lib/stage";
import type { CaseView } from "@/lib/types";
import { cn } from "@/lib/utils";

/** One screen, one thing to do. The rules choose the step, the AI reads what the others answer. */
export function Solve({ id }: { id: string }) {
  const { T, bi, lang } = useI18n();
  const { data: c, loading, error } = useCase(id);
  const { busy, run } = useCaseAction(id);
  const still = useReducedMotion();
  /** the AI's answer that is open now; undefined: not decided yet, so an unanswered one opens again */
  const [open, setOpen] = useState<string | null>();
  const [moved, setMoved] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const step = c ? solveStep(c, lang) : null;
  const shown = c?.chat?.find((m) => m.id === (open === undefined ? c.chat!.at(-1)?.changeStatus === "proposed" && c.chat!.at(-1)!.id : open));

  // A new step or a new answer starts at its first line.
  const place = `${step?.id}-${shown?.id ?? ""}`;
  const was = useRef(place);
  useEffect(() => {
    if (was.current === place) return;
    const first = was.current.startsWith("undefined");
    was.current = place;
    if (!first) top.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  }, [place, still]);

  if (loading) return <CaseLoading />;
  if (error || !c || !step) return <CaseMissing />;

  if (!c.consent?.sensitiveDataAck || c.consent.withdrawnAt || !c.analysis)
    return (
      <div className="mx-auto max-w-xl py-10 text-center sm:py-16">
        <h1 className="text-3xl leading-tight sm:text-4xl">{T("First, tell us what happened", "আগে বলুন, কী হয়েছে")}</h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{T("Add your pictures or your words and check what we understood. Then we solve it from here, step by step.", "ছবি বা নিজের কথা দিন, আমরা ঠিক বুঝেছি কি না দেখে নিন। তারপর এখান থেকে ধাপে ধাপে সমাধান করব।")}</p>
        <Button size="lg" className="mt-7 h-14 sm:h-14 px-8 text-lg max-sm:w-full" nativeButton={false} render={<Link href={`/case/${id}/desk`} />}>{T("Go there", "সেখানে যাই")}</Button>
      </div>
    );

  const act = async (name: string, body: Parameters<typeof actInChat>[1]) => {
    const before = step.id;
    if (!(await run(name, async () => {
      const next = await actInChat(id, body);
      setMoved(solveStep(next, lang).id !== before);
      return next;
    }))) return false;
    setOpen(null);
    return true;
  };
  const undoable = c.chat?.findLast((m) => m.changeStatus === "confirmed");

  return (
    <div ref={top} className="mx-auto max-w-2xl scroll-mt-20">
      <Rail c={c} step={step} />

      <motion.div key={place} className="mt-8 sm:mt-10" initial={still ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: "easeOut" }}>
        {shown ? (
          <Reading c={c} m={shown} busy={busy} onAct={act} onClose={() => { setMoved(false); setOpen(null); }} />
        ) : (
          <>
            {moved && (
              <p role="status" className="mb-5 flex items-center gap-2.5 font-medium text-primary">
                <span aria-hidden className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-4" strokeWidth={3} /></span>
                {step.kind === "closed" ? T("Saved", "সেভ হয়েছে") : T("Saved. This is your next step", "সেভ হয়েছে। আপনার পরের ধাপ এটা")}
              </p>
            )}
            {step.kind === "closed" && <span aria-hidden className="mb-5 grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground"><PartyPopper className="size-8" /></span>}
            <h1 aria-live="polite" className="text-3xl leading-tight text-balance sm:text-[2.6rem] sm:leading-[1.2]">{step.kind === "closed" ? T("Solved. Well done!", "সমাধান হয়েছে। দারুণ!") : bi(step.title)}</h1>
            <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{bi(step.detail)}</p>
            {step.kind === "complaint" ? <ComplaintGuide c={c} words={step.words ?? ""} /> : <StepBody key={step.id} c={c} step={step} />}
            {step.kind !== "closed" && step.kind !== "answers" && (
              <Happened key={`${step.id}-h`} c={c} step={step} busy={busy} onAct={act} onAnswer={(messageId) => { setMoved(false); setOpen(messageId); }} />
            )}
          </>
        )}
      </motion.div>

      <footer className="mt-12 grid gap-1 border-t border-border pt-5">
        {undoable && !shown && (
          <Button type="button" variant="ghost" className="-ml-2.5 h-11 w-fit text-muted-foreground" disabled={!!busy} onClick={() => void act("undo", { messageId: undoable.id, action: "undo" })}>
            <RotateCcw aria-hidden />{step.kind === "closed" ? T("Not solved after all. Open it again", "আসলে সমাধান হয়নি। আবার খুলুন") : T("That was a mistake. Go back one step", "ভুল হয়েছে। এক ধাপ পেছনে যান")}
          </Button>
        )}
        <History c={c} />
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {T("This is information, not a lawyer’s advice. AI can be wrong, so check what matters. AinPath sends nothing itself, and knows wrong-item orders from Daraz and Facebook pages.", "এটি তথ্য, আইনজীবীর পরামর্শ নয়। এআই ভুল করতে পারে, দরকারি কথা মিলিয়ে নিন। আইনপথ নিজে কিছু পাঠায় না, আর দারাজ ও ফেসবুক পেজের ভুল পণ্যের কেস জানে।")}
        </p>
      </footer>
    </div>
  );
}

/** Where the case is, in one line: the shop, the payment company, the government, solved. */
function Rail({ c, step }: { c: CaseView; step: SolveStep }) {
  const { T, fmt, lang } = useI18n();
  if (c.channel === "other") return null;
  const pay = c.roadmap.steps.some((s) => s.id.startsWith("pay-") && s.kind === "official");
  const closed = stageOf(c) === "closed";
  const stops = [
    { kind: "store", name: c.channel === "daraz" ? T("Daraz", "দারাজ") : T("Seller", "বিক্রেতা") },
    ...(pay ? [{ kind: "payment", name: c.paymentChannel === "MFS_BKASH" ? T("bKash", "বিকাশ") : c.paymentChannel === "MFS_NAGAD" ? T("Nagad", "নগদ") : c.paymentChannel === "CARD_DEBIT_CREDIT" ? T("Bank", "ব্যাংক") : T("Payment", "পেমেন্ট") }] : []),
    { kind: "complaint", name: T("Complaint", "অভিযোগ") },
    { kind: "closed", name: T("Solved", "সমাধান") },
  ];
  const at = Math.max(0, stops.findIndex((s) => s.kind === step.kind));
  return (
    <ol aria-label={fmt(T("Step {n} of {all}", "{all} ধাপের {n} নম্বর"), { n: at + 1, all: stops.length })} lang={lang} className="flex">
      {stops.map((s, i) => {
        const now = i === at && !closed;
        // A case that ended early never went through the middle.
        const done = closed ? i === stops.length - 1 : i < at;
        return (
          <li key={s.kind} aria-current={i === at ? "step" : undefined} className="min-w-0 flex-1 not-last:pr-1.5">
            <span aria-hidden className={cn("block h-1.5 rounded-full transition-colors duration-300", closed || i <= at ? "bg-primary" : "bg-foreground/15")} />
            <span className={cn("mt-2 flex items-center gap-1 text-sm", now || (closed && done) ? "font-semibold text-foreground" : "text-muted-foreground")}>
              {done && <Check aria-hidden className="size-3.5 shrink-0 text-primary" strokeWidth={3} />}<span className="truncate">{s.name}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
