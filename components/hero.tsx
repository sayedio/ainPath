"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useI18n } from "@/lib/i18n/context";
import { HeroScales } from "@/components/home/hero-scales";
import { ResumeCase } from "@/components/resume-case";
import { Button } from "@/components/ui/button";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const { t } = useI18n();
  const L = t.landing;
  const reduce = useReducedMotion();

  return (
    <section className="relative isolate -mt-16 min-h-svh overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <HeroScales />

        {/* On phones and tablets the balance stays above the text, never behind it */}
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_30svh,var(--background)_43svh)] lg:hidden" aria-hidden />
        {/* Left reading veil — continuous, no mid-band seam */}
        <div
          className="absolute inset-0 max-lg:hidden"
          style={{
            background:
              "linear-gradient(105deg, var(--background) 0%, color-mix(in srgb, var(--background) 80%, transparent) 30%, color-mix(in srgb, var(--background) 30%, transparent) 46%, transparent 60%)",
          }}
          aria-hidden
        />
        <div
          className="absolute inset-0 max-lg:hidden"
          style={{
            background:
              "linear-gradient(to bottom, color-mix(in srgb, var(--background) 45%, transparent) 0%, transparent 16%, transparent 88%, var(--background) 100%)",
          }}
          aria-hidden
        />
      </div>

      {/* Copy — left, vertically centered, shared grid with header */}
      <div className="relative mx-auto grid min-h-svh max-w-6xl content-center items-center px-5 pt-[39svh] pb-10 sm:px-8 lg:px-10 lg:pt-24">
        <motion.div
          className="w-full max-w-[36rem]"
          initial={reduce ? false : "hidden"}
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } },
          }}
        >
          <motion.h1
            variants={{
              hidden: { opacity: 0, y: 18 },
              show: { opacity: 1, y: 0, transition: { duration: 0.7, ease } },
            }}
            className="font-serif text-[2rem] leading-[1.2] tracking-tight text-balance text-foreground sm:text-5xl sm:leading-[1.18]"
          >
            <span className="block">{L.h1a}</span>
            <span className="mt-1 block text-foreground/80">
              {L.h1b}
            </span>
          </motion.h1>

          <motion.p
            variants={{
              hidden: { opacity: 0, y: 14 },
              show: { opacity: 1, y: 0, transition: { duration: 0.55, ease } },
            }}
            className="mt-6 max-w-[31rem] text-base leading-[1.7] text-foreground/85 sm:text-lg sm:leading-[1.55]"
          >
            <span className="block">{L.suba}</span>
            <span className="block">{L.subb}</span>
          </motion.p>

          <motion.div
            variants={{
              hidden: { opacity: 0, y: 12 },
              show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
            }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <Button
              nativeButton={false}
              render={<Link href="/demo?own=1" />}
              size="lg"
              className="h-12 min-w-[11.5rem] px-6 text-base"
            >
              {L.ctaStart}
            </Button>
            <Button
              nativeButton={false}
              render={<Link href="/demo" />}
              variant="outline"
              size="lg"
              className="h-12 min-w-[11.5rem] border-border/80 bg-background/80 px-6 text-base"
            >
              {L.ctaDemo}
            </Button>
            <ResumeCase />
          </motion.div>

          <motion.p
            variants={{
              hidden: { opacity: 0 },
              show: { opacity: 1, transition: { duration: 0.5, delay: 0.15 } },
            }}
            className="mt-6 text-sm text-foreground/80"
          >
            {L.trust2}
            <span className="mx-2 text-foreground/50" aria-hidden>
              ·
            </span>
            {L.trust3}
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
}
