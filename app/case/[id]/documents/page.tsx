"use client";

import { use, useRef, useState } from "react";
import { BusyInline, BusyOverlay } from "@/components/busy-overlay";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { QuestionTitle } from "@/components/question-stage";
import { QuestionTop } from "@/components/question-top";
import { ProofChecklist } from "@/components/roadmap/proof-checklist";
import { PrivacyConsentModal } from "@/components/privacy-consent-modal";
import { Button } from "@/components/ui/button";
import { useCase, useCaseAction } from "@/hooks/use-case";
import { useI18n } from "@/lib/i18n/context";
import { EvidenceCard } from "@/components/evidence-card";
import { deleteDocument, patchDocument, recordConsent, uploadDocuments } from "@/lib/client";
import { compressUploadList } from "@/lib/image-compress";
import type { ProcessingMode } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FileUp } from "lucide-react";

export default function DocumentsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, T, fmt } = useI18n();
  const router = useRouter();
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
      toast.success(T("Added to your proof.", "আপনার প্রমাণে যোগ হয়েছে।"));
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

  const hasCaseEvidence = data.evidence.some((e) => e.kind !== "terms");

  return (
    <div className="mx-auto max-w-2xl">
      <PrivacyConsentModal
        open={needsConsent}
        onAccept={async (opts) => {
          try {
            await onConsent(opts);
          } catch {
            toast.error(t.common.error);
            throw new Error("consent-failed");
          }
        }}
      />
      <QuestionTop n={7} onBack={() => router.push(`/case/${id}/story?q=6`)} />
      <QuestionTitle hint={T("The chat with the seller is the most useful one. Then the order page and the payment message.", "বিক্রেতার সঙ্গে চ্যাট সবচেয়ে কাজের। তারপর অর্ডারের পেজ আর টাকা পাঠানোর মেসেজ।")}>
        {T("Add your screenshots", "স্ক্রিনশট দিন")}
      </QuestionTitle>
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
          "flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-8 sm:py-12 text-center transition-colors",
          drag ? "border-primary bg-primary/5" : "border-border bg-card/50"
        )}
      >
        <FileUp className="size-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{D.drop}</p>
        <Button
          type="button"
          variant={hasCaseEvidence ? "outline" : "default"}
          size="lg"
          className="h-14 px-7 text-lg sm:h-14"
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

      <p className="mt-3 text-sm text-muted-foreground">
        {fmt(D.limits, { files: data.limits.maxFiles, mb: data.limits.maxMb, pages: data.limits.maxPages })}
      </p>

      <ProofChecklist data={data} compact />

      {data.evidence.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg">{T("Your files", "আপনার ফাইল")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{T("If a file is in the wrong place, change its type here.", "কোনো ফাইল ভুল জায়গায় গেলে এখানে ধরন বদলে দিন।")}</p>
          <ul className="mt-4 space-y-3">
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
        </section>
      )}

      <Button
        size="lg"
        variant={data.evidence.length ? "default" : "outline"}
        className="mt-8 h-14 w-full text-lg sm:h-14 sm:w-auto sm:px-8"
        disabled={needsConsent || busy}
        onClick={() => router.push(`/case/${id}/confirm`)}
      >
        {data.evidence.length ? T("Continue", "এগিয়ে যান") : T("I have none now, continue", "এখন নেই, এগিয়ে যাই")}
      </Button>
      {!data.evidence.length && <p className="mt-3 text-sm text-muted-foreground">{T("You can add them later. With proof, the advice is better.", "পরেও দিতে পারবেন। প্রমাণ থাকলে পরামর্শ ভালো হয়।")}</p>}
      <BusyOverlay open={busy} title={D.uploading} detail={D.uploadingD} />
    </div>
  );
}
