"use client";

import { ReporterDetailsModal } from "@/components/reporter-details-modal";
import { useCaseAction } from "@/hooks/use-case";
import { patchCase } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import type { CaseView } from "@/lib/types";

/** The buyer's name and number for the letters. Both the first letter and the complaint need them. */
export function NameForm({ c, open, onOpenChange }: { c: CaseView; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { T } = useI18n();
  const { busy, run } = useCaseAction(c.id);
  return (
    <ReporterDetailsModal
      open={open} initial={c.reporter} busy={busy === "who"} submitLabel={T("Put it in", "লেখায় বসান")} busyLabel={T("Saving…", "সংরক্ষণ হচ্ছে…")}
      onOpenChange={onOpenChange} onSubmit={async (reporter) => { if (await run("who", () => patchCase(c.id, { reporter }))) onOpenChange(false); }}
    />
  );
}
