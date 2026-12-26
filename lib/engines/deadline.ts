/**
 * Deterministic dual/multi-clock DeadlineEngine (plan §10).
 * LLMs never compute dates. Unconfirmed triggers → REFUSED_UNCONFIRMED_TRIGGER.
 */
import type {
  Bi,
  CaseRecord,
  ClockId,
  ClockStatus,
  DeadlineClock,
  Fact,
  FactKey,
  Roadmap,
} from "../types";

import { enDays, formatDateDisplay, toBnDigits } from "../bn-format";
import { isCalendarDate } from "../text";

const bdDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" });
const DAY = 86400000;
export const addDaysIso = (iso: string, n: number) =>
  new Date(new Date(iso + "T00:00:00Z").getTime() + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b + "T00:00:00Z").getTime() - new Date(a + "T00:00:00Z").getTime()) / DAY);
export const todayIso = (now = new Date()) => bdDay.format(now);

/** The sample pictures carry fixed dates. After the day they were made for, the samples stay on that day. */
const SAMPLE_DAY = new Date("2026-12-26T06:00:00Z");
export const caseNow = (c: Pick<CaseRecord, "fixture">, now = new Date()) => (c.fixture && now > SAMPLE_DAY ? SAMPLE_DAY : now);

const fact = (c: CaseRecord, k: FactKey): Fact | undefined => c.facts.find((f) => f.key === k);

const EXPIRING_SOON_DAYS = 3;

function clockStatus(due: string, now: Date): ClockStatus {
  const left = daysBetween(todayIso(now), due);
  if (left < 0) return "EXPIRED";
  if (left <= EXPIRING_SOON_DAYS) return "EXPIRING_SOON";
  return "ACTIVE";
}

function refused(
  clockId: ClockId,
  name: Bi,
  authorityId: string,
  reason: Bi,
  triggerFactKey?: string
): DeadlineClock {
  return {
    clockId,
    name,
    authorityId,
    triggerFactKey,
    status: "REFUSED_UNCONFIRMED_TRIGGER",
    note: reason,
    refusalReason: reason,
  };
}

function na(clockId: ClockId, name: Bi, authorityId: string, note: Bi): DeadlineClock {
  return { clockId, name, authorityId, status: "NOT_APPLICABLE", note };
}

function computed(
  clockId: ClockId,
  name: Bi,
  authorityId: string,
  trigger: Fact,
  windowDays: number,
  now: Date,
  extraNote?: Bi
): DeadlineClock {
  const due = addDaysIso(trigger.value, windowDays);
  const left = daysBetween(todayIso(now), due);
  const status = clockStatus(due, now);
  const remaining: Bi =
    left < 0
      ? {
          en: `Window ended ${enDays(-left)} ago.`,
          bn: `সময়সীমা ${toBnDigits(-left)} দিন আগে শেষ হয়েছে।`,
        }
      : { en: `${enDays(left)} remaining.`, bn: `${toBnDigits(left)} দিন বাকি।` };
  return {
    clockId,
    name,
    authorityId,
    triggerFactKey: trigger.key,
    triggerDate: trigger.value,
    dueDate: due,
    daysRemaining: left,
    status,
    note: {
      en: `${name.en}: ${windowDays} calendar days from ${formatDateDisplay(trigger.value, "en")}. ${remaining.en}${extraNote ? " " + extraNote.en : ""}`,
      bn: `${name.bn}: ${formatDateDisplay(trigger.value, "bn")} থেকে ${toBnDigits(windowDays)} দিন। ${remaining.bn}${extraNote ? " " + extraNote.bn : ""}`,
    },
  };
}

function triggerOk(f: Fact | undefined, now: Date): f is Fact {
  return !!f?.value && f.status === "confirmed" && isCalendarDate(f.value) && f.value <= todayIso(now);
}

function conflictRefuse(
  clockId: ClockId,
  name: Bi,
  authorityId: string,
  d: Fact,
  alt: Fact
): DeadlineClock {
  return refused(clockId, name, authorityId, {
    en: `Conflicting dates on record (${d.value} and ${alt.value}). Choose one to see the deadline.`,
    bn: `রেকর্ডে দুটি তারিখ আছে (${d.value} ও ${alt.value})। সময়সীমা দেখতে একটি বেছে নিন।`,
  }, "delivery_date");
}

