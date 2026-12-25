"use client";

import { motion, useReducedMotion } from "motion/react";
import { Stamp } from "@/components/stamp";
import { formatDateDisplay, toBnDigits } from "@/lib/bn-format";
import { useI18n } from "@/lib/i18n/context";
import type { DeadlineClock } from "@/lib/types";
import { cn } from "@/lib/utils";

function tone(status: DeadlineClock["status"]) {
  if (status === "ACTIVE") return "ok" as const;
  if (status === "EXPIRING_SOON") return "warn" as const;
  if (status === "EXPIRED") return "risk" as const;
  if (status === "REFUSED_UNCONFIRMED_TRIGGER") return "warn" as const;
  return "review" as const;
}

const COLOR = { ok: "var(--ok)", warn: "var(--warn)", risk: "var(--risk)", review: "var(--review)" };

/** How much of the window has passed, from 0 to 1. */
function used(c: DeadlineClock): number {
  const total = (Date.parse(c.dueDate!) - Date.parse(c.triggerDate!)) / 86_400_000;
  return total > 0 ? Math.min(1, Math.max(0, 1 - c.daysRemaining! / total)) : 1;
}

export function DeadlineClockGrid({ clocks }: { clocks: DeadlineClock[] }) {
  const { bi, t, T, lang } = useI18n();
  const still = useReducedMotion();
  const R = t.roadmap;
  const visible = clocks.filter((c) => c.status !== "NOT_APPLICABLE" || c.clockId === "CRPA_S61_90D");

  return (
    <div className="mt-6 space-y-3">
      <div>
        <p className="font-medium">{R.clocksTitle}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{R.clocksLead}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {visible.map((c) => {
          const running = !!c.dueDate && c.daysRemaining !== undefined && c.status !== "REFUSED_UNCONFIRMED_TRIGGER";
          const days = Math.abs(c.daysRemaining ?? 0);
          const color = COLOR[tone(c.status)];
          // The card already shows the name and the days left, so the note does not repeat them.
          const note = bi(c.refusalReason ?? c.note)
            .replace(`${bi(c.name)}: `, "")
            .replace(/ (\d+ days? remaining\.|Window ended \d+ days? ago\.|[০-৯]+ দিন বাকি।|সময়সীমা [০-৯]+ দিন আগে শেষ হয়েছে।)/, "");
          return (
            <div
              key={c.clockId}
              className={cn(
                "rounded-xl border border-border bg-card p-4 sm:p-5",
                !running && "sm:last:odd:col-span-2",
                c.status === "NOT_APPLICABLE" && "border-dashed bg-transparent",
                c.status === "REFUSED_UNCONFIRMED_TRIGGER" &&
                  "border-[color-mix(in_oklch,var(--warn)_40%,var(--border))] bg-[color-mix(in_oklch,var(--warn)_8%,transparent)]"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-serif text-base leading-snug">{bi(c.name)}</h3>
                <Stamp tone={tone(c.status)} className={cn("shrink-0", lang === "bn" && "font-sans text-xs tracking-normal")}>
                  {R.clockStatus[c.status]}
                </Stamp>
              </div>
              {running ? (
                <>
                  <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="flex items-baseline gap-2">
                      <span className="font-serif text-4xl leading-none tabular-nums" style={{ color }}>
                        {lang === "bn" ? toBnDigits(days) : days}
                      </span>
                      <span className="text-sm font-medium">
                        {c.daysRemaining! < 0
                          ? T(days === 1 ? "day ago" : "days ago", "দিন আগে শেষ")
                          : T(days === 1 ? "day left" : "days left", "দিন বাকি")}
                      </span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {T("Last day:", "শেষ দিন:")}{" "}
                      <span className="font-medium text-foreground">{formatDateDisplay(c.dueDate!, lang)}</span>
                    </p>
                  </div>
                  {c.triggerDate ? (
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <motion.div
                        className="h-full origin-left rounded-full"
                        style={{ backgroundColor: color }}
                        initial={still ? false : { scaleX: 0 }}
                        animate={{ scaleX: used(c) }}
                        transition={still ? { duration: 0 } : { duration: 0.6, ease: "easeOut" }}
                      />
                    </div>
                  ) : null}
                </>
              ) : null}
              <p className="mt-3 text-sm text-muted-foreground">{note}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
