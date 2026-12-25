"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, ChevronDown, ExternalLink, Navigation } from "lucide-react";
import { toast } from "sonner";
import { BusyInline, BusyOverlay } from "@/components/busy-overlay";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { ChatThread } from "@/components/chat-thread";
import { CopyButton } from "@/components/copy-button";
import { LetterCard } from "@/components/letter-card";
import { SellerReply } from "@/components/seller-reply";
import { Stamp } from "@/components/stamp";
import { DeadlineClockGrid } from "@/components/roadmap/deadline-clock-grid";
import { DiffHighlighter } from "@/components/roadmap/diff-highlighter";
import { ProofChecklist } from "@/components/roadmap/proof-checklist";
import { RouteStepItem } from "@/components/roadmap/route-step";
import { Button } from "@/components/ui/button";
import { useCase } from "@/hooks/use-case";
import { formatDateDisplay } from "@/lib/bn-format";
import { proofChecklist } from "@/lib/checklist";
import { analyzeCase, getCaseDiff, swapChat } from "@/lib/client";
import type { DiffResult } from "@/lib/engines/diff";
import { useI18n } from "@/lib/i18n/context";
import { nextAction, type NextAction } from "@/lib/next-action";
import { caseChat } from "@/lib/rules";
import type { CaseView, FactKey } from "@/lib/types";
import { claimVerdict } from "@/lib/verdict";

const link = "inline-flex min-h-12 items-center gap-2 rounded-sm text-base font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";
const big = "h-14 bg-background px-7 text-lg text-foreground hover:bg-background/90 max-sm:w-full sm:h-14";

/** The one last date that matters for this action, in one line. */
function LastDay({ data, action }: { data: CaseView; action: NextAction }) {
  const { T, lang, fmt } = useI18n();
  const clocks = data.roadmap.clocks ?? [];
  const c = action.clock && (clocks.find((x) => x.clockId === action.clock && x.status !== "NOT_APPLICABLE") ?? clocks.find((x) => x.clockId === "CRPA_S60_30D"));
  if (!c) return null;
  if (!c.dueDate || c.daysRemaining === undefined || c.status === "REFUSED_UNCONFIRMED_TRIGGER")
    return (
      <p className="mt-4 text-base">
        {T("There is a last date. To count it we need the day you got the item.", "এর একটা শেষ দিন আছে। গুনতে হলে কবে হাতে পেয়েছেন, জানতে হবে।")}{" "}
        <Link href={`/case/${data.id}/confirm`} className="font-medium underline underline-offset-4">{T("Add the date", "তারিখ দিন")}</Link>
      </p>
    );
  const day = formatDateDisplay(c.dueDate, lang);
  return (
    <p className="mt-4 text-base font-medium">
      {c.daysRemaining < 0
        ? fmt(T("The last day was {day}. You can still ask, but they may refuse.", "শেষ দিন ছিল {day}। তবু চাইতে পারেন, তবে ওরা না-ও মানতে পারে।"), { day })
        : c.daysRemaining === 0
          ? T("Today is the last day.", "আজই শেষ দিন।")
          : fmt(T("Last day: {day}. Days left: {n}.", "শেষ দিন: {day}। আর {n} দিন বাকি।"), { day, n: c.daysRemaining })}
    </p>
  );
}

