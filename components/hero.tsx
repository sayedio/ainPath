"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useI18n } from "@/lib/i18n/context";
import { ResumeCase } from "@/components/resume-case";
import { Button } from "@/components/ui/button";
import { ChatThread } from "@/components/chat-thread";
import { Stamp } from "@/components/stamp";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const { t, T, lang } = useI18n();
  const L = t.landing;
  const brand = lang === "bn" ? t.brandBn : t.brand;
  const reduce = useReducedMotion();

  return (
    <section className="relative isolate -mt-16 min-h-svh overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <motion.div
          className="absolute inset-0 origin-right"
          initial={reduce ? false : { scale: 1.04, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <Image
            src="/hero-scales.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            unoptimized
            className="object-cover object-[78%_42%] sm:object-[70%_40%] max-sm:!h-[46svh]"
          />
        </motion.div>

        {/* On phones the photo stays above the text, never behind it */}
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,color-mix(in_oklch,var(--background)_35%,transparent),color-mix(in_oklch,var(--background)_60%,transparent)_18svh,var(--background)_40svh)] sm:hidden" aria-hidden />
        {/* Left reading veil — continuous, no mid-band seam */}
        <div
          className="absolute inset-0 max-sm:hidden"
          style={{
            background:
              "linear-gradient(105deg, var(--background) 0%, color-mix(in oklch, var(--background) 94%, transparent) 32%, color-mix(in oklch, var(--background) 55%, transparent) 52%, color-mix(in oklch, var(--background) 18%, transparent) 72%, transparent 100%)",
          }}
          aria-hidden
        />
        <div
          className="absolute inset-0 max-sm:hidden"
          style={{
            background:
              "linear-gradient(to bottom, color-mix(in oklch, var(--background) 45%, transparent) 0%, transparent 16%, transparent 88%, var(--background) 100%)",
          }}
          aria-hidden
        />
      </div>

      {/* Copy — left, vertically centered, shared grid with header */}
      <div className="relative mx-auto grid min-h-svh max-w-6xl content-center items-center gap-10 px-5 pt-[24svh] pb-12 sm:px-8 sm:pt-24 lg:grid-cols-[1.25fr_1fr] lg:px-10">
        <motion.div
          className="w-full max-w-[36rem]"
          initial={reduce ? false : "hidden"}
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } },
          }}
        >
          <motion.div
            variants={{
              hidden: { opacity: 0, y: 16 },
              show: { opacity: 1, y: 0, transition: { duration: 0.65, ease } },
            }}
          >
            <p
              className={cn(
                "font-serif font-semibold text-primary",
                lang === "bn"
                  ? "text-[2.35rem] leading-none sm:text-5xl"
                  : "text-[2.5rem] leading-none tracking-[-0.04em] sm:text-5xl"
              )}
            >
              {brand}
            </p>
            <span
              className="mt-5 block h-px w-12 origin-left bg-primary"
              aria-hidden
            />
          </motion.div>

          <motion.h1
            variants={{
              hidden: { opacity: 0, y: 18 },
              show: { opacity: 1, y: 0, transition: { duration: 0.7, ease } },
            }}
            className="mt-8 font-serif text-[1.7rem] leading-[1.25] tracking-tight text-foreground sm:mt-9 sm:text-[2.35rem] sm:leading-[1.22]"
          >
            <span className="block sm:whitespace-nowrap">{L.h1a}</span>
            <span className="mt-1.5 block text-foreground/75 sm:whitespace-nowrap">
              {L.h1b}
            </span>
          </motion.h1>

          <motion.p
            variants={{
              hidden: { opacity: 0, y: 14 },
              show: { opacity: 1, y: 0, transition: { duration: 0.55, ease } },
            }}
            className="mt-6 max-w-[34rem] text-base leading-[1.7] text-foreground/85 sm:text-lg sm:leading-[1.55]"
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
              render={<Link href="/demo" />}
              size="lg"
              className="h-12 min-w-[11.5rem] px-6 text-base"
            >
              {L.ctaDemo}
            </Button>
            <Button
              nativeButton={false}
              render={<Link href="/demo?own=1" />}
              variant="outline"
              size="lg"
              className="h-12 min-w-[11.5rem] border-border/80 bg-background/80 px-6 text-base"
            >
              {L.ctaStart}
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

        {/* The product itself: one reply, tied to the question it answered */}
        <motion.figure
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.35, ease }}
          className="w-full max-w-md rounded-xl border border-border bg-card p-4 sm:p-6 lg:justify-self-end"
        >
          <figcaption className="mb-4 flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              {T("Seller says: “You agreed to another model.”", "বিক্রেতা বলছে: “আপনি অন্য মডেলে রাজি ছিলেন।”")}
            </span>
            <Stamp className="shrink-0">{T("Sample", "নমুনা")}</Stamp>
          </figcaption>
          <ChatThread
            reading={{
              turns: [
                { side: "seller", who: "Seller", text: T("Please confirm your delivery address.", "ডেলিভারি ঠিকানা নিশ্চিত করুন।") },
                { side: "buyer", who: "Buyer", text: T("yes", "হ্যাঁ") },
              ],
              ask: 0,
              reply: 1,
            }}
          />
          <div className="mt-4 border-t border-border pt-4">
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span>{T("Seller's claim", "বিক্রেতার দাবি")}</span>
              <Stamp tone="risk">{T("Does not match", "মিলছে না")}</Stamp>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground/85">
              {T("The “yes” was about an address. So the next step is to ask for the rejection to be reviewed.", "“হ্যাঁ” ছিল ঠিকানার জন্য। তাই পরের ধাপ: বাতিলের সিদ্ধান্ত আবার দেখতে বলা।")}
            </p>
            <Link href="#live" className="mt-1 inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              {T("Change the question and see", "প্রশ্ন বদলে দেখুন")}
            </Link>
          </div>
        </motion.figure>
      </div>
    </section>
  );
}
