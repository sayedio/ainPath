"use client";

import { CalendarPlus } from "lucide-react";
import { DayStrip } from "@/components/result/day-strip";
import { Button } from "@/components/ui/button";
import { formatDateDisplay } from "@/lib/bn-format";
import { deadlineCalendar } from "@/lib/calendar";
import { useI18n } from "@/lib/i18n/context";
import type { CaseView } from "@/lib/types";

/** Every other date that matters, and a reminder for the phone's calendar. */
export function Deadlines({ c, except }: { c: CaseView; except?: string }) {
  const { T, bi, lang, fmt } = useI18n();
  const clocks = c.roadmap.clocks ?? [];
  const counting = clocks.filter((x) => x.dueDate && x.daysRemaining !== undefined && x.status !== "REFUSED_UNCONFIRMED_TRIGGER" && x.status !== "NOT_APPLICABLE");
  const shown = counting.filter((x) => x.clockId !== except);
  const waiting = clocks.filter((x) => x.status === "REFUSED_UNCONFIRMED_TRIGGER" && x.clockId !== except);
  if (!counting.length && !waiting.length) return null;
  // The samples have fixed dates. After their day has passed they keep counting from it, and say so.
  const pinned = !!c.fixture && c.today !== new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());

  function save() {
    const url = URL.createObjectURL(new Blob([deadlineCalendar(c.caseCode ?? c.id.slice(0, 8), counting, lang)], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "ainpath-dates.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section aria-labelledby="dates">
      <h2 id="dates" className="text-xl">{shown.length || waiting.length ? T("Dates to keep", "যে তারিখগুলো মনে রাখবেন") : T("Do not miss the last day", "শেষ দিনটা যেন ভুলে না যান")}</h2>
      {pinned && <p className="mt-1 text-sm text-muted-foreground">{fmt(T("In this example today is {d}.", "এই উদাহরণে আজকের দিন ধরা হয়েছে {d}।"), { d: formatDateDisplay(c.today, lang) })}</p>}
      <ul className={shown.length || waiting.length ? "mt-4 grid gap-6" : "hidden"}>
        {shown.map((x) => <li key={x.clockId}><DayStrip clock={x} /></li>)}
        {waiting.map((x) => (
          <li key={x.clockId}>
            <p className="font-medium">{bi(x.name)}</p>
            <p className="mt-1 text-sm text-muted-foreground">{bi(x.refusalReason ?? x.note)}</p>
          </li>
        ))}
      </ul>
      {counting.length > 0 && (
        <Button type="button" variant="outline" className="mt-5 h-11" onClick={save}><CalendarPlus aria-hidden />{T("Put them in my calendar", "ফোনের ক্যালেন্ডারে রাখুন")}</Button>
      )}
    </section>
  );
}
