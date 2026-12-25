"use client";

import Link from "next/link";
import { HeroStory } from "@/components/hero-story";
import { ResumeCase } from "@/components/resume-case";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";

export function Hero() {
  const { T } = useI18n();
  return (
    <section className="relative isolate overflow-hidden border-b border-border/50">
      {/* The path itself, drawn once, instead of a photo */}
      <svg aria-hidden viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-10 h-full w-full text-primary opacity-[0.16] max-lg:hidden" fill="none" stroke="currentColor">
        <path d="M-20 660 H720 a40 40 0 0 0 40-40 V100 a40 40 0 0 1 40-40 H1460" strokeWidth="2" />
        <path d="M-20 684 H736 a48 48 0 0 0 48-48 V124 a40 40 0 0 1 40-40 H1460" strokeWidth="1" />
        <circle cx="180" cy="660" r="7" strokeWidth="2" fill="var(--background)" />
        <circle cx="940" cy="60" r="7" strokeWidth="2" fill="var(--background)" />
        <circle cx="1250" cy="60" r="7" strokeWidth="2" fill="var(--background)" />
      </svg>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-12 sm:px-8 sm:py-20 lg:min-h-[calc(88svh-4rem)] lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:px-10">
        <div className="max-w-[36rem]">
          <h1 className="font-serif text-[2.1rem] leading-[1.28] font-medium tracking-tight text-balance sm:text-5xl sm:leading-[1.22]">
            <span className="block">{T("Got the wrong product?", "ভুল পণ্য পেয়েছেন?")}</span>
            <span className="block text-primary">{T("We show you what to do now.", "এখন কী করবেন, আমরা দেখাবো।")}</span>
          </h1>
          <p className="mt-6 text-lg leading-[1.75] text-foreground/85">
            {T(
              "Tell us what happened and add screenshots. You get, step by step: the proof you need, what to write to the seller, and where to complain.",
              "ঘটনাটা বলুন, স্ক্রিনশট দিন। কোন প্রমাণ লাগবে, বিক্রেতাকে কী লিখবেন আর কোথায় অভিযোগ করবেন, সব ধাপে ধাপে পাবেন।"
            )}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button nativeButton={false} render={<Link href="/demo?own=1" />} size="lg" className="h-14 px-7 text-lg max-sm:w-full sm:h-14">
              {T("Tell my problem", "আমার সমস্যা বলুন")}
            </Button>
            <Link href="/demo" className="inline-flex min-h-11 items-center rounded-sm text-base font-medium text-foreground underline decoration-primary/60 underline-offset-[6px] hover:decoration-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              {T("See an example", "একটি উদাহরণ দেখুন")}
            </Link>
          </div>
          <ResumeCase className="mt-5" />
        </div>
        <HeroStory />
      </div>
    </section>
  );
}
