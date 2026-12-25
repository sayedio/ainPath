"use client";

import { motion } from "motion/react";
import { formatDateDisplay, toBnDigits } from "@/lib/bn-format";
import { useI18n } from "@/lib/i18n/context";
import type { DeadlineClock } from "@/lib/types";
import { cn } from "@/lib/utils";

const DAY = 86_400_000;

/** A deadline as days on a strip: the ones that are gone, today, and the ones left. */
export function DayStrip({ clock, large }: { clock: DeadlineClock; large?: boolean }) {
  const { T, bi, lang, fmt } = useI18n();
  if (!clock.dueDate || !clock.triggerDate || clock.daysRemaining === undefined) return null;
  const total = Math.round((Date.parse(clock.dueDate) - Date.parse(clock.triggerDate)) / DAY);
  const left = clock.daysRemaining;
  const over = left < 0;
  const near = !over && left <= 3;
  const num = (n: number) => (lang === "bn" ? toBnDigits(n) : String(n));
  const day = (iso: string) => formatDateDisplay(iso, lang);
  const tone = over ? "text-risk" : near ? "text-[color-mix(in_oklch,var(--warn)_80%,var(--foreground))]" : "text-primary";
  const fill = over ? "bg-risk/50" : near ? "bg-warn" : "bg-primary";
  const cells = total <= 31 ? total : 30;
  const gone = over ? cells : Math.round(((total - left) / total) * cells);

  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-2.5">
        {over ? (
          <span className={cn("font-serif", large ? "text-2xl" : "text-xl", tone)}>{T("The time is over", "সময় শেষ")}</span>
        ) : left === 0 ? (
          <span className={cn("font-serif", large ? "text-3xl" : "text-xl", tone)}>{T("Today is the last day", "আজই শেষ দিন")}</span>
        ) : (
          <>
            <span className={cn("font-serif leading-none tabular-nums", large ? "text-5xl" : "text-3xl", tone)}>{num(left)}</span>
            <span className={large ? "text-xl" : "text-base"}>{T(left === 1 ? "day left" : "days left", "দিন বাকি")}</span>
          </>
        )}
        <span className="text-muted-foreground">
          {over ? fmt(T("It ended on {d}.", "{d} তারিখে শেষ হয়েছে।"), { d: day(clock.dueDate) }) : left > 0 ? fmt(T("Last day: {d}", "শেষ দিন {d}"), { d: day(clock.dueDate) }) : ""}
        </span>
      </p>
      <div aria-hidden className={cn("mt-3 flex gap-[3px]", large ? "h-6" : "h-3.5")}>
        {Array.from({ length: cells }, (_, i) => (
          <span key={i} className="relative min-w-0 flex-1 overflow-hidden rounded-[2px] bg-foreground/10">
            {i >= gone && <span className={cn("absolute inset-0", fill)} />}
            {i < gone && (
              <motion.span
                className={cn("absolute inset-0 origin-bottom motion-reduce:hidden", fill)}
                initial={{ scaleY: 1 }}
                whileInView={{ scaleY: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.35 + i * 0.03, duration: 0.18, ease: "easeIn" }}
              />
            )}
          </span>
        ))}
      </div>
      {!large && <p className="mt-2 text-sm text-muted-foreground">{bi(clock.name)}</p>}
    </div>
  );
}
