"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, FastForward, FileText, Pencil, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { BusySpinner } from "@/components/busy-overlay";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { ConsentSheet, type ConsentAnswer } from "@/components/desk/consent-sheet";
import { GiveProof } from "@/components/desk/give-proof";
import { PictureStage } from "@/components/desk/picture-stage";
import { QuestionCard } from "@/components/desk/question-card";
import { SheetText } from "@/components/desk/sheet-text";
import { Understanding } from "@/components/desk/understanding";
import { VoiceButton } from "@/components/desk/voice-button";
import { ResumeCase } from "@/components/resume-case";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { rememberCase, useCase, useCaseAction } from "@/hooks/use-case";
import { formatDateDisplay, toBnDigits } from "@/lib/bn-format";
import { analyzeCase, createCase, fileUrl, isCrowded, patchCase, recordConsent, swapChat } from "@/lib/client";
import { addFiles, closeDesk, dropShot, openDesk, readAgain, replaySample, retryShot, showShot, skipReplay, storyChanged, useDesk, type Shot } from "@/lib/desk-store";
import { useI18n } from "@/lib/i18n/context";
import { KIND_LABEL } from "@/lib/labels";
import { keepStoryDraft, setLastCase, storyDraft, wantsSolve } from "@/lib/last-case";
import { dateClash, openQuestions } from "@/lib/questions";
import { lineOf, turnLines } from "@/lib/reading";
import { caseChat } from "@/lib/rules";
import type { CaseView, Evidence, EvidenceKind, EvidenceLine, Fact } from "@/lib/types";
import { cn } from "@/lib/utils";

const noChange = () => () => {};

interface Sheet {
  key: string;
  name: string;
  image: boolean;
  url?: string;
  state: Shot["state"];
  kind?: EvidenceKind;
  lines: EvidenceLine[];
  until?: number;
  error?: string;
  plain?: boolean;
  ev?: Evidence;
}

const STORY = { min: 8, max: 4000 };

/**
 * The buyer's desk. Pictures go in, the AI reads them in front of the buyer, and what they mean fills in
 * beside them. Without an id it is the start page: the case is made when the first thing is given.
 */
