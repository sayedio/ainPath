"use client";

import { useState } from "react";
import { ChevronDown, ExternalLink, Trash2 } from "lucide-react";
import { UncertaintyBanner } from "@/components/common/uncertainty-banner";
import { EvidenceViewer } from "@/components/evidence/evidence-viewer";
import { Stamp } from "@/components/stamp";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { fileUrl } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import { UNREADABLE_LINE } from "@/lib/text";
import type { Evidence, EvidenceKind } from "@/lib/types";
import { cn } from "@/lib/utils";

const KINDS: EvidenceKind[] = ["terms", "order", "chat", "receipt", "rejection", "delivery", "other"];

/** One uploaded file: its name, its type and whether the text needs a look. The rest opens on demand. */
export function EvidenceCard({
  ev,
  caseId,
  busy,
  onKind,
  onRemove,
  onSaveText,
}: {
  ev: Evidence;
  caseId: string;
  busy: boolean;
  onKind: (k: EvidenceKind) => void;
  onRemove: () => void;
  onSaveText: (page: number, text: string) => Promise<boolean>;
}) {
  const { t, T, fmt } = useI18n();
  const D = t.docs;
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<{ page: number; text: string } | null>(null);
  const url = fileUrl(caseId, ev.id);
  const check = !ev.corrected && ev.pages.some((p) => p.confidence < 0.7 || !p.text.trim() || p.text.includes(UNREADABLE_LINE));

  return (
    <li className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium break-words">{ev.filename}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {fmt(D.pagesN, { n: ev.pages.length })} · {ev.extraction === "vision" ? T("Read by AI", "এআই পড়েছে") : ev.extraction === "ocr" ? D.ocr : D.textExt}
            {ev.corrected ? ` · ${D.corrected}` : ""}
          </p>
        </div>
        <Stamp tone={check ? "warn" : "ok"} className="shrink-0">
          {check ? T("Check the text", "লেখা দেখে নিন") : T("Read", "পড়া হয়েছে")}
        </Stamp>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <select
          className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:max-w-64"
          value={ev.kind}
          disabled={busy}
          onChange={(e) => onKind(e.target.value as EvidenceKind)}
          aria-label={`${D.kind}: ${ev.filename}`}
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>{D.kinds[k]}</option>
          ))}
        </select>
        <Button type="button" variant="ghost" size="icon" disabled={busy} onClick={onRemove} aria-label={`${D.remove}: ${ev.filename}`}>
          <Trash2 className="size-4" />
        </Button>
      </div>

      {ev.injectionFlag && (
        <div className="mt-4">
          <UncertaintyBanner kind="ocr_injection" />
          <p className="mt-2 text-sm text-[var(--risk)]">{D.inj}</p>
        </div>
      )}

      <button
        type="button"
        aria-expanded={open}
        className="mt-2 flex min-h-11 w-full items-center gap-1.5 rounded-sm text-left text-sm font-medium text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        onClick={() => setOpen(!open)}
      >
        {open ? T("Hide the file and its text", "ফাইল ও লেখা লুকান") : T("See the file and the text we read", "ফাইল ও পড়া লেখা দেখুন")}
        <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-150", open && "rotate-180")} />
      </button>

      {open && (
        <div className="mt-2 space-y-3">
          <EvidenceViewer evidence={ev} fileUrl={url} />
          <a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline">
            {D.view} <ExternalLink aria-hidden className="size-3.5" />
          </a>
          {check && <p className="text-sm text-[color-mix(in_oklch,var(--warn)_80%,var(--foreground))]">{D.low}</p>}
          {ev.pages.map((p) => (
            <div key={p.page} className="rounded-lg border border-border/70 bg-background/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">{fmt(D.page, { n: p.page })}</p>
                {edit?.page !== p.page && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setEdit({ page: p.page, text: p.text })}>{D.edit}</Button>
                )}
              </div>
              {edit?.page === p.page ? (
                <div className="mt-2 space-y-3">
                  <Textarea aria-label={`${D.edit}: ${fmt(D.page, { n: p.page })}`} value={edit.text} onChange={(e) => setEdit({ page: p.page, text: e.target.value })} className="min-h-28" />
                  <div className="flex gap-2">
                    <Button size="sm" disabled={busy} onClick={async () => { if (await onSaveText(p.page, edit.text)) setEdit(null); }}>{D.saveEdit}</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEdit(null)}>{D.cancel}</Button>
                  </div>
                </div>
              ) : (
                <p className="mt-1 max-h-56 overflow-auto text-sm leading-relaxed break-words whitespace-pre-wrap">
                  {p.text.replaceAll(UNREADABLE_LINE, T("[line not readable]", "[এই লাইন পড়া যায়নি]")) || "—"}
                </p>
              )}
            </div>
          ))}
          <p className="text-sm break-all text-muted-foreground">{D.hash}: {ev.sha256.slice(0, 16)}</p>
        </div>
      )}
    </li>
  );
}
