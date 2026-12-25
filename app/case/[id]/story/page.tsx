"use client";

import { Suspense, use, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BusyInline, BusyOverlay } from "@/components/busy-overlay";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { Options, QuestionStage, QuestionTitle } from "@/components/question-stage";
import { QuestionTop } from "@/components/question-top";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCase, useCaseAction } from "@/hooks/use-case";
import { formatDateDisplay } from "@/lib/bn-format";
import { patchCase, runIntake } from "@/lib/client";
import { addDaysIso, todayIso } from "@/lib/engines/deadline";
import { useI18n } from "@/lib/i18n/context";
import { isCalendarDate } from "@/lib/text";
import type { CaseView, FactKey } from "@/lib/types";

const FIRST = 3;
const LAST = 6;
type Facts = { key: FactKey; value: string }[];
type Said = "agreed" | "same" | "late" | "refused" | "silent" | "untold";

/** One tap answers two stored facts: what was already tried, and the reason given. */
const saidFacts = (said: Said, daraz: boolean): Facts => {
  const reason = { agreed: "substitute_approved", same: "item_as_described", late: "outside_window", refused: "other", silent: "none", untold: "none" }[said];
  const action = said === "untold" ? "none" : !daraz ? "seller_contacted" : said === "silent" ? "platform_return_pending" : "platform_return_rejected";
  return [{ key: "prior_action", value: action }, { key: "rejection_reason", value: reason }];
};

