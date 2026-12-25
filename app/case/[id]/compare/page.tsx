"use client";

import { use, useState } from "react";
import Link from "next/link";
import { BusyInline, BusyOverlay } from "@/components/busy-overlay";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { StepNav } from "@/components/case-shell";
import { AiNote } from "@/components/ai-note";
import { ChatThread } from "@/components/chat-thread";
import { Stamp } from "@/components/stamp";
import { Button } from "@/components/ui/button";
import { useCase } from "@/hooks/use-case";
import { useI18n } from "@/lib/i18n/context";
import { analyzeCase, swapChat } from "@/lib/client";
import { toBnDigits } from "@/lib/bn-format";
import { authorityTitle } from "@/lib/labels";
import { caseChat } from "@/lib/rules";
import type { CaseView, RouteStep } from "@/lib/types";
import { toast } from "sonner";

/** The step that depends on what the buyer's reply answered. */
const chatStep = (c: CaseView): RouteStep | undefined =>
  c.roadmap.steps.find((s) => s.dependsOn.includes("chat_context")) ?? c.roadmap.steps.find((s) => s.kind === "official");

export default function ComparePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, bi, T, lang } = useI18n();
  const num = (n: number) => (lang === "bn" ? toBnDigits(n) : n);
  const C = t.compare;
  const { data, setData, loading, error } = useCase(id);
  const [busy, setBusy] = useState<"swap" | "rerun" | null>(null);
  const [before, setBefore] = useState<RouteStep | null>(null);

  if (loading) return <CaseLoading />;
  if (error || !data) return <CaseMissing />;

  const analysis = data.analysis;
  const chat = data.facts.find((f) => f.key === "chat_context")?.value;
  const isAddr = chat === "address_confirmation";
  const isSub = chat === "substitution_approval";
  const reading = caseChat(data);
  const step = chatStep(data);
  const verdict = isAddr
    ? { tone: "risk" as const, word: T("Does not match", "মিলছে না"), why: T("The reply confirmed an address. This chat does not show the buyer agreeing to a different item.", "উত্তরটি ছিল ঠিকানা নিশ্চিত করার। এই চ্যাটে ক্রেতার অন্য পণ্যে রাজি হওয়ার প্রমাণ নেই।") }
    : isSub
      ? { tone: "warn" as const, word: T("Matches", "মিলছে"), why: T("The reply came right after an offer of a different item. Do not write that you never agreed. Ask what exactly was offered.", "অন্য পণ্যের প্রস্তাবের ঠিক পরেই উত্তরটি এসেছে। “কখনো রাজি হইনি” লিখবেন না। ঠিক কী প্রস্তাব ছিল, সেটা জানতে চান।") }
      : { tone: "warn" as const, word: T("Not clear", "পরিষ্কার নয়"), why: T("This chat does not show what the reply answered. Collect the full chat first.", "উত্তরটি কীসের জবাবে, এই চ্যাট থেকে বোঝা যায় না। আগে পুরো চ্যাট জোগাড় করুন।") };

  async function doSwap() {
    setBusy("swap");
    const old = step ?? null;
    try {
      const next = isAddr ? "substitution" : "address";
      await swapChat(id, next);
      const c = await analyzeCase(id, () => {});
      setData(c);
      setBefore(old);
      toast.success(C.swapped);
    } catch {
      toast.error(t.common.error);
    } finally {
      setBusy(null);
    }
  }

  async function rerun() {
    setBusy("rerun");
    try {
      const c = await analyzeCase(id, () => {});
      setData(c);
    } catch {
      toast.error(t.common.error);
    } finally {
      setBusy(null);
    }
  }

  if (!analysis) {
    return (
      <div>
        <h1 className="text-2xl sm:text-3xl">{C.title}</h1>
        <p className="mt-4 text-muted-foreground">{C.noAnalysis}</p>
        <div className="mt-6 flex gap-3">
          <Button render={<Link href={`/case/${id}/confirm`} />}>{C.goConfirm}</Button>
          <Button variant="outline" disabled={!!busy} onClick={() => void rerun()}>
            {busy === "rerun" ? <BusyInline label={t.common.reanalysing} /> : t.confirm.run}
          </Button>
        </div>
        <StepNav caseId={id} back="confirm" />
        <BusyOverlay open={busy === "rerun"} title={t.common.reanalysing} detail={t.confirm.runningD} />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl">{C.title}</h1>
      <p className="mt-2 text-muted-foreground">{C.lead}</p>

      {/* Two-voice + spine */}
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:gap-6">
        {analysis.positions.map((p) => (
          <div key={p.side} className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <p className="text-sm font-medium tracking-wide text-primary">
              {p.side === "buyer" ? C.buyer : C.seller}
            </p>
            <p className="mt-2 font-serif text-xl leading-snug text-balance">{bi(p.claim)}</p>
            <div className="mt-5">
              <p className="text-sm text-muted-foreground">{C.support}</p>
              {p.support.length > 0 ? (
                <ul className="mt-2 list-disc space-y-2 pl-4 text-sm leading-relaxed marker:text-primary">
                  {p.support.map((s, i) => (
                    <li key={i} className="whitespace-pre-line">{bi(s)}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">{T("Nothing in your files yet.", "আপনার ফাইলে এখনো কিছু নেই।")}</p>
              )}
            </div>
            <div className="mt-5">
              <p className="text-sm text-muted-foreground">{C.missing}</p>
              <ul className="mt-2 list-disc space-y-2 pl-4 text-sm leading-relaxed text-muted-foreground">
                {p.missing.map((s, i) => (
                  <li key={i}>{bi(s)}</li>
                ))}
              </ul>
            </div>
            {p.authorityIds.length > 0 && (
              <p className="mt-5 text-sm text-muted-foreground">
                {C.authority}: {p.authorityIds.map((a) => bi(authorityTitle(data.authorities, a))).join(" · ")}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* The reply, the question it answered, and what that changes */}
      <section className="mt-10 overflow-hidden rounded-xl border border-primary/40 bg-card">
        <div className="p-5 sm:p-6">
          <h2 className="text-xl">{C.chatTitle}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {T("One short reply can decide the case. The line shows which message it answered.", "ছোট একটি উত্তরেই কেস বদলে যেতে পারে। দাগটি দেখায় উত্তরটি কোন বার্তার।")}
          </p>
          <div className="mt-5">
            {reading?.turns.length ? (
              <ChatThread key={reading.evidenceId + chat} reading={reading} />
            ) : (
              <p className="text-sm">
                {T("There is no readable chat in this case yet.", "এই কেসে এখনো পড়ার মতো চ্যাট নেই।")}{" "}
                <Link href={`/case/${id}/documents`} className="font-medium text-primary underline underline-offset-4">
                  {T("Add the chat", "চ্যাট যোগ করুন")}
                </Link>
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-5 border-t border-border bg-paper/50 p-5 sm:grid-cols-2 sm:gap-6 sm:p-6" aria-live="polite">
          <div>
            <p className="text-sm text-muted-foreground">{T("Seller's claim: the buyer accepted a different item", "বিক্রেতার দাবি: ক্রেতা অন্য পণ্যে রাজি হয়েছেন")}</p>
            <Stamp tone={verdict.tone} className="mt-2 text-sm [&:lang(bn)]:text-base">{verdict.word}</Stamp>
            <p className="mt-2 text-sm leading-relaxed">{verdict.why}</p>
          </div>
          {step && (
            <div>
              <p className="text-sm text-muted-foreground">{T("So the next step is", "তাই পরের ধাপ")}</p>
              {before && before.title.en !== step.title.en && (
                <p className="mt-2 text-sm text-muted-foreground line-through">
                  <span className="sr-only">{T("Before: ", "আগে: ")}</span>
                  {bi(before.title)}
                </p>
              )}
              <p className="mt-2 font-serif text-lg leading-snug text-balance">{bi(step.title)}</p>
            </div>
          )}
        </div>

        {data.fixture && (
          <div className="border-t border-border p-5 sm:p-6">
            <p className="text-sm text-muted-foreground">{C.swapLead}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
              <Button size="lg" className="h-11 px-4" variant="outline" disabled={!!busy} onClick={() => void doSwap()}>
                {busy === "swap" ? <BusyInline label={t.common.swapping} /> : C.swap}
              </Button>
              <p className="text-sm">
                {C.current}:{" "}
                <span className="font-medium">{isAddr ? C.swapA : isSub ? C.swapB : verdict.word}</span>
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Findings preview */}
      <section className="mt-10">
        <h2 className="text-xl">
          {analysis.findings.length === 3 ? C.findings : T("Risks in the seller's terms", "বিক্রেতার শর্তাবলিতে ঝুঁকি")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {analysis.findings.length > 0
            ? C.findingsLead
            : T("None found. If you have the seller's Terms of Sale, add them under Documents.", "কিছু পাওয়া যায়নি। বিক্রেতার শর্তাবলি থাকলে “ডকুমেন্ট” ধাপে যোগ করুন।")}
        </p>
        <ul className="mt-4 space-y-3">
          {analysis.findings.map((f) => (
            <li key={f.id} className="rounded-xl border border-border bg-card p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-medium">{bi(f.title)}</p>
                <Stamp
                  tone={
                    f.status === "verified" ? "ok" : f.status === "review" ? "warn" : "review"
                  }
                >
                  {f.status === "verified"
                    ? t.memo.verified
                    : f.status === "review"
                      ? t.memo.review
                      : t.memo.unresolved}
                </Stamp>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{bi(f.risk)}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {T("Page", "পৃষ্ঠা")} {num(f.anchor.page)} · {f.authorityIds.map((a) => bi(authorityTitle(data.authorities, a))).join(" · ")}
              </p>
            </li>
          ))}
        </ul>
        <Button render={<Link href={`/case/${id}/memo`} />} variant="link" className="mt-2 h-11 px-0">
          {C.openMemo}
        </Button>
        <AiNote data={data} />
      </section>

      <StepNav caseId={id} back="confirm" next="roadmap" />
      <BusyOverlay
        open={busy === "swap"}
        title={t.common.swapping}
        detail={t.common.swappingD}
      />
      <BusyOverlay
        open={busy === "rerun"}
        title={t.common.reanalysing}
        detail={t.confirm.runningD}
      />
    </div>
  );
}
