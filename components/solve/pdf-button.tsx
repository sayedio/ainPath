"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BusyOverlay } from "@/components/busy-overlay";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";
import type { CaseView } from "@/lib/types";
import { exportUrl, packUrl } from "@/lib/client";

/** Downloads the case as one PDF, or everything for the complaint as one ZIP, and says so while it is made. */
export function PdfButton({ c, all, before, onDone, ...props }: {
  c: CaseView;
  all?: boolean;
  /** asked first; false stops the download */
  before?: () => boolean;
  onDone?: () => void;
} & Omit<React.ComponentProps<typeof Button>, "onClick">) {
  const { T, lang } = useI18n();
  const [making, setMaking] = useState(false);
  async function make() {
    if (before && !before()) return;
    setMaking(true);
    try {
      const res = await fetch(all ? packUrl(c.id, lang) : exportUrl(c.id, "chat", "pdf", { lang, redact: false, download: true }));
      if (!res.ok) throw new Error("download-failed");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `ainpath-${c.caseCode ?? c.id}.${all ? "zip" : "pdf"}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onDone?.();
    } catch {
      toast.error(T("It could not be made. Try once more.", "তৈরি করা যায়নি। আরেকবার চেষ্টা করুন।"));
    } finally {
      setMaking(false);
    }
  }
  return (
    <>
      <Button type="button" {...props} disabled={making || props.disabled} onClick={() => void make()} />
      <BusyOverlay open={making} title={T("Getting your papers ready", "আপনার কাগজ তৈরি হচ্ছে")} detail={T("It takes a few seconds.", "কয়েক সেকেন্ড লাগবে।")} />
    </>
  );
}
