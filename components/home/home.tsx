"use client";

import Link from "next/link";
import { Hero } from "@/components/hero";
import { FaqSection } from "@/components/faq-section";
import { LiveReading } from "@/components/home/live-reading";
import { Outcome } from "@/components/home/outcome";
import { Problem } from "@/components/home/problem";
import { ThreeSteps } from "@/components/home/three-steps";
import { Trust, type Measured } from "@/components/home/trust";
import { SolveBanner } from "@/components/solve/banner";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import type { HomeSample } from "@/lib/home-sample";
import { useI18n } from "@/lib/i18n/context";
import type { Lang } from "@/lib/types";

export function Home({ sample, measured }: { sample: Record<Lang, HomeSample> | null; measured: Measured }) {
  const { t, T, lang } = useI18n();
  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader transparent />
      <main className="flex-1">
        <Hero />
        <section className="mx-auto w-full max-w-6xl px-5 pt-2 pb-12 sm:px-8 sm:pb-16 lg:px-10"><SolveBanner href="/solve" /></section>
        <Problem />
        {sample && <LiveReading key={lang} sample={sample[lang]} />}
        {sample && <Outcome sample={sample[lang]} />}
        <ThreeSteps />
        <Trust measured={measured} />
        <FaqSection />
        <section className="bg-primary text-primary-foreground">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-16 sm:px-8 sm:py-20 lg:flex-row lg:items-center lg:justify-between lg:px-10">
            <h2 className="max-w-xl text-3xl leading-tight sm:text-4xl">{T("Is the wrong thing sitting in front of you?", "ভুল জিনিসটা এখনো সামনে পড়ে আছে?")}</h2>
            <div className="flex flex-wrap gap-3">
              <Button nativeButton={false} render={<Link href="/demo?own=1" />} variant="secondary" size="lg" className="h-13 bg-background px-7 text-lg text-foreground hover:bg-background/90 max-sm:w-full">{t.landing.ctaStart}</Button>
              <Button nativeButton={false} render={<Link href="/demo" />} variant="ghost" size="lg" className="h-13 border border-primary-foreground/50 px-7 text-lg text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground max-sm:w-full">{t.landing.ctaDemo}</Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
