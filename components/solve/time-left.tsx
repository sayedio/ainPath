"use client";

import { useState } from "react";
import { BusySpinner } from "@/components/busy-overlay";
import { DayStrip } from "@/components/result/day-strip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCaseAction } from "@/hooks/use-case";
import { analyzeCase, patchCase } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import { isCalendarDate } from "@/lib/text";
import type { CaseView, ClockId } from "@/lib/types";

/** The days left. When the day it arrived is not certain nothing is counted, and it is asked right here. */
export function TimeLeft({ c, clock: id }: { c: CaseView; clock?: ClockId }) {
  const { T } = useI18n();
  const { busy, run } = useCaseAction(c.id);
  const known = c.facts.find((f) => f.key === "delivery_date")?.value ?? "";
  const [day, setDay] = useState(isCalendarDate(known) ? known : "");
  const clock = c.roadmap.clocks.find((x) => x.clockId === id && x.status !== "NOT_APPLICABLE");
  if (!clock) return null;
  if (clock.status !== "REFUSED_UNCONFIRMED_TRIGGER")
    return clock.daysRemaining === undefined ? null : <DayStrip key={clock.clockId + clock.dueDate} clock={clock} />;
  const ok = isCalendarDate(day) && day <= c.today;
  return (
    <form
      className="rounded-2xl border border-warn/60 bg-warn/[0.07] px-5 py-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) void run("day", async () => {
          await patchCase(c.id, { facts: [{ key: "delivery_date", value: day, status: "confirmed" }] });
          return analyzeCase(c.id, () => {});
        });
      }}
    >
      <label htmlFor="arrived" className="font-medium">{T("Which day did it arrive?", "জিনিসটা কবে হাতে পেয়েছেন?")}</label>
      <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{T("There is a last date to complain. We count it only from a day you are sure of.", "অভিযোগের একটা শেষ তারিখ আছে। আপনি নিশ্চিত দিন বললে তবেই গুনব।")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Input id="arrived" type="date" value={day} max={c.today} disabled={!!busy} onChange={(e) => setDay(e.target.value)} className="h-12 w-auto min-w-44 flex-1 bg-background text-base sm:max-w-56" />
        <Button type="submit" size="lg" className="h-12 sm:h-12 px-6 text-base" disabled={!ok || !!busy}>{busy && <BusySpinner className="size-4 text-current" />}{T("Count the days", "দিন গুনুন")}</Button>
      </div>
      {day > c.today && <p role="alert" className="mt-2 text-sm text-risk">{T("That day has not come yet.", "এই তারিখ এখনো আসেনি।")}</p>}
    </form>
  );
}