export function Desk({ id, ai: aiHere }: { id: string | null; ai?: boolean }) {
  const { T, bi, lang, fmt } = useI18n();
  const num = (n: number) => (lang === "bn" ? toBnDigits(n) : String(n));
  const router = useRouter();
  const still = useReducedMotion();
  // On the start page a case can exist already while the buyer is still speaking.
  const [made, setMade] = useState<string | null>(null);
  const caseId = id ?? made;
  const { data: c, error } = useCase(caseId ?? "");
  const desk = useDesk();
  const { busy: saving, run } = useCaseAction(caseId ?? "");
  const [consent, setConsent] = useState<{ done: (id: string | null) => void } | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [marks, setMarks] = useState<{ evidenceId: string; lines: number[] } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [stage, setStage] = useState<number | null>(null);
  const questionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ai = c ? c.ai.available : !!aiHere;
  const allowed = !!c?.consent?.sensitiveDataAck && !c.consent.withdrawnAt;

  useEffect(() => {
    if (id) openDesk(id);
  }, [id]);
  // Pictures picked here but never allowed must not end up in another case.
  useEffect(() => () => { if (!id) closeDesk(true); }, [id]);

  const kept = useSyncExternalStore(noChange, () => storyDraft(id), () => null);
  const story = draft ?? kept ?? c?.story ?? "";
  const write = (text: string) => {
    setDraft(text);
    keepStoryDraft(id, text);
  };

  /** Makes sure there is a case that may be read. Asks once. */
  const ready = useCallback(async (): Promise<string | null> => {
    if (caseId && allowed) return caseId;
    return new Promise((done) => setConsent({ done }));
  }, [caseId, allowed]);

  async function answerConsent({ ai: withAi, days }: ConsentAnswer) {
    try {
      const mode = withAi ? "CLOUD_REGIONAL" as const : "LOCAL_OFFLINE" as const;
      const target = caseId ?? (await createCase({ lang, channel: "other", processingMode: mode, retentionDays: days })).id;
      const next = await recordConsent(target, { processingMode: mode, retentionDays: days, sensitiveDataAck: true });
      rememberCase(next);
      setLastCase(target);
      if (!id) setMade(target);
      consent?.done(target);
      setConsent(null);
    } catch (e) {
      toast.error(isCrowded(e)
        ? T("Many people are starting at once. Wait a moment and tap again.", "এখন অনেকে একসঙ্গে শুরু করছেন। একটু পরে আবার চাপুন।")
        : T("Could not start. Check your internet and try again.", "শুরু করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"));
    }
  }

  /** From the start page to the case page. The pictures go along in the store. */
  const enter = useCallback((target: string) => {
    openDesk(target);
    if (!id) router.replace(`/case/${target}/desk`);
  }, [id, router]);

  const onFiles = useCallback(async (files: File[]) => {
    const good = files.filter((f) => /^image\/(png|jpe?g|webp)$|pdf$|^text\//.test(f.type) || /\.(png|jpe?g|webp|pdf|txt)$/i.test(f.name));
    if (good.length < files.length) toast.error(T("Only pictures, PDF and text can be read.", "শুধু ছবি, PDF আর লেখা পড়া যায়।"));
    if (!good.length) return;
    // A kept case that may no longer be read: ask first, then add. On the start page nothing is read before the answer anyway.
    if (id && !allowed && !(await ready())) return;
    addFiles(good);
    const target = await ready();
    if (target) enter(target);
  }, [id, allowed, ready, enter, T]);

  async function giveStory() {
    const text = story.trim();
    const target = await ready();
    if (!target) return;
    if (text !== (c?.story ?? "") && !(await run("story", () => patchCase(target, { story: text })))) return;
    setDraft(null);
    keepStoryDraft(id, null);
    enter(target);
    storyChanged();
  }

  // From the result page: straight to what is still open.
  const asks = !!c && openQuestions(c).length > 0;
  useEffect(() => {
    if (asks && window.location.hash === "#question") document.getElementById("question")?.scrollIntoView({ block: "start" });
  }, [asks]);

  if (id && error) return <CaseMissing />;
  if (id && !c) return <CaseLoading />;

  const shots = desk.caseId === caseId ? desk.shots : [];
  const sheets: Sheet[] = [
    ...shots.map((s) => {
      const ev = c?.evidence.find((e) => e.id === s.evidenceId);
      return { ...s, ev, kind: ev?.kind ?? s.kind, lines: s.state === "done" && ev ? ev.lines ?? [] : s.lines };
    }),
    ...(c?.evidence ?? []).filter((e) => !shots.some((s) => s.evidenceId === e.id)).map((e): Sheet => ({
      key: e.id, name: e.filename, image: e.mime.startsWith("image/"), url: fileUrl(c!.id, e.id), state: "done", kind: e.kind, lines: e.lines ?? [], ev: e,
    })),
  ];
  const reading = shots.some((s) => s.state === "waiting" || s.state === "reading" || s.state === "cooling") && !!allowed;
  const busy = reading || desk.thinking;
  const chat = c ? caseChat(c) : null;
  const threadOf = (s: Sheet) => {
    if (!chat || s.ev?.id !== chat.evidenceId || chat.ask === undefined || chat.reply === undefined) return null;
    const at = turnLines(s.lines, chat.turns);
    return at[chat.ask] >= 0 && at[chat.reply] >= 0 ? { ask: at[chat.ask], reply: at[chat.reply] } : null;
  };
  const current = sheets.find((s) => s.key === desk.view) ?? sheets.find((s) => threadOf(s)) ?? sheets.find((s) => s.image) ?? sheets[0];
  const known = (f: Fact | undefined) => !f?.evidenceIds.length || !desk.replay
    || f.evidenceIds.some((e) => sheets.find((s) => s.ev?.id === e)?.state === "done");
  const questions = c && !busy ? openQuestions(c) : [];
  const point = (evidenceId: string, value: string) => {
    const s = sheets.find((x) => x.ev?.id === evidenceId);
    if (!s) return;
    showShot(s.key);
    const at = lineOf(s.lines, value);
    setMarks(at >= 0 ? { evidenceId, lines: [at] } : null);
    if (stageRef.current && stageRef.current.getBoundingClientRect().top < 0) stageRef.current.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  };

  async function finish() {
    if (!c) return;
    if (c.analysis && !openQuestions(c).length) return router.push(`/case/${c.id}/${wantsSolve() ? "solve" : "roadmap"}`);
    setStage(0);
    const clash = dateClash(c);
    const seen: Fact["key"][] = ["item_ordered", "item_received", "seller", "order_date", "delivery_date", "rejection_reason", "prior_action", "chat_context"];
    const facts = c.facts
      .filter((f) => f.value && f.status === "candidate" && seen.includes(f.key) && !(clash && f.key === "delivery_date") && f.value !== "unclear")
      .map((f) => ({ key: f.key, status: "confirmed" as const }));
    const ok = await run("finish", async () => {
      if (facts.length) rememberCase(await patchCase(c.id, { facts }));
      return analyzeCase(c.id, (e) => {
        if (!("agent" in e)) return;
        const at = e.agent === "intake" ? 0 : e.agent === "deadlines" ? 1 : 2;
        setStage((s) => Math.max(s ?? 0, at));
      });
    });
    if (ok) router.push(`/case/${c.id}/${wantsSolve() ? "solve" : "roadmap"}`);
    else setStage(null);
  }

  async function tryOtherChat() {
    if (!c) return;
    const next = c.facts.find((f) => f.key === "chat_context")?.value === "substitution_approval" ? "address" : "substitution";
    setMarks(null);
    let fresh: CaseView | undefined;
    if (await run("swap", async () => (fresh = await swapChat(c.id, next))) && fresh) {
      replaySample(fresh, "chat");
      openDesk(fresh.id);
    }
  }

  const consentSheet = (
    <ConsentSheet open={!!consent} ai={ai} onAnswer={answerConsent} onClose={() => { consent?.done(null); setConsent(null); }} />
  );
  const storyBox = (large: boolean) => (
    <div>
      <label htmlFor="story" className={large ? "font-serif text-xl" : "text-sm font-medium"}>{large ? T("Or tell it in your own words", "অথবা নিজের মতো করে বলুন") : T("Your story", "আপনার কথা")}</label>
      <Textarea
        id="story" rows={large ? 4 : 5} maxLength={STORY.max} value={story} onChange={(e) => write(e.target.value)} className="mt-3 bg-background text-base leading-relaxed"
        placeholder={T(
          "For example: I ordered a black headphone from a Facebook page on 5 December and paid by bKash. A blue one came. They say I agreed to it.",
          "যেমন: ৫ ডিসেম্বর ফেসবুক পেজ থেকে কালো হেডফোন অর্ডার করি, বিকাশে টাকা দিই। নীল একটা এসেছে। ওরা বলছে, আমি নাকি রাজি ছিলাম।",
        )}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" size="lg" className="h-12 px-5 text-base" disabled={story.trim().length < STORY.min || !!saving || story.trim() === (c?.story ?? "").trim()} onClick={() => void giveStory()}>
          {saving === "story" && <BusySpinner className="size-4" />}{large ? T("Read my story", "আমার কথা পড়ুন") : T("Save and read again", "সেভ করে আবার পড়ুন")}
        </Button>
        {ai && (!c || c.ai.allowed) && <VoiceButton caseId={ready} onText={(text) => write([story.trim(), text].filter(Boolean).join("\n"))} />}
      </div>
    </div>
  );

  // Nothing given yet
  if (!sheets.length && !(c?.story && id)) {
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl leading-tight text-balance sm:text-4xl">{T("Show us what happened", "কী হয়েছে, দেখান")}</h1>
        <p className="mt-3 max-w-xl text-lg leading-relaxed text-muted-foreground">
          {ai
            ? T("Give pictures of the chat, the order or the parcel. AI reads them in front of you. There is no form to fill in.", "চ্যাট, অর্ডার বা পার্সেলের ছবি দিন। আপনার সামনেই এআই পড়ে নেবে। কোনো ফরম পূরণ করতে হবে না।")
            : T("Give pictures of the chat, the order or the parcel. We read them and ask only what is missing.", "চ্যাট, অর্ডার বা পার্সেলের ছবি দিন। আমরা পড়ে নেব, শুধু যা নেই তা জিজ্ঞেস করব।")}
        </p>
        {!id && <ResumeCase forget className="mt-5" />}
        <div className="mt-7"><GiveProof large onFiles={onFiles} /></div>
        <div className="mt-9">{storyBox(true)}</div>
        <p className="mt-9 border-t border-border pt-5 text-muted-foreground">
          {T("Nothing at hand?", "হাতে কিছু নেই?")}{" "}
          <Link href="/demo" className="inline-flex min-h-11 items-center rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            {T("See an example first", "আগে একটি উদাহরণ দেখুন")}
          </Link>
        </p>
        {consentSheet}
      </div>
    );
  }

  const thread = current && current.state === "done" ? threadOf(current) : null;
  const at = current ? shots.findIndex((s) => s.key === current.key) + 1 : 0;
  const recorded = c?.evidence.find((e) => e.readBy?.savedAt)?.readBy?.savedAt;
  const unread = current?.ev && current.image && current.state === "done" && !current.ev.lines?.length && ai;
  const context = c?.facts.find((f) => f.key === "chat_context")?.value;

  return (
    <div>
      <header className="flex items-start justify-between gap-x-4">
        <div aria-live="polite" className="min-w-0">
          <h1 className="text-3xl leading-tight sm:text-4xl">
            {!allowed ? T("May we read these?", "এগুলো পড়তে পারি?") : reading ? (current?.lines.length || ai ? T("Reading", "পড়ছি") : T("Opening", "খুলছি")) : desk.thinking ? T("Putting it together", "মিলিয়ে দেখছি") : T("What we understood", "আমরা যা বুঝেছি")}
          </h1>
          <p className="mt-1.5 text-muted-foreground">
            {!allowed ? T("Nothing is read before you say yes.", "আপনি “হ্যাঁ” না বলা পর্যন্ত কিছু পড়া হবে না।")
              : reading && at > 0 ? fmt(T("Picture {i} of {n}", "{n}টির মধ্যে {i} নম্বর"), { i: num(at), n: num(shots.length) })
                : desk.thinking ? T("Comparing your story with the pictures.", "আপনার কথা আর ছবিগুলো মিলিয়ে দেখছি।")
                  : T("If something is wrong, tap the pencil and correct it.", "ভুল থাকলে পেনসিলে চাপ দিয়ে ঠিক করুন।")}
          </p>
        </div>
        {c?.fixture && (
          <div className="shrink-0">
            {desk.replay ? (
              <Button type="button" variant="outline" className="h-11" onClick={skipReplay}><FastForward aria-hidden />{T("Skip", "এগিয়ে যান")}</Button>
            ) : (
              <Button type="button" variant="outline" className="h-11" onClick={() => { setMarks(null); replaySample(c); openDesk(c.id); }}><RotateCcw aria-hidden />{T("Again", "আবার দেখুন")}</Button>
            )}
          </div>
        )}
      </header>
      {c?.fixture && (
        <p className="mt-2 text-sm text-muted-foreground">
          {T("Made-up example.", "বানানো উদাহরণ।")}{" "}
          {recorded && fmt(T("The AI’s real answers, recorded on {d}.", "এআইয়ের আসল উত্তর, {d} তারিখে রেকর্ড করা।"), { d: formatDateDisplay(recorded, lang) })}
        </p>
      )}

      <div className="mt-5 lg:mt-8 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12">
        {/* The picture */}
        <div ref={stageRef} className="scroll-mt-2 self-start lg:sticky lg:top-24">
          {current && (
            <>
              {current.image && current.url ? (
                <PictureStage
                  key={current.key}
                  url={current.url}
                  alt={current.kind ? bi(KIND_LABEL[current.kind]) : current.name}
                  lines={current.lines}
                  reading={current.state === "reading"}
                  marks={marks && marks.evidenceId === current.ev?.id ? marks.lines : undefined}
                  thread={thread}
                  className={cn("transition-[height] duration-300 lg:h-[min(66svh,42rem)]", busy ? "h-[36svh]" : "h-[44svh]")}
                />
              ) : (
                <div className="h-[46svh] overflow-y-auto rounded-xl border border-border bg-card p-5 lg:h-[min(66svh,42rem)]">
                  <p className="flex items-center gap-2 text-sm text-muted-foreground"><FileText aria-hidden className="size-4" />{current.name}</p>
                  <p className="mt-3 text-base leading-relaxed whitespace-pre-wrap">{current.ev?.pages.map((p) => p.text).join("\n\n")}</p>
                </div>
              )}
              <div className="mt-3 flex min-h-12 items-start justify-between gap-3">
                <Status sheet={current} ai={!!c?.ai.allowed || !!c?.fixture} allowed={allowed} onStart={async () => { const target = await ready(); if (target) enter(target); }} />
                {current.ev && current.state === "done" && !busy && (
                  <Button type="button" variant="ghost" className="h-11 shrink-0" aria-expanded={editing === current.key} onClick={() => { showShot(current.key); setEditing(editing === current.key ? null : current.key); }}>
                    <Pencil aria-hidden />{T("Correct", "ঠিক করুন")}
                  </Button>
                )}
              </div>
              {unread && !busy && c && (
                <Button
                  type="button" variant="outline" className="mt-1 h-11"
                  onClick={async () => {
                    const again = () => readAgain(current.ev!.id, current.name, fileUrl(c.id, current.ev!.id));
                    if (c.ai.allowed) return again();
                    const target = await new Promise<string | null>((done) => setConsent({ done }));
                    if (target) again();
                  }}
                >
                  {T("Read it with AI", "এআই দিয়ে পড়ুন")}
                </Button>
              )}
              {editing === current.key && c && current.ev && (
                <SheetText
                  key={current.ev.id + (current.ev.pages[0]?.text.length ?? 0)} c={c} ev={current.ev}
                  onPoint={(line) => setMarks({ evidenceId: current.ev!.id, lines: [line] })}
                  onGone={() => { dropShot(current.key); setEditing(null); setMarks(null); }}
                />
              )}
            </>
          )}
          {sheets.length > 0 && (
            <ul className={cn("no-scrollbar -mx-1 mt-3 flex gap-2.5 overflow-x-auto px-1 pt-1 pb-2", busy && "max-lg:hidden")}>
              {sheets.map((s) => <Thumb key={s.key} sheet={s} on={s.key === current?.key} onShow={() => { showShot(s.key); setMarks(null); setEditing(null); }} />)}
            </ul>
          )}
          {!desk.replay && !c?.fixture && <div className="mt-3"><GiveProof onFiles={onFiles} disabled={!!consent} /></div>}
        </div>

        {/* What it means */}
        <div className={cn("min-w-0 lg:mt-0", busy ? "mt-4" : "mt-9")}>
          {c && allowed && (
            <>
              <AnimatePresence initial={false}>
                {questions.length > 0 && (
                  <motion.div
                    ref={questionRef}
                    id="question"
                    className="scroll-mt-6 overflow-hidden"
                    initial={still ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={still ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                  >
                    <QuestionCard c={c} questions={questions} chat={chat} />
                    <div className="h-9" />
                  </motion.div>
                )}
              </AnimatePresence>
              <Understanding
                c={c} known={known} chat={chat} busy={busy} onPoint={point}
                onShowChat={() => { const s = sheets.find((x) => x.ev?.id === chat?.evidenceId); if (s) { showShot(s.key); setMarks(null); stageRef.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }); } }}
                claimExtra={c.fixture && !busy && (
                  <div className="mt-4 rounded-lg border border-dashed border-border px-4 py-3">
                    <p className="text-sm text-muted-foreground">
                      {context === "substitution_approval"
                        ? T("Here the same “yes” follows an offer of another item.", "এখানে একই “হ্যাঁ” এসেছে অন্য পণ্যের প্রস্তাবের পরে।")
                        : T("What if the seller had asked something else?", "বিক্রেতা যদি অন্য কথা জিজ্ঞেস করত?")}
                    </p>
                    <Button type="button" variant="outline" className="mt-2 h-11" disabled={!!saving} onClick={() => void tryOtherChat()}>
                      {saving === "swap" && <BusySpinner className="size-4" />}{T("Change the question", "প্রশ্ন বদলে দেখুন")}
                    </Button>
                  </div>
                )}
              />
              <details className="group mt-8 border-t border-border pt-4" open={!sheets.length || undefined}>
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-sm text-base font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                  {c.story ? T("Your story", "আপনার কথা") : T("Add something in words", "লিখে কিছু যোগ করুন")}
                  <span aria-hidden className="text-muted-foreground transition-transform duration-200 group-open:rotate-90"><ArrowRight className="size-4" /></span>
                </summary>
                <div className="pt-2">{storyBox(false)}</div>
              </details>
              <div className={cn("sticky bottom-0 z-20 -mx-5 mt-6 border-t border-border bg-background px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:mx-0 sm:px-0 sm:py-4", busy && "max-sm:hidden")}>
                {stage !== null ? <Working stage={stage} /> : (
                  <>
                    {questions.length > 0 && (
                      <Button type="button" size="lg" className="mb-2 h-12 w-full text-base sm:hidden" onClick={() => questionRef.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" })}>
                        {fmt(questions.length === 1 ? T("Answer one short question", "একটি ছোট প্রশ্নের উত্তর দিন") : T("Answer {n} short questions", "{n}টি ছোট প্রশ্নের উত্তর দিন"), { n: num(questions.length) })}
                      </Button>
                    )}
                    <Button
                      type="button" size="lg" variant={questions.length ? "outline" : "default"} disabled={busy || !!saving}
                      className="h-12 w-full px-6 text-base sm:h-13 sm:w-auto sm:text-lg" onClick={() => void finish()}
                    >
                      {busy ? T("Wait a moment", "একটু অপেক্ষা করুন") : questions.length > 1 ? T("Skip these, show me what to do", "এগুলো বাদ দিয়ে কী করব দেখান") : questions.length ? T("Skip this, show me what to do", "এটা বাদ দিয়ে কী করব দেখান") : T("That’s right, show me what to do", "ঠিক আছে, কী করব দেখান")}
                      {!busy && <ArrowRight aria-hidden />}
                    </Button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      {consentSheet}
    </div>
  );
}

/** One line under the picture: what is happening to it right now. */
function Status({ sheet, ai, allowed, onStart }: { sheet: Sheet; ai: boolean; allowed: boolean; onStart: () => void }) {
  const { T, bi, lang, fmt } = useI18n();
  const num = (n: number) => (lang === "bn" ? toBnDigits(n) : String(n));
  const last = sheet.lines.findLast((l) => l.role !== "shop")?.text;
  const noAi = <span className="block text-sm text-muted-foreground">{T("The AI’s limit is used up for now. We read it the simple way, so check it.", "এআইয়ের সীমা আপাতত শেষ। সাধারণভাবে পড়া হয়েছে, তাই একটু মিলিয়ে নিন।")}</span>;
  if (!allowed)
    return <Button type="button" className="h-11" onClick={onStart}>{T("Start reading", "পড়া শুরু করুন")}</Button>;
  if (sheet.state === "cooling") return <Cooling until={sheet.until ?? 0} />;
  if (sheet.state === "error")
    return (
      <div className="flex flex-wrap items-center gap-3" role="alert">
        <p className="text-risk">
          {sheet.error === "file-too-large" ? T("This file is too big.", "ফাইলটি বেশি বড়।")
            : sheet.error === "too-many-files" ? T("No room for more files.", "আর ফাইল রাখার জায়গা নেই।")
              : sheet.error === "unsupported-type" ? T("This kind of file cannot be read.", "এই ধরনের ফাইল পড়া যায় না।")
                : T("Could not read it. Check your internet.", "পড়া যায়নি। ইন্টারনেট দেখুন।")}
        </p>
        <Button type="button" variant="outline" className="h-11" onClick={() => retryShot(sheet.key)}>{T("Try again", "আবার চেষ্টা করুন")}</Button>
      </div>
    );
  if (sheet.state !== "done")
    return (
      <p className="flex min-w-0 items-start gap-2 pt-2 leading-snug">
        <span aria-hidden className="mt-1.5 size-2 shrink-0 animate-pulse rounded-full bg-primary" />
        <span className="line-clamp-2 min-w-0 break-words">
          {last ?? (sheet.state === "waiting" ? T("Next", "এরপর এটি") : ai && !sheet.plain ? T("AI is looking at it", "এআই দেখছে") : T("Reading without AI. This takes a little longer.", "এআই ছাড়া পড়ছি। একটু বেশি সময় লাগবে।"))}
        </span>
      </p>
    );
  const count = sheet.lines.filter((l) => !l.role).length;
  return (
    <p className="pt-2 text-sm text-muted-foreground">
      <span className="text-base font-medium text-foreground">{sheet.kind ? bi(KIND_LABEL[sheet.kind]) : sheet.name}</span>
      {count > 0 && <> · {fmt(T("{n} lines read by AI", "এআই {n} লাইন পড়েছে"), { n: num(count) })}</>}
      {!count && sheet.ev?.extraction === "failed" && <> · {T("could not be read", "পড়া যায়নি")}</>}
      {sheet.ev?.corrected && <> · {T("corrected by you", "আপনি ঠিক করেছেন")}</>}
      {sheet.plain && noAi}
    </p>
  );
}

function Cooling({ until }: { until: number }) {
  const { T, lang, fmt } = useI18n();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return (
    <p className="pt-2">
      {fmt(T("The AI is busy. It goes on by itself in {n} seconds.", "এআই এখন ব্যস্ত। {n} সেকেন্ড পর নিজেই আবার পড়বে।"), { n: lang === "bn" ? toBnDigits(left) : left })}
    </p>
  );
}

function Thumb({ sheet, on, onShow }: { sheet: Sheet; on: boolean; onShow: () => void }) {
  const { bi, T } = useI18n();
  const name = sheet.kind ? bi(KIND_LABEL[sheet.kind]) : T("Not read yet", "পড়া বাকি");
  return (
    <li className="w-16 shrink-0">
      <button type="button" onClick={onShow} aria-current={on || undefined} className="group block w-full rounded-lg text-left focus-visible:outline-none">
        <span
          className={cn(
            "relative block h-20 overflow-hidden rounded-lg border-2 bg-muted transition-[border-color,opacity] duration-200 group-focus-visible:ring-3 group-focus-visible:ring-ring",
            on ? "border-primary" : "border-border group-hover:border-foreground/30",
            (sheet.state === "waiting" || sheet.state === "cooling") && "opacity-55",
          )}
        >
          {sheet.image && sheet.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={sheet.url} alt="" className="size-full object-cover object-top" />
          ) : (
            <FileText aria-hidden className="absolute inset-0 m-auto size-6 text-muted-foreground" />
          )}
          {sheet.state === "done" && (
            <span className="absolute right-1 bottom-1 grid size-5 place-items-center rounded-full bg-reader text-white"><Check aria-hidden className="size-3.5" strokeWidth={3} /></span>
          )}
          {sheet.state === "reading" && <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 animate-pulse bg-reader" />}
          {sheet.state === "error" && <span className="absolute right-1 bottom-1 grid size-5 place-items-center rounded-full bg-risk text-sm font-semibold text-background">!</span>}
        </span>
        <span className="mt-1 block truncate text-[0.8125rem] leading-snug text-muted-foreground">{name}</span>
      </button>
    </li>
  );
}

/** The real steps of the analysis, as they happen. */
function Working({ stage }: { stage: number }) {
  const { T } = useI18n();
  const steps = [T("Checking your facts", "তথ্যগুলো মেলাচ্ছি"), T("Counting the days left", "কত দিন বাকি, গুনছি"), T("Comparing with the law", "আইনের সঙ্গে মেলাচ্ছি")];
  return (
    <ol role="status" className="grid gap-2 py-1 sm:grid-cols-3">
      {steps.map((s, i) => (
        <li key={s} className={cn("flex items-center gap-2 transition-opacity duration-200", i > stage && "opacity-45")}>
          {i < stage ? <Check aria-hidden className="size-4 text-primary" /> : i === stage ? <BusySpinner className="size-4" /> : <span aria-hidden className="size-4 rounded-full border-2 border-border" />}
          {s}
        </li>
      ))}
    </ol>
  );
}
