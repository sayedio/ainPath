"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { LetterBody } from "@/components/letter-body";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

/** The words to send, on paper. A long letter starts folded, so the buttons stay in view. */
export function Words({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  const { T } = useI18n();
  const long = text.length > 420;
  const [open, setOpen] = useState(false);
  return (
    <section aria-label={title} className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex min-h-12 items-center justify-between gap-4 border-b border-border px-5">
        <h2 className="font-sans text-sm font-normal tracking-normal text-muted-foreground">{title}</h2>
        {children}
      </div>
      <div className={cn("relative px-5 py-5 leading-relaxed", long && !open && "max-h-52 overflow-hidden")}>
        <div className="grid gap-3"><LetterBody text={text} /></div>
        {long && !open && <span aria-hidden className="absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-card to-transparent" />}
      </div>
      {long && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-12 w-full items-center justify-center gap-1.5 border-t border-border font-medium text-primary hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset">
          {open ? T("Show less", "কম দেখুন") : T("Read all of it", "পুরোটা পড়ুন")}<ChevronDown aria-hidden className={cn("size-4 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} />
        </button>
      )}
    </section>
  );
}
