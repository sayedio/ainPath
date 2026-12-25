"use client";

import { useState } from "react";
import { ArrowLeftRight, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCaseAction } from "@/hooks/use-case";
import { deleteDocument, patchDocument } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import { KIND_LABEL } from "@/lib/labels";
import type { CaseView, Evidence, EvidenceKind } from "@/lib/types";

const KINDS: EvidenceKind[] = ["chat", "order", "delivery", "rejection", "receipt", "terms", "other"];

/** Everything that was read from one picture. Any line can be put right, and the case is worked out again. */
export function SheetText({ c, ev, onPoint, onGone }: { c: CaseView; ev: Evidence; onPoint: (line: number) => void; onGone: () => void }) {
  const { T, bi } = useI18n();
  const { busy, run } = useCaseAction(c.id);
  const [line, setLine] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [sure, setSure] = useState(false);
  const chat = ev.kind === "chat";
  const page = ev.pages[0];
  const [whole, setWhole] = useState(page?.text ?? "");

  return (
    <div className="mt-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="grid gap-1 text-sm text-muted-foreground">
          {T("This is", "এটা")}
          <select
            value={ev.kind}
            disabled={!!busy}
            onChange={(e) => void run("kind", () => patchDocument(c.id, { evidenceId: ev.id, kind: e.target.value as EvidenceKind }))}
            className="h-11 rounded-lg border border-input bg-background px-3 text-base text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {KINDS.map((k) => <option key={k} value={k}>{bi(KIND_LABEL[k])}</option>)}
          </select>
        </label>
        <Button
          type="button" variant={sure ? "destructive" : "ghost"} className="h-11" disabled={!!busy}
          onClick={async () => {
            if (!sure) return setSure(true);
            if (await run("delete", () => deleteDocument(c.id, ev.id))) onGone();
          }}
        >
          <Trash2 aria-hidden />{sure ? T("Yes, delete it", "হ্যাঁ, মুছুন") : T("Delete", "মুছুন")}
        </Button>
      </div>

      {ev.lines?.length ? (
        <>
          {chat && (
            <Button type="button" variant="outline" className="mt-3 h-11" disabled={!!busy} onClick={() => void run("swap", () => patchDocument(c.id, { evidenceId: ev.id, swapSides: true }))}>
              <ArrowLeftRight aria-hidden />{T("You and the seller are the wrong way round", "আপনি আর বিক্রেতা উল্টে গেছে")}
            </Button>
          )}
          <ul className="mt-3 divide-y divide-border">
            {ev.lines.map((l, i) => l.role === "item" || l.role === "shop" ? null : line === i ? (
              <li key={i} className="py-2">
                <form
                  className="flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (await run("line", () => patchDocument(c.id, { evidenceId: ev.id, line: i, text: text.trim() }))) setLine(null);
                  }}
                >
                  <Input value={text} autoFocus maxLength={2000} aria-label={T("Correct this line", "এই লাইন ঠিক করুন")} onChange={(e) => setText(e.target.value)} className="h-11 text-base" />
                  <Button type="submit" className="h-11" disabled={!!busy || !text.trim()}>{T("Save", "ঠিক আছে")}</Button>
                </form>
              </li>
            ) : (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => { setLine(i); setText(l.text); onPoint(i); }}
                  className="flex min-h-11 w-full items-baseline gap-3 rounded-sm py-2 text-left hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {chat && l.side !== "T" && <span className="w-16 shrink-0 text-sm text-muted-foreground">{l.side === "R" ? T("You", "আপনি") : T("Seller", "বিক্রেতা")}</span>}
                  <span className="min-w-0 break-words">{l.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <form
          className="mt-3 grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run("page", () => patchDocument(c.id, { evidenceId: ev.id, page: page?.page ?? 1, text: whole }));
          }}
        >
          <label htmlFor={`text-${ev.id}`} className="text-sm text-muted-foreground">
            {page?.text ? T("What was read. Correct it if it is wrong.", "যা পড়া গেছে। ভুল থাকলে ঠিক করুন।") : T("Nothing could be read. Type what the picture says.", "কিছু পড়া যায়নি। ছবিতে যা লেখা আছে, লিখে দিন।")}
          </label>
          <Textarea id={`text-${ev.id}`} rows={6} value={whole} onChange={(e) => setWhole(e.target.value)} className="bg-background text-base" />
          <Button type="submit" className="h-11 justify-self-start" disabled={!!busy || whole === (page?.text ?? "")}>{T("Save", "ঠিক আছে")}</Button>
        </form>
      )}
    </div>
  );
}
