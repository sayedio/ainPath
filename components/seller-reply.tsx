"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n/context";
import { readSellerReply, replyAdvice, REPLY_KINDS, type ReplyKind } from "@/lib/seller-reply";
import { cn } from "@/lib/utils";

/** Paste what the seller wrote back: what it means, what to do, and what to answer. Works offline. */
export function SellerReply({ chatContext }: { chatContext?: string }) {
  const { T, bi } = useI18n();
  const [text, setText] = useState("");
  const [kind, setKind] = useState<ReplyKind | null>(null);
  const [read, setRead] = useState(false);
  const advice = kind && replyAdvice(kind, chatContext);

  return (
    <section className="mt-10 rounded-xl border border-border bg-card p-4 sm:p-6" aria-labelledby="reply-title">
      <h2 id="reply-title" className="font-serif text-xl">{T("Did the seller write back?", "বিক্রেতা উত্তর দিয়েছে?")}</h2>
      <label htmlFor="reply" className="mt-1 block text-sm text-muted-foreground">{T("Paste their message. We tell you what it means and what to answer.", "ওদের বার্তাটি এখানে দিন। মানে কী আর কী উত্তর দেবেন, বলে দেব।")}</label>
      <Textarea id="reply" className="mt-3 min-h-24 bg-background/60 text-base" maxLength={2000} value={text} placeholder={T("Example: Sorry, we do not take returns.", "যেমন: দুঃখিত, পণ্য ফেরত নেওয়া হয় না।")} onChange={(e) => { setText(e.target.value); setRead(false); setKind(null); }} />
      {!read && (
        <Button size="lg" variant="outline" className="mt-3 h-11 px-4" disabled={!text.trim()} onClick={() => { setKind(readSellerReply(text)); setRead(true); }}>
          {T("What does it mean?", "এর মানে কী?")}
        </Button>
      )}
      <div aria-live="polite">
        {read && (
          <div className="mt-5 animate-in duration-200 fade-in motion-reduce:animate-none">
            <p className="text-base">{kind ? T("We read it like this. Wrong? Tap the right one.", "আমরা এভাবে বুঝেছি। ভুল হলে ঠিকটা চাপুন।") : T("We are not sure what they mean. Which is closest?", "ঠিক বুঝতে পারিনি। কোনটা সবচেয়ে কাছাকাছি?")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {REPLY_KINDS.map((k) => (
                <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)} className={cn("min-h-11 rounded-lg border px-3 text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", kind === k.id ? "border-primary bg-primary/10 font-medium" : "border-border bg-background/60 hover:border-foreground/20")}>
                  {bi(k.label)}
                </button>
              ))}
            </div>
          </div>
        )}
        {read && advice && (
          <div key={kind} className="mt-6 animate-in duration-200 fade-in motion-reduce:animate-none">
            <p className="text-lg font-medium">{bi(advice.meaning)}</p>
            <p className="mt-1.5 text-base leading-relaxed text-muted-foreground">{bi(advice.next)}</p>
            <p className="mt-4 max-w-xl rounded-xl rounded-br-sm border border-primary/40 bg-primary/10 px-5 py-4 text-base leading-relaxed">{bi(advice.answer)}</p>
            <CopyButton key={kind} size="lg" className="mt-3 h-11 px-4" text={bi(advice.answer)} label={T("Copy this answer", "এই উত্তর কপি করুন")} />
          </div>
        )}
      </div>
    </section>
  );
}
