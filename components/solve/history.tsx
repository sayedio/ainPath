"use client";

import { ChevronDown } from "lucide-react";
import { PdfButton } from "@/components/solve/pdf-button";
import { formatDateDisplay } from "@/lib/bn-format";
import { useI18n } from "@/lib/i18n/context";
import { NOTE_TEXT, OFF_TOPIC } from "@/lib/labels";
import type { CaseView } from "@/lib/types";

/** Everything said so far, folded away. The screen above only ever shows what matters now. */
export function History({ c }: { c: CaseView }) {
  const { T, bi, lang } = useI18n();
  const chat = c.chat ?? [];
  if (!chat.length) return null;
  return (
    <details className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">{T("Everything so far", "এ পর্যন্ত যা যা হয়েছে")}<ChevronDown aria-hidden className="size-5 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" /></summary>
      <ol className="grid gap-5 pt-2 pb-5">
        {chat.map((m) => (
          <li key={m.id} className="grid gap-1 border-l-2 border-border pl-4 leading-relaxed break-words">
            <span className="text-sm text-muted-foreground">
              {m.role === "bot" ? T("AI", "এআই") : m.role === "note" ? T("Your choice", "আপনার বাছাই") : m.storeText && m.storeText.trim() === m.text.trim() ? T("They wrote", "ওরা লিখেছে") : T("You wrote", "আপনি লিখেছেন")} · {formatDateDisplay(m.at.slice(0, 10), lang)}{m.changeStatus === "undone" && ` · ${T("taken back", "ফিরিয়ে নিয়েছেন")}`}
            </span>
            <p className="whitespace-pre-wrap">{m.offTopic ? bi(OFF_TOPIC) : m.role === "note" ? bi(NOTE_TEXT[m.text] ?? NOTE_TEXT.solved) : m.meaning || m.text}</p>
            {m.route && <p className="text-sm text-primary">→ {bi(m.route.after)}</p>}
          </li>
        ))}
      </ol>
      <PdfButton c={c} variant="outline" className="mb-4 h-11 px-5">{T("Download as PDF", "PDF নামান")}</PdfButton>
    </details>
  );
}
