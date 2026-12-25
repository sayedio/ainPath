"use client";

import { use, useRef, useState } from "react";
import { BusyInline, BusyOverlay } from "@/components/busy-overlay";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { StepNav } from "@/components/case-shell";
import { PrivacyConsentModal } from "@/components/privacy-consent-modal";
import { Button } from "@/components/ui/button";
import { useCase, useCaseAction } from "@/hooks/use-case";
import { useI18n } from "@/lib/i18n/context";
import { EvidenceCard } from "@/components/evidence-card";
import { deleteDocument, patchDocument, recordConsent, uploadDocuments } from "@/lib/client";
import { compressUploadList } from "@/lib/image-compress";
import type { ProcessingMode } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { FileUp } from "lucide-react";

export default function DocumentsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, fmt } = useI18n();
  const D = t.docs;
  const { data, setData, loading, error } = useCase(id);
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { busy: action, run } = useCaseAction(id);
  const [drag, setDrag] = useState(false);

  if (loading) return <CaseLoading />;
  if (error || !data) return <CaseMissing />;

  const needsConsent = !data.consent || !!data.consent.withdrawnAt ||
    (data.processingMode === "CLOUD_REGIONAL" && data.consent.version !== "pdpa2026-v1.2");

  async function onConsent(opts: {
    processingMode: ProcessingMode;
    retentionDays: 1 | 7 | 30;
    sensitiveDataAck: boolean;
  }) {
    const c = await recordConsent(id, opts);
    setData(c);
  }

  async function onFiles(files: FileList | File[] | null) {
    if (!files || !files.length) return;
    if (needsConsent) {
      toast.error(t.consent.title);
      return;
    }
    setBusy(true);
    try {
      const compressed = await compressUploadList(files);
      const c = await uploadDocuments(id, compressed);
      setData(c);
      toast.success(t.story.saved);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.includes("unsupported")) toast.error(D.errType);
      else if (msg.includes("too-large")) toast.error(D.errBig);
      else if (msg.includes("too-many")) toast.error(D.errMany);
      else toast.error(D.errGeneric);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const hasTerms = data.evidence.some((e) => e.kind === "terms");
  /** Terms are optional; need at least one other case document to continue. */
  const hasCaseEvidence = data.evidence.some((e) => e.kind !== "terms");
  const canContinue = !needsConsent && hasCaseEvidence;

  return (
    <div>
      <PrivacyConsentModal
        open={needsConsent}
        onAccept={async (opts) => {
          try {
            await onConsent(opts);
            toast.success(t.story.saved);
          } catch {
            toast.error(t.common.error);
            throw new Error("consent-failed");
          }
        }}
      />
      <h1 className="text-2xl sm:text-3xl">{D.title}</h1>
      <p className="mt-2 text-muted-foreground">{D.lead}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        {fmt(D.limits, {
          files: data.limits.maxFiles,
          mb: data.limits.maxMb,
          pages: data.limits.maxPages,
        })}
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void onFiles(e.dataTransfer.files);
        }}
        className={cn(
          "mt-8 flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-8 sm:py-12 text-center transition-colors",
          drag ? "border-primary bg-primary/5" : "border-border bg-card/50"
        )}
      >
        <FileUp className="size-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{D.drop}</p>
        <Button
          type="button"
          variant={hasCaseEvidence ? "outline" : "default"}
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? <BusyInline label={D.uploading} /> : D.choose}
        </Button>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md"
          onChange={(e) => void onFiles(e.target.files)}
        />
      </div>

      {!needsConsent && !hasCaseEvidence && (
        <p className="mt-4 text-sm text-[color-mix(in_oklch,var(--warn)_80%,var(--foreground))]">{D.needEvidence}</p>
      )}
      {!needsConsent && hasCaseEvidence && !hasTerms && (
        <p className="mt-4 text-sm text-muted-foreground">{D.needTerms}</p>
      )}

      {data.evidence.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">{D.none}</p>
      ) : (
        <ul className="mt-8 space-y-4">
          {data.evidence.map((ev) => (
            <EvidenceCard
              key={ev.id}
              ev={ev}
              caseId={id}
              busy={!!action}
              onKind={(kind) => void run("kind", () => patchDocument(id, { evidenceId: ev.id, kind }))}
              onRemove={() => void run("remove", () => deleteDocument(id, ev.id))}
              onSaveText={(page, text) => run("text", () => patchDocument(id, { evidenceId: ev.id, page, text }))}
            />
          ))}
        </ul>
      )}

      <StepNav caseId={id} back="story" next="confirm" nextDisabled={!canContinue} />
      <BusyOverlay open={busy} title={D.uploading} detail={D.uploadingD} />
    </div>
  );
}