function Result({ data, setData }: { data: CaseView; setData: (c: CaseView) => void }) {
  const { T, t, bi, lang } = useI18n();
  const id = data.id;
  const still = useReducedMotion();
  const [busy, setBusy] = useState(false);
  const [before, setBefore] = useState<NextAction | null>(null);
  const [diff, setDiff] = useState<DiffResult | null>(null);

  const activeRun = data.analysis?.runId;
  const baseRun = data.analysis?.baseRunId;
  useEffect(() => {
    if (!activeRun || !baseRun) return;
    let current = true;
    void getCaseDiff(id, baseRun, activeRun, lang).then(
      (r) => { if (current) setDiff(r); },
      () => { if (current) setDiff(null); }
    );
    return () => { current = false; };
  }, [id, activeRun, baseRun, lang]);

  const val = (k: FactKey) => data.facts.find((f) => f.key === k)?.value ?? "";
  const chat = val("chat_context");
  const action = nextAction(data, data.roadmap);
  const at = data.roadmap.steps.findIndex((s) => s.id === action.stepId);
  // Collecting proof is not a fallback, so those steps are listed apart from the places to go next.
  const rest = data.roadmap.steps.filter((s) => s.id !== action.stepId && !(s.id === "pay-fb-gap" && action.stepId === "fb-evidence"));
  const isLater = (id: string, kind: string) => kind !== "evidence" && data.roadmap.steps.findIndex((s) => s.id === id) > at;
  const later = rest.filter((s) => isLater(s.id, s.kind));
  const also = rest.filter((s) => !isLater(s.id, s.kind));
  const reading = caseChat(data);
  const claimed = val("rejection_reason") === "substitute_approved";
  const showClaim = data.channel !== "other" && (claimed || !!reading?.turns.length);
  const verdict = claimVerdict(chat);
  const weak = proofChecklist(data).filter((i) => i.have).length < 2;
  const draft = (target: "seller" | "platform" | "dncrp") => data.drafts[`${target}_${lang}`] ?? "";

  // Read in order: what to do first, then why, then the rest.
  const rise = (i: number) => (still ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.16, duration: 0.35, ease: "easeOut" as const } });

  async function swap() {
    setBusy(true);
    const old = action;
    try {
      await swapChat(id, chat === "address_confirmation" ? "substitution" : "address");
      setData(await analyzeCase(id, () => {}));
      setBefore(old);
    } catch {
      toast.error(t.common.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <motion.section {...rise(0)} aria-labelledby="now" className="rounded-2xl bg-primary p-6 text-primary-foreground sm:p-8">
        <p className="flex items-center gap-2 text-base font-medium"><Navigation aria-hidden className="size-4" />{T("Do this now", "এখন এটা করুন")}</p>
        <div aria-live="polite">
          {before && before.title.en !== action.title.en && (
            <p className="mt-3 text-base line-through opacity-80"><span className="sr-only">{T("Before: ", "আগে: ")}</span>{bi(before.title)}</p>
          )}
          <h1 id="now" className="mt-2 font-serif text-[1.75rem] leading-snug text-balance sm:text-4xl sm:leading-snug">{bi(action.title)}</h1>
        </div>
        <p className="mt-3 text-lg leading-relaxed">{bi(action.detail)}</p>
        <LastDay data={data} action={action} />
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
          {action.do.kind === "copy" ? (
            <CopyButton key={action.stepId + action.do.target} size="lg" variant="secondary" className={big} text={draft(action.do.target)} label={bi(action.button)} />
          ) : action.do.kind === "link" ? (
            <Button size="lg" variant="secondary" className={big} nativeButton={false} render={<a href={action.do.href} {...(action.do.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})} />}>
              {bi(action.button)}{action.do.href.startsWith("http") && <ExternalLink aria-hidden />}
            </Button>
          ) : (
            <Button size="lg" variant="secondary" className={big} nativeButton={false} render={<Link href={`/case/${id}/${action.do.kind === "facts" ? "confirm" : "documents"}`} />}>{bi(action.button)}</Button>
          )}
          {action.where && (
            <a href={action.where.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-base font-medium underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-background focus-visible:outline-none">
              {bi(action.where.label)}<ExternalLink aria-hidden className="size-4" />
            </a>
          )}
        </div>
        {action.do.kind === "copy" && /\[[^\]\n]+\]/.test(draft(action.do.target)) && (
          <p className="mt-4 text-base">{T("Fill in the places in [brackets] before you send it.", "পাঠানোর আগে [ব্র্যাকেটের] জায়গাগুলো পূরণ করুন।")}{" "}<a href="#letter" className="font-medium underline underline-offset-4">{T("Add my name and phone", "নাম ও ফোন বসান")}</a></p>
        )}
      </motion.section>

      <motion.section {...rise(1)} className="mt-12">
        <h2 className="font-serif text-2xl">{T("Why", "কেন")}</h2>
        {val("item_ordered") && val("item_received") && (
          <dl className="mt-4 grid grid-cols-2 divide-x divide-border border-y border-border">
            <div className="py-4 pr-4"><dt className="text-sm text-muted-foreground">{T("You ordered", "আপনি চেয়েছিলেন")}</dt><dd className="mt-1 text-lg leading-snug break-words">{val("item_ordered")}</dd></div>
            <div className="py-4 pl-4"><dt className="text-sm text-muted-foreground">{T("You received", "আপনি পেয়েছেন")}</dt><dd className="mt-1 text-lg leading-snug break-words">{val("item_received")}</dd></div>
          </dl>
        )}
        {showClaim && (
          <div className="mt-8">
            <h3 className="text-lg">{T("Does the seller's claim fit?", "বিক্রেতার কথা কি মেলে?")}</h3>
            <p className="mt-2 flex flex-wrap items-center gap-3 text-lg">
              {T("“You agreed to another item”", "“আপনি অন্য পণ্যে রাজি ছিলেন”")}
              <Stamp tone={verdict.tone} className="text-base">{bi(verdict.word)}</Stamp>
            </p>
            <p className="mt-2 text-base leading-relaxed text-muted-foreground" aria-live="polite">{bi(verdict.why)}</p>
            {reading?.turns.length ? <div className="mt-5"><ChatThread key={reading.evidenceId + chat} reading={reading} /></div> : (
              <Link href={`/case/${id}/documents`} className={link}>{T("Add the chat", "চ্যাটের ছবি দিন")}</Link>
            )}
            {data.fixture && (
              <div className="mt-5 border-l-2 border-primary/50 pl-4">
                <p className="text-base text-muted-foreground">{T("What if the seller had asked something else? The same “yes” would mean something else.", "বিক্রেতা যদি অন্য কিছু জিজ্ঞেস করত? একই “হ্যাঁ”-র মানে বদলে যেত।")}</p>
                <Button size="lg" variant="outline" className="mt-3 h-12 px-5 text-base sm:h-12" disabled={busy} onClick={() => void swap()}>
                  {busy ? <BusyInline label={T("Changing…", "বদলাচ্ছি…")} /> : T("Change the question", "প্রশ্ন বদলে দেখুন")}
                </Button>
              </div>
            )}
          </div>
        )}
      </motion.section>

      <motion.div {...rise(2)} className="mt-12">
        {weak && (
          <p className="mb-[-1rem] rounded-xl border border-[color-mix(in_oklch,var(--warn)_45%,transparent)] bg-[color-mix(in_oklch,var(--warn)_8%,transparent)] px-5 py-4 text-base">
            {T("Your proof is still weak. The seller can easily deny it. Add at least the order and the chat.", "এখনো প্রমাণ কম। বিক্রেতা সহজেই অস্বীকার করতে পারে। অন্তত অর্ডার আর চ্যাটের ছবি দিন।")}
          </p>
        )}
        <ProofChecklist data={data} />
      </motion.div>

      <div id="letter" className="scroll-mt-20 pt-4">
        <LetterCard key={action.do.kind === "copy" ? action.do.target : "seller"} data={data} first={action.do.kind === "copy" ? action.do.target : "seller"} />
      </div>

      {data.channel !== "other" && <SellerReply chatContext={chat} />}

      {later.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-2xl">{T("If that does not work", "কাজ না হলে")}</h2>
          <p className="mt-1 text-base text-muted-foreground">{T("Go in this order. Tap one to see how.", "এই ক্রমে এগোন। চাপ দিলে কীভাবে করবেন দেখাবে।")}</p>
          <ol className="mt-3 divide-y divide-border border-y border-border">{later.map((s, i) => <RouteStepItem key={s.id} step={s} n={i + 1} data={data} />)}</ol>
        </section>
      )}
      {also.length > 0 && (
        <section className="mt-10">
          <h2 className="font-serif text-xl">{T("Check these too", "এগুলোও দেখে নিন")}</h2>
          <ul className="mt-3 divide-y divide-border border-y border-border">{also.map((s) => <RouteStepItem key={s.id} step={s} data={data} />)}</ul>
        </section>
      )}

      <details className="group mt-12 rounded-xl border border-border">
        <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 text-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
          {T("See the details", "বিস্তারিত দেখুন")}
          <ChevronDown aria-hidden className="size-5 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <div className="px-5 pb-6">
          <DeadlineClockGrid clocks={data.roadmap.clocks ?? []} />
          {diff && diff.targetRunId === activeRun && (
            <DiffHighlighter
              reusedStages={diff.reusedStages}
              recomputedStages={diff.recomputedStages}
              changes={[...diff.routeChanges.flatMap((r) => r.changedLines), ...diff.findingChanges.map(({ before, after }) => ({ type: "MODIFIED", before, after }))]}
            />
          )}
          <ul className="mt-6 divide-y divide-border border-y border-border">
            {([
              ["compare", T("Both sides, and what each is missing", "দুই পক্ষের কথা, কার কী নেই")],
              ["memo", T("Full memo with laws and sources", "আইন ও উৎসসহ পুরো বিবরণ")],
              ["export", T("Take a PDF, or delete my case", "পিডিএফ নিন, বা কেস মুছুন")],
            ] as const).map(([to, label]) => (
              <li key={to}><Link href={`/case/${id}/${to}`} className={`${link} w-full justify-between py-2`}>{label}<ArrowRight aria-hidden className="size-4" /></Link></li>
            ))}
          </ul>
        </div>
      </details>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <Link href={`/case/${id}/confirm`} className={link}>{T("Change my answers", "আমার উত্তর বদলাই")}</Link>
        <p className="text-sm text-muted-foreground">{T("This is information, not a lawyer's advice.", "এটি তথ্য, আইনজীবীর পরামর্শ নয়।")}</p>
      </div>
      <BusyOverlay open={busy} title={t.common.swapping} detail={t.common.swappingD} />
    </div>
  );
}

export default function RoadmapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { T } = useI18n();
  const { data, setData, loading, error } = useCase(id);
  if (loading) return <CaseLoading />;
  if (error || !data) return <CaseMissing />;
  if (!data.analysis)
    return (
      <div className="mx-auto max-w-2xl py-10">
        <h1 className="font-serif text-3xl leading-snug">{T("One thing left", "আর একটা কাজ বাকি")}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{T("Check your answers once. Then we can show you what to do.", "আপনার উত্তরগুলো একবার দেখে নিন। তারপর কী করবেন, দেখাতে পারব।")}</p>
        <Button nativeButton={false} size="lg" className="mt-6 h-14 px-7 text-lg sm:h-14" render={<Link href={`/case/${id}/confirm`} />}>{T("Check my answers", "উত্তর দেখে নিই")}</Button>
      </div>
    );
  return <Result data={data} setData={setData} />;
}
