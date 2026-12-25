"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";
import { lastCase, onLastCase, setLastCase } from "@/lib/last-case";
import { cn } from "@/lib/utils";

/** Way back to the case that was last open on this device. Shows nothing if there is none. */
export function ResumeCase({ className, forget }: { className?: string; forget?: boolean }) {
  const { T } = useI18n();
  const id = useSyncExternalStore(onLastCase, lastCase, () => null);
  if (!id) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2", className)}>
      <Button variant="outline" size="lg" nativeButton={false} render={<Link href={`/case/${id}`} />}>
        {T("Continue my earlier work", "আগের কাজ চালিয়ে যান")}
      </Button>
      {forget && (
        <button
          type="button"
          className="min-h-11 rounded-sm text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          onClick={() => setLastCase(null)}
        >
          {T("Remove from this phone", "এই ফোন থেকে সরান")}
        </button>
      )}
    </div>
  );
}
