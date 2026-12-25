"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";

/** Shown instead of a bare technical message when a page fails. */
export default function PageFailed({ error }: { error: unknown }) {
  const { T } = useI18n();
  useEffect(() => { console.error("[page] failed", error instanceof Error ? error.name : "unknown"); }, [error]);
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col justify-center px-5 py-16 sm:px-8">
      <BrandMark className="self-start" />
      <h1 className="mt-10 text-3xl leading-snug sm:text-4xl">{T("This page got stuck", "পাতাটা আটকে গেছে")}</h1>
      <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
        {T("Try again. If it still does not open, go to the first page and continue your case from there.", "আবার চেষ্টা করুন। তাতেও না খুললে প্রথম পাতায় গিয়ে সেখান থেকে আপনার কেস চালিয়ে যান।")}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        {/* A full reload, so a half-loaded case is not kept */}
        <Button size="lg" className="h-12 px-6 text-base" onClick={() => window.location.reload()}><RotateCcw aria-hidden />{T("Try again", "আবার চেষ্টা করুন")}</Button>
        <Button size="lg" variant="outline" className="h-12 px-6 text-base" nativeButton={false} render={<Link href="/" />}>{T("Go to the first page", "প্রথম পাতায় যান")}</Button>
      </div>
    </main>
  );
}
