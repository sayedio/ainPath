"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Slides to the next question, and the other way when going back. */
export function QuestionStage({ id, back, children }: { id: string | number; back: boolean; children: React.ReactNode }) {
  const still = useReducedMotion();
  const dx = still ? 0 : back ? -28 : 28;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={id} initial={{ opacity: 0, x: dx }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -dx }} transition={{ duration: still ? 0 : 0.2, ease: "easeOut" }}>
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function QuestionTitle({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="mb-7">
      <h1 className="font-serif text-[1.75rem] leading-snug text-balance sm:text-4xl sm:leading-snug">{children}</h1>
      {hint && <p className="mt-3 text-base leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  );
}

export interface Option<V extends string> {
  value: V;
  label: string;
  hint?: string;
}

/** Large answers to tap. */
export function Options<V extends string>({ options, value, onPick, busy, columns }: { options: Option<V>[]; value: V | null; onPick: (v: V) => void; busy?: boolean; columns?: boolean }) {
  return (
    <div className={cn("grid gap-3", columns && "sm:grid-cols-2")}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            disabled={busy}
            onClick={() => onPick(o.value)}
            className={cn(
              "flex min-h-16 items-center gap-4 rounded-xl border px-5 py-3.5 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60",
              on ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/50"
            )}
          >
            <span className="flex-1">
              <span className="block text-lg leading-snug font-medium">{o.label}</span>
              {o.hint && <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{o.hint}</span>}
            </span>
            <span aria-hidden className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border", on ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50")}>
              {on && <Check className="size-4" strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
