"use client";

import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { BusySpinner } from "@/components/busy-overlay";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { readReply } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import { forReading } from "@/lib/image-compress";
import { readSellerReply, replyAdvice, REPLY_KINDS, type ReplyKind } from "@/lib/seller-reply";
import type { CaseView } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * What the seller wrote back: what it means, what to do, and what to answer. Known wordings are read on
 * the phone itself, even offline. AI is asked only when those rules do not understand, or for a screenshot.
 */
export function SellerReply({ c }: { c: CaseView }) {
  const { T, bi, fmt } = useI18n();
  const [text, setText] = useState("");
  const [kind, setKind] = useState<ReplyKind | null>(null);
  const [read, setRead] = useState<{ by: "rules" | "ai"; quote?: string } | null>(null);
  const [busy, setBusy] = useState<"text" | "picture" | null>(null);
  const pick = useRef<HTMLInputElement>(null);
  const advice = kind && replyAdvice(kind, c.facts.find((f) => f.key === "chat_context")?.value);

  async function understand() {
    const known = readSellerReply(text);
    if (known || !c.ai.allowed) {
      setKind(known);
      setRead({ by: "rules" });
      return;
    }
    setBusy("text");
    const out = await readReply(c.id, { text }).catch(() => null);
    setKind(out?.kind ?? null);
    setRead({ by: out?.by ?? "rules", quote: out?.quote });
    setBusy(null);
  }

  async function picture(file: File) {
    setBusy("picture");
    try {
      const out = await readReply(c.id, { file: await forReading(file).catch(() => file) });
      setText(out.text);
      setKind(out.kind);
      setRead({ by: out.by, quote: out.quote });
    } catch (e) {
      toast.error(e instanceof Error && e.message === "ai-busy"
        ? T("The AI is busy. Try again in a minute, or paste the words.", "এআই এখন ব্যস্ত। এক মিনিট পর আবার দিন, অথবা লেখাটা পেস্ট করুন।")
        : T("Could not find their message in the picture. Paste the words instead.", "ছবিতে ওদের বার্তা পাওয়া যায়নি। লেখাটা পেস্ট করুন।"));
    }
    setBusy(null);
  }

  return (
    <section aria-labelledby="reply-title" className="sheet rounded-2xl border border-border bg-card p-5 sm:p-8">
      <h2 id="reply-title" className="text-2xl">{T("Did they answer?", "ওরা উত্তর দিয়েছে?")}</h2>
      <label htmlFor="reply" className="mt-1 block text-muted-foreground">{T("Paste their message. We say what it means and what to write back.", "ওদের বার্তাটি দিন। মানে কী আর কী লিখবেন, বলে দেব।")}</label>
      <Textarea
        id="reply" rows={2} maxLength={2000} value={text} className="mt-4 bg-background text-base" placeholder={T("For example: Sorry, no return.", "যেমন: দুঃখিত, ফেরত নেওয়া হয় না।")}
        onChange={(e) => { setText(e.target.value); setRead(null); setKind(null); }}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" size="lg" className="h-12 px-6 text-base" disabled={!text.trim() || !!busy || !!read} onClick={() => void understand()}>
          {busy === "text" && <BusySpinner className="size-4" />}{T("What does it mean?", "এর মানে কী?")}
        </Button>
        {c.ai.allowed && (
          <>
            <input ref={pick} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void picture(f); e.target.value = ""; }} />
            <Button type="button" size="lg" variant="outline" className="h-12 px-5 text-base" disabled={!!busy} onClick={() => pick.current?.click()}>
              {busy === "picture" ? <BusySpinner className="size-4" /> : <ImagePlus aria-hidden />}{T("Give a screenshot", "স্ক্রিনশট দিন")}
            </Button>
          </>
        )}
      </div>
      <div aria-live="polite">
        {read && (
          <div className="mt-7 grid animate-in gap-x-10 gap-y-6 duration-300 fade-in motion-reduce:animate-none lg:grid-cols-2">
            <div>
              {advice ? (
                <>
                  <p className="font-serif text-xl leading-snug">{bi(advice.meaning)}</p>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{bi(advice.next)}</p>
                  {read.by === "ai" && read.quote && <p className="mt-2 text-sm text-muted-foreground">{fmt(T("The AI went by these words: “{q}”", "এআই এই কথাটা দেখে বুঝেছে: “{q}”"), { q: read.quote })}</p>}
                </>
              ) : <p className="font-serif text-xl leading-snug">{T("We are not sure what they mean. Which is closest?", "ঠিক বুঝতে পারিনি। কোনটা সবচেয়ে কাছাকাছি?")}</p>}
              <p className={cn("mt-5 text-sm text-muted-foreground", !advice && "sr-only")}>{T("Read it wrong? Tap the right one.", "ভুল বুঝেছি? ঠিকটা চাপুন।")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {REPLY_KINDS.map((k) => (
                  <button
                    key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}
                    className={cn("min-h-11 rounded-lg border px-3 text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", kind === k.id ? "border-primary bg-primary/15 font-medium" : "border-border bg-background hover:border-primary/60")}
                  >
                    {bi(k.label)}
                  </button>
                ))}
              </div>
            </div>
            {advice && (
              <div key={kind} className="animate-in duration-300 fade-in motion-reduce:animate-none">
                <p className="text-sm text-muted-foreground">{T("Write this back", "এই উত্তর দিন")}</p>
                <p className="mt-2 rounded-xl rounded-br-sm border border-primary/40 bg-primary/10 px-5 py-4 leading-relaxed">{bi(advice.answer)}</p>
                <CopyButton key={kind} size="lg" className="mt-3 h-12 px-6 text-base" text={bi(advice.answer)} label={T("Copy this answer", "উত্তরটা কপি করুন")} />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
