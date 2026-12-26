"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

/** The one big way into "Solve with AI". It stands on its own, apart from the steps of the case. */
export function SolveBanner({ href, className }: { href: string; className?: string }) {
  const { T } = useI18n();
  return (
    <Link href={href} className={`group flex items-center gap-4 rounded-2xl bg-primary px-4 py-4 text-primary-foreground transition-transform duration-200 hover:scale-[1.005] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none motion-reduce:transform-none sm:gap-5 sm:px-6 ${className ?? ""}`}>
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-foreground/15"><Sparkles className="size-6" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-xl leading-snug sm:text-2xl">{T("Solve with AI", "এআই দিয়ে সমাধান")}</span>
        <span className="mt-0.5 block text-sm leading-relaxed opacity-90 sm:text-base">{T("One step at a time, until it is solved or your complaint is ready.", "একবারে একটা ধাপ, সমাধান বা অভিযোগ তৈরি হওয়া পর্যন্ত।")}</span>
      </span>
      <ArrowRight aria-hidden className="size-6 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
    </Link>
  );
}
