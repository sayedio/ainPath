"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";

/** The balance again, now level, as a line drawing. */
function LevelBalance() {
  return (
    <svg viewBox="0 0 360 260" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="w-full max-w-[21rem] text-brass">
      <path d="M180 34v176M140 232h80M152 222h56M160 210h40" />
      <circle cx="180" cy="40" r="7" className="fill-baize" />
      <path d="M180 14v16M173 42C140 28 118 58 60 40M187 42c33-14 55 16 113-2" />
      {[60, 300].map((x) => (
        <g key={x}>
          <circle cx={x} cy="40" r="4" className="fill-baize" />
          <path d={`M${x} 44L${x - 44} 150M${x} 44v106M${x} 44l44 106M${x - 52} 150h104c-8 20-28 28-52 28s-44-8-52-28z`} />
        </g>
      ))}
    </svg>
  );
}

export function LastCall() {
  const { t, T } = useI18n();
  return (
    <section className="bg-baize text-[oklch(0.97_0.01_85)]">
      <div className="mx-auto grid max-w-6xl items-center gap-x-16 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.4fr_1fr] lg:px-10">
        <div>
          <h2 className="max-w-xl text-3xl leading-tight text-balance sm:text-5xl sm:leading-[1.2]">{T("Is the wrong thing sitting in front of you?", "ভুল জিনিসটা এখনো সামনে পড়ে আছে?")}</h2>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button nativeButton={false} render={<Link href="/demo?own=1" />} size="lg" className="h-13 bg-[oklch(0.97_0.01_85)] px-7 text-lg text-[oklch(0.25_0.05_165)] hover:bg-white max-sm:w-full">{t.landing.ctaStart}</Button>
            <Button nativeButton={false} render={<Link href="/demo" />} variant="ghost" size="lg" className="h-13 border border-white/35 px-7 text-lg text-inherit hover:bg-white/10 hover:text-inherit dark:hover:bg-white/10 max-sm:w-full">{t.landing.ctaDemo}</Button>
          </div>
        </div>
        <div className="justify-self-end max-lg:hidden"><LevelBalance /></div>
      </div>
    </section>
  );
}
