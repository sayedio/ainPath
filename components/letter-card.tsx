"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { BusyInline } from "@/components/busy-overlay";
import { CopyButton } from "@/components/copy-button";
import { LetterBody } from "@/components/letter-body";
import { ReporterDetailsModal } from "@/components/reporter-details-modal";
import { Stamp } from "@/components/stamp";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCaseAction } from "@/hooks/use-case";
import { patchCase } from "@/lib/client";
import { letterTargets, plainLetter } from "@/lib/letter-text";
import { useI18n } from "@/lib/i18n/context";
import type { CaseView, Lang, LetterTarget } from "@/lib/types";
import { cn } from "@/lib/utils";

const canShare = () => typeof navigator !== "undefined" && "share" in navigator;

/** The message and letters the buyer sends: read, change, copy or share. Files still need approval. */
export function LetterCard({ data, first }: { data: CaseView; first?: LetterTarget }) {
  const { T, lang } = useI18n();
  const { busy, run } = useCaseAction(data.id);
  const targets = letterTargets(data);
  const [target, setTarget] = useState<LetterTarget>(first && targets.includes(first) ? first : targets[0]);
  const [letterLang, setLetterLang] = useState<Lang>(lang);
  const [edit, setEdit] = useState<string | null>(null);
  const [details, setDetails] = useState(false);
  const key = `${target}_${letterLang}` as const;
  const text = data.drafts[key] ?? "";
  const edited = !!data.letters?.[key];

  const pill = (on: boolean) =>
    cn(
      "min-h-11 rounded-lg border px-3 text-base transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50 sm:min-h-10",
      on ? "border-primary bg-primary/8 font-medium" : "border-border bg-card hover:border-foreground/20"
    );

  return (
    <section className="mt-8 rounded-xl border border-border bg-card">
      <div className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-xl">{T("Copy and send", "কপি করে পাঠান")}</h2>
          {edited && <Stamp tone="review">{T("Changed by you", "আপনি বদলেছেন")}</Stamp>}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {T("Written from your own answers. Read it first, and change anything that is not right.", "আপনার উত্তর থেকেই লেখা। আগে পড়ুন, কিছু ঠিক না থাকলে বদলান।")}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {targets.length > 1 &&
            targets.map((x) => (
              <button key={x} type="button" aria-pressed={target === x} disabled={edit !== null} className={pill(target === x)} onClick={() => setTarget(x)}>
                {x === "platform" ? T("Letter to Daraz", "দারাজকে চিঠি") : x === "seller" ? T("Message to the seller", "বিক্রেতাকে বার্তা") : T("Consumer complaint", "ভোক্তা অধিদপ্তরে অভিযোগ")}
              </button>
            ))}
          {targets.length > 1 && <span className="h-0 basis-full" />}
          {(["bn", "en"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={letterLang === l} disabled={edit !== null} className={pill(letterLang === l)} onClick={() => setLetterLang(l)}>
              {l === "bn" ? "বাংলা" : "English"}
            </button>
          ))}
        </div>
      </div>

      <div className="border-y border-border bg-background/60 px-4 py-6 sm:px-10">
        {edit === null ? (
          <article lang={letterLang} className="mx-auto grid max-h-[32rem] max-w-2xl gap-4 overflow-auto leading-relaxed" tabIndex={0} aria-label={T("Letter", "চিঠি")}>
            <LetterBody text={text} />
          </article>
        ) : (
          <Textarea lang={letterLang} aria-label={T("Change the letter", "চিঠি বদলান")} className="min-h-96 bg-card" maxLength={8000} value={edit} onChange={(e) => setEdit(e.target.value)} />
        )}
      </div>

      <div className="p-4 sm:p-6">
        <div className="flex flex-wrap gap-2">
          {edit === null ? (
            <>
              <CopyButton key={key} text={text} label={T("Copy", "কপি করুন")} />
              {canShare() && (
                <Button variant="outline" onClick={() => void navigator.share({ text: plainLetter(text) }).catch(() => {})}>
                  <Share2 aria-hidden />{T("Share", "শেয়ার করুন")}
                </Button>
              )}
              <Button variant="ghost" onClick={() => setEdit(text)}>{T("Change the text", "লেখা বদলান")}</Button>
              {edited ? (
                <Button variant="ghost" disabled={!!busy} onClick={() => void run("reset", () => patchCase(data.id, { letter: { target, lang: letterLang, text: null } }))}>
                  {T("Undo my changes", "আমার বদল বাদ দিন")}
                </Button>
              ) : target !== "seller" && (
                <Button variant="ghost" onClick={() => setDetails(true)}>
                  {data.reporter ? T("Change my name and phone", "আমার নাম ও ফোন বদলান") : T("Add my name and phone", "আমার নাম ও ফোন বসান")}
                </Button>
              )}
            </>
          ) : (
            <>
              <Button
                disabled={!!busy || !edit.trim()}
                onClick={async () => {
                  if (edit === text || (await run("letter", () => patchCase(data.id, { letter: { target, lang: letterLang, text: edit } })))) setEdit(null);
                }}
              >
                {busy === "letter" ? <BusyInline label={T("Saving…", "সংরক্ষণ হচ্ছে…")} /> : T("Save the letter", "চিঠি সংরক্ষণ করুন")}
              </Button>
              <Button variant="ghost" onClick={() => setEdit(null)}>{T("Cancel", "বাতিল")}</Button>
            </>
          )}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {T("Nothing has been sent. You send it yourself.", "এখনো কোথাও কিছু পাঠানো হয়নি। আপনি নিজে পাঠাবেন।")}
        </p>
      </div>

      <ReporterDetailsModal
        open={details}
        initial={data.reporter}
        busy={busy === "who"}
        submitLabel={T("Put this in the letter", "চিঠিতে বসান")}
        busyLabel={T("Saving…", "সংরক্ষণ হচ্ছে…")}
        onOpenChange={setDetails}
        onSubmit={async (reporter) => {
          if (await run("who", () => patchCase(data.id, { reporter }))) setDetails(false);
        }}
      />
    </section>
  );
}
