"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useI18n } from "@/lib/i18n/context";
import { HeroScale } from "@/components/home/hero-scale";
import { ResumeCase } from "@/components/resume-case";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const } },
};

export function Hero() {
  const { t, lang } = useI18n();
  const L = t.landing;
  const reduce = useReducedMotion();

  return (
    // The 3D scene is a dark room, so the hero is dark in both themes. In the dark theme it also runs under the header.
    <section className="dark relative isolate overflow-hidden bg-[#0e1217] text-foreground dark:-mt-16">
      <HeroScale className="absolute inset-x-0 top-0 -z-10 h-[44svh] sm:h-[56svh] lg:h-full" />
      {/* Keeps the words readable where the floor and the path run behind them */}
      <div
        className="absolute inset-0 -z-10 hidden bg-[linear-gradient(90deg,#0e1217_0%,#0e1217e6_26%,#0e121780_44%,transparent_58%)] lg:block"
        aria-hidden
      />
      <div className="absolute inset-x-0 top-[36svh] -z-10 h-[8svh] bg-linear-to-b from-transparent to-[#0e1217] sm:top-[46svh] sm:h-[10svh] lg:hidden" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 -z-10 hidden h-40 bg-linear-to-b from-transparent to-[#0e1217] lg:block" aria-hidden />

      <div className="mx-auto flex max-w-6xl flex-col justify-center px-5 pt-[43svh] pb-14 sm:px-8 sm:pt-[55svh] lg:min-h-svh lg:px-10 lg:pt-24 lg:pb-16">
        <motion.div
          className="w-full lg:max-w-[26rem] xl:max-w-[30rem]"
          initial={reduce ? false : "hidden"}
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } } }}
        >
          <motion.h1
            variants={rise}
            className={cn(
              "font-serif font-medium text-balance",
              lang === "bn"
                ? "text-[2.1rem] leading-[1.35] sm:text-5xl sm:leading-[1.32] lg:text-[2.75rem] xl:text-[3.4rem]"
                : "text-[2.4rem] leading-[1.08] tracking-[-0.025em] sm:text-6xl lg:text-[3.25rem] xl:text-[3.75rem] 2xl:text-[4.1rem]",
            )}
          >
            <span className="block">{L.h1a}</span>
            <span className="mt-2 block text-primary">{L.h1b}</span>
          </motion.h1>

          <motion.p variants={rise} className="mt-5 max-w-[28rem] text-base leading-[1.65] text-pretty text-foreground/80 sm:mt-7 sm:text-lg">
            {L.suba} {L.subb}
          </motion.p>

          <motion.div variants={rise} className="mt-7 flex flex-wrap items-center gap-3">
            <Button
              nativeButton={false}
              render={<Link href="/demo?own=1" />}
              size="lg"
              className="h-13 min-w-[11.5rem] px-7 text-lg max-sm:w-full"
            >
              {L.ctaStart}
            </Button>
            <Button
              nativeButton={false}
              render={<Link href="/demo" />}
              variant="outline"
              size="lg"
              className="h-13 min-w-[11.5rem] border-white/20 bg-[#0e1217]/60 px-7 text-lg text-foreground backdrop-blur-sm hover:bg-white/10 max-sm:w-full"
            >
              {L.ctaDemo}
            </Button>
            <ResumeCase />
          </motion.div>

          <motion.p variants={rise} className="mt-7 text-sm text-foreground/70">
            {L.trust2}
            <span className="mx-2.5 text-foreground/40" aria-hidden>
              ·
            </span>
            {L.trust3}
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
}
