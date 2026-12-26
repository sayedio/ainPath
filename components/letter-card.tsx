"use client";

import { useState } from "react";
import { Pencil, Share2, UserRound } from "lucide-react";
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

/** Every letter for this case: pick who it is for, read it, change it, copy it. */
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
  const name = { platform: T("Daraz", "দারাজ"), seller: T("The seller", "বিক্রেতা"), dncrp: T("Consumer directorate", "ভোক্তা অধিদপ্তর") };

  return (
    <section aria-labelledby="letters-t">
      <h2 id="letters-t" className="sr-only">{T("Letters", "চিঠি")}</h2>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div role="group" aria-label={T("Who is it for?", "কার জন্য?")} className="flex flex-wrap gap-x-7 gap-y-1 max-sm:w-full">
          {targets.map((x) => (
            <button
              key={x} type="button" aria-pressed={target === x} disabled={edit !== null} onClick={() => setTarget(x)}
              className={cn("min-h-12 border-b-2 font-serif text-xl transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50", target === x ? "border-primary" : "border-transparent text-muted-foreground hover:text-foreground")}
            >
              {name[x]}
            </button>
          ))}
        </div>
        <div role="group" aria-label={T("Language of the letter", "চিঠির ভাষা")} className="flex rounded-lg border border-border p-0.5">
          {(["bn", "en"] as const).map((l) => (
            <button
              key={l} type="button" aria-pressed={letterLang === l} disabled={edit !== null} onClick={() => setLetterLang(l)}
              className={cn("min-h-10 rounded-md px-4 text-sm transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50", letterLang === l ? "bg-secondary font-medium" : "text-muted-foreground hover:text-foreground")}
            >
              {l === "bn" ? "বাংলা" : "English"}
            </button>
          ))}
        </div>
      </div>

      {edit === null ? (
        <article key={key} lang={letterLang} aria-label={T("Letter", "চিঠি")} className="mt-5 animate-in rounded-md bg-[#fbfaf6] px-6 py-8 text-[#1d2430] shadow-[0_18px_40px_-24px_rgb(0_0_0/0.6)] duration-300 fade-in motion-reduce:animate-none sm:px-14 sm:py-14">
          {edited && <Stamp tone="review" className="mb-5">{T("Changed by you", "আপনি বদলেছেন")}</Stamp>}
          <div className="grid gap-4 leading-relaxed"><LetterBody text={text} /></div>
        </article>
      ) : (
        <Textarea lang={letterLang} aria-label={T("Change the letter", "চিঠি বদলান")} className="mt-5 min-h-[28rem] bg-card p-5 text-base leading-relaxed" maxLength={8000} value={edit} onChange={(e) => setEdit(e.target.value)} />
      )}

      <div className="contents sm:mt-5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
        {edit === null ? (
          <>
            <div className="sticky bottom-0 z-20 -mx-5 mt-5 border-t border-border bg-background px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:m-0 sm:mr-2 sm:border-0 sm:p-0">
              <CopyButton key={key} size="lg" className="h-12 px-6 text-base max-sm:w-full" text={plainLetter(text)} label={T("Copy this letter", "এই চিঠি কপি করুন")} />
            </div>
            <div className="flex flex-wrap gap-x-1 max-sm:-mx-2.5 max-sm:pt-2">
            <Button variant="ghost" className="h-11" onClick={() => setEdit(text)}><Pencil aria-hidden />{T("Change it", "লেখা বদলান")}</Button>
            {edited ? (
              <Button variant="ghost" className="h-11" disabled={!!busy} onClick={() => void run("reset", () => patchCase(data.id, { letter: { target, lang: letterLang, text: null } }))}>
                {T("Undo my changes", "আমার বদল বাদ দিন")}
              </Button>
            ) : target !== "seller" && (
              <Button variant="ghost" className="h-11" onClick={() => setDetails(true)}><UserRound aria-hidden />{data.reporter ? T("Change my name", "নাম বদলান") : T("Put in my name", "আমার নাম বসান")}</Button>
            )}
            {canShare() && (
              <Button variant="ghost" className="h-11" onClick={() => void navigator.share({ text: plainLetter(text) }).catch(() => {})}><Share2 aria-hidden />{T("Share", "শেয়ার")}</Button>
            )}
            </div>
          </>
        ) : (
          <div className="sticky bottom-0 z-20 -mx-5 mt-5 flex flex-wrap gap-2 border-t border-border bg-background px-5 py-3 sm:static sm:m-0 sm:border-0 sm:p-0">
            <Button
              size="lg" className="h-12 px-6 text-base" disabled={!!busy || !edit.trim()}
              onClick={async () => {
                if (edit === text || (await run("letter", () => patchCase(data.id, { letter: { target, lang: letterLang, text: edit } })))) setEdit(null);
              }}
            >
              {busy === "letter" ? <BusyInline label={T("Saving…", "সংরক্ষণ হচ্ছে…")} /> : T("Keep my changes", "বদল রেখে দিন")}
            </Button>
            <Button variant="ghost" className="h-12" onClick={() => setEdit(null)}>{T("Cancel", "বাতিল")}</Button>
          </div>
        )}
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
