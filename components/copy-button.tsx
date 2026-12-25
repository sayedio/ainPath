"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { plainLetter } from "@/lib/letter-text";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

/** Copies a text and says so on the button itself. */
export function CopyButton({ text, label, className, onCopied, ...props }: { text: string; label: string; onCopied?: () => void } & Omit<React.ComponentProps<typeof Button>, "onClick" | "children">) {
  const { T } = useI18n();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), 2500);
    return () => clearTimeout(timer);
  }, [done]);
  const Icon = done ? Check : Copy;
  return (
    <Button
      {...props}
      className={cn(className)}
      onClick={() =>
        void navigator.clipboard.writeText(plainLetter(text)).then(
          () => { setDone(true); onCopied?.(); },
          () => toast.error(T("Copying was blocked. Select the text and copy it.", "কপি করা যায়নি। লেখা বেছে নিয়ে কপি করুন।"))
        )
      }
    >
      <Icon aria-hidden key={String(done)} className="animate-in duration-200 zoom-in-50 motion-reduce:animate-none" />
      <span aria-live="polite">{done ? T("Copied", "কপি হয়েছে") : label}</span>
    </Button>
  );
}