/** Build all applicable clocks for a case. */
export function buildDeadlineClocks(c: CaseRecord, now = caseNow(c)): DeadlineClock[] {
  const clocks: DeadlineClock[] = [];
  const delivery = fact(c, "delivery_date");
  const alt = fact(c, "delivery_date_alt");

  if (c.channel === "other") {
    clocks.push(
      na("CRPA_S60_30D", { en: "CRPA s.60 (30 days)", bn: "সিআরপিএ ধারা ৬০ (৩০ দিন)" }, "CRPA-60", {
        en: "Not calculated for out-of-scope cases.",
        bn: "আওতার বাইরের মামলার জন্য হিসাব করা হয়নি।",
      })
    );
    return clocks;
  }

  // ——— DARAZ_RETURN_14D ———
  if (c.channel === "daraz") {
    const name: Bi = { en: "Marketplace return (14 days)", bn: "মার্কেটপ্লেস রিটার্ন (১৪ দিন)" };
    if (alt && delivery?.value && alt.value !== delivery.value && delivery.status !== "confirmed") {
      clocks.push(conflictRefuse("DARAZ_RETURN_14D", name, "DARAZ-RETURN", delivery, alt));
    } else if (!triggerOk(delivery, now)) {
      clocks.push(
        refused(
          "DARAZ_RETURN_14D",
          name,
          "DARAZ-RETURN",
          {
            en: "Confirm the delivery date to see how many of the 14 days are left.",
            bn: "১৪ দিনের কত দিন বাকি দেখতে ডেলিভারির তারিখ নিশ্চিত করুন।",
          },
          "delivery_date"
        )
      );
    } else {
      clocks.push(
        computed("DARAZ_RETURN_14D", name, "DARAZ-RETURN", delivery, 14, now, {
          en: "Unused item, tags intact; SIM/Wi-Fi activated phones may be excluded — check order page.",
          bn: "অব্যবহৃত পণ্য, ট্যাগসহ; সিম/ওয়াই-ফাই চালু ফোন বাদ থাকতে পারে — অর্ডার পেজ দেখুন।",
        })
      );
    }
  }

  // ——— CRPA_S60_30D ———
  {
    const name: Bi = { en: "Consumer complaint, s.60 (30 days)", bn: "ভোক্তা অভিযোগ, ধারা ৬০ (৩০ দিন)" };
    if (alt && delivery?.value && alt.value !== delivery.value && delivery.status !== "confirmed") {
      clocks.push(conflictRefuse("CRPA_S60_30D", name, "CRPA-60", delivery, alt));
    } else if (!triggerOk(delivery, now)) {
      clocks.push(
        refused(
          "CRPA_S60_30D",
          name,
          "CRPA-60",
          {
            en: "Confirm the delivery date to see how many of the 30 days are left.",
            bn: "৩০ দিনের কত দিন বাকি দেখতে ডেলিভারির তারিখ নিশ্চিত করুন।",
          },
          "delivery_date"
        )
      );
    } else {
      clocks.push(
        computed("CRPA_S60_30D", name, "CRPA-60", delivery, 30, now, {
          en: "Counted from delivery, the earlier and safer date. A lawyer may count it differently.",
          bn: "ডেলিভারির দিন থেকে ধরা হয়েছে, এটিই আগের ও নিরাপদ তারিখ। আইনজীবী অন্যভাবে গুনতে পারেন।",
        })
      );
    }
  }

  // ——— CRPA_S61_90D: starts when the buyer records the complaint they filed ———
  {
    const name: Bi = { en: "Case must reach court, s.61 (90 days)", bn: "মামলা আদালতে যাওয়ার সময়, ধারা ৬১ (৯০ দিন)" };
    const filed = c.filings?.find((f) => f.target === "dncrp");
    clocks.push(filed && isCalendarDate(filed.date)
      ? computed("CRPA_S61_90D", name, "CRPA-61", { key: "delivery_date", value: filed.date, status: "confirmed", evidenceIds: [], source: "user" }, 90, now, {
          en: "Counted from the day you complained. The directorate has to act in this time, so ask for updates.",
          bn: "অভিযোগের দিন থেকে গোনা। এই সময়ের মধ্যে অধিদপ্তরকে ব্যবস্থা নিতে হয়, তাই খোঁজ রাখুন।",
        })
      : na("CRPA_S61_90D", name, "CRPA-61", {
          en: "Starts after you file a written complaint.",
          bn: "লিখিত অভিযোগ জমা দেওয়ার পর শুরু হয়।",
        }));
  }

  // ——— DCOG_COMPLAINT_72H ———
  {
    const name: Bi = { en: "DCOG seller reply (72 hours)", bn: "ডিসিওজি বিক্রেতা জবাব (৭২ ঘণ্টা)" };
    clocks.push(
      na("DCOG_COMPLAINT_72H", name, "DCOG-3.4.2", {
        en: "Guideline (policy, not statute). Starts when a written seller complaint is confirmed — not yet tracked as a confirmed fact.",
        bn: "নির্দেশিকা (নীতি, আইন নয়)। লিখিত বিক্রেতা অভিযোগ নিশ্চিত হলে শুরু — এখনো নিশ্চিত তথ্য হিসেবে নেই।",
      })
    );
  }

  // ——— DCOG_REFUND_10D ———
  clocks.push(
    na("DCOG_REFUND_10D", { en: "DCOG same-channel refund (10 days)", bn: "ডিসিওজি একই চ্যানেলে ফেরত (১০ দিন)" }, "DCOG-3.5.1", {
      en: "Guideline. The clause number still needs a legal reviewer.",
      bn: "নির্দেশিকা। ধারা নম্বরটি আইনি পর্যালোচকের দেখা বাকি।",
    })
  );

  // ——— DNCRP_TARGET_60WD ———
  clocks.push(
    na("DNCRP_TARGET_60WD", { en: "DNCRP target (60 working days)", bn: "ডিএনসিআরপি লক্ষ্য (৬০ কর্মদিবস)" }, "DNCRP-FILE", {
      en: "Administrative target after filing — not a statutory bar.",
      bn: "দাখিলের পর প্রশাসনিক লক্ষ্য — আইনি বাধা নয়।",
    })
  );

  return clocks;
}

/** Legacy Roadmap.deadline summary from CRPA_S60 clock. */
export function legacyDeadlineFromClocks(clocks: DeadlineClock[]): Roadmap["deadline"] {
  const s60 = clocks.find((c) => c.clockId === "CRPA_S60_30D");
  if (!s60) return { state: "not_applicable", note: { en: "Not applicable.", bn: "প্রযোজ্য নয়।" } };
  if (s60.status === "REFUSED_UNCONFIRMED_TRIGGER") {
    const conflict = /conflict|দুটি তারিখ/i.test(s60.refusalReason?.en ?? s60.note.en);
    return {
      state: conflict ? "conflict" : "needs_trigger",
      note: s60.refusalReason ?? s60.note,
    };
  }
  if (s60.status === "NOT_APPLICABLE") return { state: "not_applicable", note: s60.note };
  return { state: "computed", date: s60.dueDate, note: s60.note };
}
