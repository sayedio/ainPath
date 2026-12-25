"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const tones = {
  risk: "border-risk text-risk",
  warn: "border-warn text-[color-mix(in_oklch,var(--warn)_80%,var(--foreground))]",
  ok: "border-ok text-ok",
};

/** The result of a check, stamped on the paper. A new result falls again. */
export function FallingStamp({ word, tone, className, delay = 0 }: { word: string; tone: keyof typeof tones; className?: string; delay?: number }) {
  const still = useReducedMotion();
  return (
    <motion.span
      key={word}
      className={cn("inline-block rounded-md border-[2.5px] px-3 py-1 font-serif text-xl leading-snug font-semibold whitespace-nowrap", tones[tone], className)}
      initial={still ? { opacity: 0, rotate: -3 } : { opacity: 0, scale: 1.7, rotate: -9 }}
      animate={{ opacity: 1, scale: 1, rotate: -3 }}
      transition={{ duration: still ? 0.15 : 0.26, ease: [0.3, 0, 0.6, 1], delay }}
    >
      {word}
    </motion.span>
  );
}
