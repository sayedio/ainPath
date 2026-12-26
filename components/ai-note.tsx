"use client";

import { formatDateDisplay } from "@/lib/bn-format";
import { useI18n } from "@/lib/i18n/context";
import type { CaseView } from "@/lib/types";

/** Says whether the AI answers on this case are live, saved earlier, or not used at all. */
export function AiNote({ data, className }: { data: CaseView; className?: string }) {
  const { T, lang } = useI18n();
  const runs = data.analysis?.runs ?? [];
  const saved = runs.find((r) => r.savedAt)?.savedAt;
  const live = runs.some((r) => !r.savedAt && r.model.includes("/"));
  const day = saved ? formatDateDisplay(saved.slice(0, 10), lang) : "";
  return (
    <p className={className ?? "text-sm text-muted-foreground"}>
      {saved
        ? T(`The AI answers for this sample were recorded on ${day}. The reply check, steps and dates are worked out now by fixed rules.`, `এই নমুনার এআই উত্তর ${day} তারিখে সেভ করা। উত্তর মেলানো, ধাপ ও তারিখের হিসাব এখনই করা, নির্দিষ্ট নিয়মে।`)
        : live
          ? T("AI read your files. The reply check, steps and dates use fixed rules.", "এআই আপনার ফাইল পড়েছে। উত্তর মেলানো, ধাপ ও তারিখের হিসাব নির্দিষ্ট নিয়মে করা।")
          : T("No AI was used here. Everything comes from fixed rules.", "এখানে এআই ব্যবহার হয়নি। সব নির্দিষ্ট নিয়মে করা।")}
    </p>
  );
}
