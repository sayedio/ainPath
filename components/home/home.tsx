"use client";

import { Hero } from "@/components/hero";
import { FaqSection } from "@/components/faq-section";
import { LastCall } from "@/components/home/last-call";
import { LiveReading } from "@/components/home/live-reading";
import { Outcome } from "@/components/home/outcome";
import { Problem } from "@/components/home/problem";
import { ThreeSteps } from "@/components/home/three-steps";
import { Trust, type Measured } from "@/components/home/trust";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import type { HomeSample } from "@/lib/home-sample";
import { useI18n } from "@/lib/i18n/context";
import type { Lang } from "@/lib/types";

export function Home({ sample, measured }: { sample: Record<Lang, HomeSample> | null; measured: Measured }) {
  const { lang } = useI18n();
  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader transparent />
      <main className="flex-1">
        <Hero />
        <Problem />
        {sample && <LiveReading key={lang} sample={sample[lang]} />}
        {sample && <Outcome sample={sample[lang]} />}
        <ThreeSteps />
        <Trust measured={measured} />
        <FaqSection />
        <LastCall />
      </main>
      <SiteFooter />
    </div>
  );
}