function Questions({ data }: { data: CaseView }) {
  const { T, lang } = useI18n();
  const id = data.id;
  const router = useRouter();
  const asked = Number(useSearchParams().get("q"));
  const q = asked >= FIRST && asked <= LAST ? asked : FIRST;
  const [back, setBack] = useState(false);
  const { busy, run } = useCaseAction(id);
  const fact = (k: FactKey) => data.facts.find((f) => f.key === k)?.value ?? "";
  const daraz = data.channel === "daraz";

  const [ordered, setOrdered] = useState(fact("item_ordered"));
  const [received, setReceived] = useState(fact("item_received"));
  const [date, setDate] = useState(fact("delivery_date"));
  const [story, setStory] = useState(data.story);
  const today = todayIso();
  const dateOk = isCalendarDate(date) && date <= today && date >= "2015-01-01";

  const draft: { facts?: Facts; story?: string } | null =
    q === 3 && (ordered.trim() !== fact("item_ordered") || received.trim() !== fact("item_received"))
      ? { facts: [{ key: "item_ordered", value: ordered.trim() }, { key: "item_received", value: received.trim() }] }
      : q === 4 && dateOk && date !== fact("delivery_date")
        ? { facts: [{ key: "delivery_date", value: date }] }
        : q === 6 && story !== data.story
          ? { story }
          : null;
  const draftKey = draft ? JSON.stringify(draft) : "";
  const queue = useRef<Promise<boolean>>(Promise.resolve(true));

  // The phone may close the page mid-sentence; keepalive lets this last save finish.
  useEffect(() => {
    if (!draftKey) return;
    const keep = () =>
      void fetch(`/api/cases/${id}`, { method: "PATCH", keepalive: true, headers: { "content-type": "application/json" }, body: draftKey }).catch(() => {});
    window.addEventListener("pagehide", keep);
    return () => window.removeEventListener("pagehide", keep);
  }, [id, draftKey]);

  const save = (body: { facts?: Facts; story?: string } | null) => {
    if (body) queue.current = queue.current.then(() => run("save", () => patchCase(id, body)));
    return queue.current;
  };

  const go = (n: number) => {
    setBack(n < q);
    if (n < FIRST) router.push("/demo?own=1");
    else router.push(n > LAST ? `/case/${id}/documents` : `/case/${id}/story?q=${n}`);
  };

  async function next(body = draft) {
    if (!(await save(body))) return;
    // The story is read here, so what it says can fill gaps on the check screen.
    if (q === LAST && story.trim() && (body?.story !== undefined || !data.facts.some((f) => f.source === "model"))) await run("read", () => runIntake(id));
    go(q + 1);
  }

  const said = (Object.keys({ agreed: 1, same: 1, late: 1, refused: 1, silent: 1, untold: 1 }) as Said[]).find((s) =>
    saidFacts(s, daraz).every((f) => fact(f.key) === f.value)) ?? null;

  const nextRow = (skip: string, disabled?: boolean) => (
    <div className="mt-8 flex flex-col gap-2 sm:flex-row-reverse sm:justify-end sm:gap-4">
      <Button size="lg" className="h-14 px-8 text-lg sm:h-14" disabled={disabled || busy === "read"} onClick={() => void next()}>
        {busy === "read" ? <BusyInline label={T("Reading…", "পড়ছি…")} className="[&_svg]:text-current" /> : T("Continue", "এগিয়ে যান")}
      </Button>
      <Button size="lg" variant="ghost" className="h-12 text-base sm:h-14" disabled={busy === "read"} onClick={() => go(q + 1)}>{skip}</Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl">
      <QuestionTop n={q} onBack={() => { void save(draft); go(q - 1); }} />
      <QuestionStage id={q} back={back}>
        {q === 3 && (
          <>
            <QuestionTitle hint={T("Short is fine. Colour, model or size helps.", "ছোট করে লিখলেই হবে। রং, মডেল বা সাইজ লিখলে ভালো।")}>{T("What did you want, and what came?", "কী চেয়েছিলেন, কী এসেছে?")}</QuestionTitle>
            <div className="grid gap-6">
              {([
                ["ordered", T("I ordered", "আমি চেয়েছিলাম"), ordered, setOrdered, T("Example: black phone, 128 GB", "যেমন: কালো ফোন, ১২৮ জিবি")],
                ["received", T("I received", "আমি পেয়েছি"), received, setReceived, T("Example: blue phone, 64 GB", "যেমন: নীল ফোন, ৬৪ জিবি")],
              ] as const).map(([key, label, value, set, example]) => (
                <div key={key}>
                  <label htmlFor={key} className="text-lg font-medium">{label}</label>
                  <Input id={key} className="mt-2 h-14 text-lg" maxLength={200} value={value} placeholder={example} onChange={(e) => set(e.target.value)} onBlur={() => void save(draft)} />
                </div>
              ))}
            </div>
            {nextRow(T("I will write it later", "পরে লিখব"), !ordered.trim() || !received.trim())}
          </>
        )}

        {q === 4 && (
          <>
            <QuestionTitle hint={T("There is a last date to complain. We count it from this day.", "অভিযোগের একটা শেষ দিন আছে। এই দিন থেকে সেটা গুনি।")}>{T("When did you get it?", "কবে হাতে পেয়েছেন?")}</QuestionTitle>
            <div className="flex flex-wrap gap-2">
              {([[0, T("Today", "আজ")], [1, T("Yesterday", "গতকাল")], [7, T("7 days ago", "৭ দিন আগে")]] as const).map(([n, label]) => {
                const v = addDaysIso(today, -n);
                return <Button key={n} type="button" variant="outline" className={date === v ? "h-12 border-primary bg-primary/10 text-base sm:h-12 dark:border-primary dark:bg-primary/10" : "h-12 text-base sm:h-12"} aria-pressed={date === v} onClick={() => setDate(v)}>{label}</Button>;
              })}
            </div>
            <label htmlFor="date" className="mt-6 block text-lg font-medium">{T("Or pick the date", "অথবা তারিখ বেছে নিন")}</label>
            <Input id="date" type="date" className="mt-2 h-14 text-lg" min="2015-01-01" max={today} value={date} aria-invalid={!!date && !dateOk} aria-describedby="date-note" onChange={(e) => setDate(e.target.value)} />
            <p id="date-note" className="mt-2 min-h-6 text-base" aria-live="polite">
              {date && !dateOk ? <span className="text-[var(--risk)]">{T("Enter a full date that is not in the future.", "পুরো তারিখ দিন। ভবিষ্যতের তারিখ হবে না।")}</span> : dateOk ? formatDateDisplay(date, lang) : ""}
            </p>
            {nextRow(T("I don't know", "জানি না"), !dateOk)}
          </>
        )}

        {q === 5 && (
          <>
            <QuestionTitle hint={T("Choose the closest one.", "যেটা সবচেয়ে কাছাকাছি, সেটা বেছে নিন।")}>
              {daraz ? T("What did Daraz or the seller say?", "দারাজ বা বিক্রেতা কী বলেছে?") : T("What did the seller say?", "বিক্রেতা কী বলেছে?")}
            </QuestionTitle>
            <Options
              value={said}
              busy={!!busy}
              onPick={(s) => void next({ facts: saidFacts(s, daraz) })}
              options={[
                { value: "agreed", label: T("“You agreed to it”", "“আপনি রাজি ছিলেন”"), hint: T("They say I accepted a different item", "বলছে, আমি অন্য পণ্য নিতে রাজি হয়েছি") },
                { value: "same", label: T("“We sent the right one”", "“ঠিক পণ্যই দিয়েছি”") },
                { value: "late", label: T("“The time is over”", "“সময় শেষ হয়ে গেছে”") },
                { value: "refused", label: T("Refused for another reason", "অন্য কারণে মানা করেছে") },
                { value: "silent", label: T("No answer yet", "এখনো উত্তর দেয়নি") },
                { value: "untold", label: daraz ? T("I have not asked for a return yet", "আমি এখনো রিটার্ন চাইনি") : T("I have not told them yet", "আমি এখনো জানাইনি") },
              ]}
            />
            <Button size="lg" variant="ghost" className="mt-4 h-12 text-base" disabled={!!busy} onClick={() => go(6)}>{T("I don't know", "জানি না")}</Button>
          </>
        )}

        {q === 6 && (
          <>
            <QuestionTitle hint={T("Write as you would tell a friend. Bangla, English or Banglish.", "বন্ধুকে যেভাবে বলতেন, সেভাবেই লিখুন। বাংলা, ইংরেজি বা বাংলিশ, সবই চলবে।")}>{T("Anything else we should know?", "আর কিছু বলতে চান?")}</QuestionTitle>
            <label htmlFor="story" className="sr-only">{T("Your story", "আপনার কথা")}</label>
            <Textarea id="story" className="min-h-48 text-lg leading-relaxed" maxLength={4000} value={story} onChange={(e) => setStory(e.target.value)} onBlur={() => void save(draft)}
              placeholder={T("Example: The seller only asked for my address and I said yes. Now they say I agreed to the blue one.", "যেমন: বিক্রেতা শুধু ঠিকানা জানতে চেয়েছিল, আমি হ্যাঁ বলেছি। এখন বলছে আমি নীলটা নিতে রাজি ছিলাম।")} />
            <p className="mt-2 text-sm text-muted-foreground">{T("Do not write your NID, PIN or OTP.", "এনআইডি, পিন বা ওটিপি লিখবেন না।")}</p>
            {nextRow(T("Nothing more to say", "আর কিছু নেই"), !story.trim())}
          </>
        )}
      </QuestionStage>
      <BusyOverlay open={busy === "read"} title={T("Reading your story…", "আপনার কথা পড়ছি…")} />
    </div>
  );
}

export default function StoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, loading, error } = useCase(id);
  if (loading) return <CaseLoading />;
  if (error || !data) return <CaseMissing />;
  return <Suspense fallback={<CaseLoading />}><Questions data={data} /></Suspense>;
}
