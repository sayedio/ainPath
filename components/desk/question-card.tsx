"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCaseAction } from "@/hooks/use-case";
import { formatDateDisplay } from "@/lib/bn-format";
import type { ChatReading } from "@/lib/chat";
import { patchCase } from "@/lib/client";
import { addDaysIso } from "@/lib/engines/deadline";
import { useI18n } from "@/lib/i18n/context";
import { dateClash, type QuestionId } from "@/lib/questions";
import { isCalendarDate } from "@/lib/text";
import type { Bi, CaseView, FactKey } from "@/lib/types";
import { cn } from "@/lib/utils";

type Patch = Parameters<typeof patchCase>[1];
export type Choice = { id: string; label: Bi };

export const CHANNEL_CHOICES: Choice[] = [
  { id: "daraz", label: { en: "Daraz", bn: "দারাজ" } },
  { id: "facebook", label: { en: "A Facebook page or group", bn: "ফেসবুক পেজ বা গ্রুপ" } },
  { id: "other", label: { en: "Another website or shop", bn: "অন্য ওয়েবসাইট বা দোকান" } },
];
export const PAYMENT_CHOICES: Choice[] = [
  { id: "CASH_ON_DELIVERY", label: { en: "Cash, when it arrived", bn: "হাতে পেয়ে ক্যাশ" } },
  { id: "MFS_BKASH", label: { en: "bKash", bn: "বিকাশ" } },
  { id: "MFS_NAGAD", label: { en: "Nagad", bn: "নগদ অ্যাপ" } },
  { id: "MFS_ROCKET", label: { en: "Rocket", bn: "রকেট" } },
  { id: "CARD_DEBIT_CREDIT", label: { en: "Bank card", bn: "ব্যাংক কার্ড" } },
];
const PRIOR_DARAZ: Choice[] = [
  { id: "platform_return_rejected", label: { en: "Yes, and they rejected it", bn: "চেয়েছি, বাতিল করে দিয়েছে" } },
  { id: "platform_return_pending", label: { en: "Yes, no answer yet", bn: "চেয়েছি, উত্তর আসেনি" } },
  { id: "none", label: { en: "Not yet", bn: "এখনো চাইনি" } },
];
const PRIOR_PAGE: Choice[] = [
  { id: "seller_contacted", label: { en: "Yes, I told them", bn: "জানিয়েছি" } },
  { id: "none", label: { en: "Not yet", bn: "এখনো জানাইনি" } },
];
const REASON: Choice[] = [
  { id: "substitute_approved", label: { en: "That I agreed to another item", bn: "আমি নাকি অন্য পণ্যে রাজি ছিলাম" } },
  { id: "item_as_described", label: { en: "That the item is correct", bn: "পণ্য নাকি ঠিকই আছে" } },
  { id: "outside_window", label: { en: "That it is too late", bn: "সময় নাকি শেষ" } },
  { id: "other", label: { en: "Something else", bn: "অন্য কিছু" } },
];
const REPLY_TO: Choice[] = [
  { id: "address_confirmation", label: { en: "Whether my address or phone was right", bn: "ঠিকানা বা ফোন নম্বর ঠিক আছে কি না" } },
  { id: "substitution_approval", label: { en: "Whether I would take another item", bn: "অন্য পণ্য নেব কি না" } },
];
export const choicesFor = (key: string, channel: string): Choice[] =>
  key === "channel" ? CHANNEL_CHOICES : key === "payment" ? PAYMENT_CHOICES : key === "rejection_reason" ? REASON
    : key === "chat_context" ? REPLY_TO : key === "prior_action" ? (channel === "daraz" ? PRIOR_DARAZ : PRIOR_PAGE) : [];

/** What to save when one of the choices is tapped. */
export const choicePatch = (key: string, id: string): Patch =>
  key === "channel" ? { channel: id as CaseView["channel"] } : key === "payment" ? { paymentChannel: id as CaseView["paymentChannel"] }
    : { facts: [{ key: key as FactKey, value: id, status: "confirmed" }] };

/** One question at a time, only about what the pictures did not show. */
export function QuestionCard({ c, questions, chat }: { c: CaseView; questions: QuestionId[]; chat: ChatReading | null }) {
  const { T, fmt } = useI18n();
  const still = useReducedMotion();
  const { busy, run } = useCaseAction(c.id);
  const [picked, setPicked] = useState<string | null>(null);
  const q = questions[0];
  const val = (k: string) => c.facts.find((f) => f.key === k)?.value ?? "";
  const send = async (id: string, patch: Patch) => {
    setPicked(id);
    await run("answer", () => patchCase(c.id, patch));
    setPicked(null);
  };
  if (!q) return null;
  const skip = () => send("skip", { answered: [q] });
  const clash = dateClash(c);
  const reply = chat?.reply !== undefined ? chat.turns[chat.reply].text : "";

  const title: Record<QuestionId, string> = {
    items: !val("item_ordered") && !val("item_received") ? T("What did you order, and what arrived?", "কী চেয়েছিলেন, আর কী এসেছে?")
      : !val("item_ordered") ? T("What did you order?", "কী অর্ডার করেছিলেন?") : T("What really arrived?", "আসলে কী এসেছে?"),
    chat_context: fmt(T("What was your “{reply}” an answer to?", "আপনার “{reply}” কোন কথার উত্তর ছিল?"), { reply: reply.slice(0, 40) }),
    channel: T("Where did you buy it?", "কোথা থেকে কিনেছেন?"),
    delivery_date: clash ? T("Two papers give two dates. Which is right?", "দুই জায়গায় দুই তারিখ। কোনটা ঠিক?") : T("When did it arrive?", "জিনিসটা কবে হাতে পেয়েছেন?"),
    payment: T("How did you pay?", "টাকা কীভাবে দিয়েছেন?"),
    prior_action: c.channel === "daraz" ? T("Did you ask for a return?", "ফেরত চেয়েছিলেন?") : T("Did you tell the seller?", "বিক্রেতাকে জানিয়েছেন?"),
    rejection_reason: T("What reason did they give?", "কী কারণ দেখিয়েছে?"),
  };
  const why: Partial<Record<QuestionId, string>> = {
    delivery_date: T("The time to complain is counted from this day.", "অভিযোগের সময় এই দিন থেকে গোনা হয়।"),
    payment: T("The way to get money back depends on this.", "টাকা ফেরতের পথ এর ওপর নির্ভর করে।"),
    channel: T("Each place has its own way to complain.", "একেক জায়গায় অভিযোগের নিয়ম একেক রকম।"),
    chat_context: T("This decides whether their claim is right.", "ওদের কথা ঠিক কি না, এটাই ঠিক করে দেয়।"),
  };

  return (
    <section aria-label={T("A question for you", "আপনাকে একটি প্রশ্ন")} aria-live="polite" className="overflow-hidden rounded-xl border-2 border-primary/50 bg-primary/[0.06]">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={q + (clash ? "-clash" : "")}
          initial={still ? { opacity: 0 } : { opacity: 0, x: 36 }}
          animate={{ opacity: 1, x: 0 }}
          exit={still ? { opacity: 0 } : { opacity: 0, x: -36 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="p-4 sm:p-6"
        >
          <p className="text-sm font-medium text-primary">
            {questions.length === 1 ? T("Last question", "শেষ প্রশ্ন") : fmt(T("{n} short questions left", "আর {n}টি ছোট প্রশ্ন"), { n: questions.length })}
          </p>
          <h3 className="mt-1 font-serif text-xl leading-snug sm:text-2xl">{title[q]}</h3>
          {why[q] && !clash && <p className="mt-1 text-sm text-muted-foreground">{why[q]}</p>}
          <div className="mt-4">
            {q === "items" ? (
              <ItemsForm
                ordered={val("item_ordered")} received={val("item_received")} busy={!!busy}
                onSave={(facts) => send("items", { facts, answered: ["items"] })}
              />
            ) : q === "delivery_date" ? (
              clash ? (
                <Choices
                  picked={picked} busy={!!busy}
                  list={clash.map((d) => ({ id: d, label: { en: formatDateDisplay(d, "en"), bn: formatDateDisplay(d, "bn") } }))}
                  onPick={(d) => send(d, { facts: d === clash[0] ? [{ key: "delivery_date", status: "confirmed" }] : [{ key: "delivery_date_alt", pick: true }] })}
                />
              ) : (
                <DateForm today={c.today} busy={!!busy} picked={picked} onSave={(d) => send(d, { facts: [{ key: "delivery_date", value: d, status: "confirmed" }] })} />
              )
            ) : (
              <Choices list={choicesFor(q, c.channel)} picked={picked} busy={!!busy} onPick={(id) => send(id, choicePatch(q, id))} />
            )}
          </div>
          {!clash && (
            <Button type="button" variant="ghost" className="mt-2 -ml-3 text-muted-foreground" disabled={!!busy} onClick={() => void skip()}>
              {q === "payment" ? T("Another way, or not sure", "অন্যভাবে, বা মনে নেই") : T("I don’t know", "জানি না")}
            </Button>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

export function Choices({ list, picked, busy, value, onPick }: { list: Choice[]; picked?: string | null; busy?: boolean; value?: string; onPick: (id: string) => void }) {
  const { bi } = useI18n();
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {list.map((o) => {
        const on = picked === o.id || (!picked && value === o.id);
        return (
          <button
            key={o.id}
            type="button"
            disabled={busy}
            aria-pressed={on}
            onClick={() => onPick(o.id)}
            className={cn(
              "flex min-h-12 items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-left text-base leading-snug transition-colors duration-150 active:translate-y-px focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              on ? "border-primary bg-primary/15 font-medium" : "border-border bg-background hover:border-primary/60",
              busy && !on && "opacity-50",
            )}
          >
            {bi(o.label)}
            {on && <Check aria-hidden className="size-4 shrink-0 text-primary" />}
          </button>
        );
      })}
    </div>
  );
}

function ItemsForm({ ordered, received, busy, onSave }: {
  ordered: string; received: string; busy: boolean;
  onSave: (facts: { key: FactKey; value: string; status: "confirmed" }[]) => void;
}) {
  const { T } = useI18n();
  const [a, setA] = useState(ordered);
  const [b, setB] = useState(received);
  const field = (id: string, label: string, hint: string, value: string, set: (v: string) => void) => (
    <div>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <Input id={id} value={value} maxLength={200} onChange={(e) => set(e.target.value)} placeholder={hint} className="mt-1.5 h-12 bg-background text-base" />
    </div>
  );
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSave([
          ...(a.trim() ? [{ key: "item_ordered" as const, value: a.trim(), status: "confirmed" as const }] : []),
          ...(b.trim() ? [{ key: "item_received" as const, value: b.trim(), status: "confirmed" as const }] : []),
        ]);
      }}
    >
      {!ordered && field("q-ordered", T("I ordered", "চেয়েছিলাম"), T("For example: black X1 Pro headphone", "যেমন: কালো X1 Pro হেডফোন"), a, setA)}
      {!received && field("q-received", T("What arrived", "এসেছে"), T("For example: blue X1 Lite headphone", "যেমন: নীল X1 Lite হেডফোন"), b, setB)}
      <Button type="submit" size="lg" className="justify-self-start" disabled={busy || !a.trim() || !b.trim()}>{T("Save", "ঠিক আছে")}</Button>
    </form>
  );
}

function DateForm({ today, busy, picked, onSave }: { today: string; busy: boolean; picked: string | null; onSave: (d: string) => void }) {
  const { T, bi } = useI18n();
  const [day, setDay] = useState("");
  const ok = isCalendarDate(day) && day <= today;
  const quick: Choice[] = [0, 1, 2].map((n) => {
    const d = addDaysIso(today, -n);
    return { id: d, label: n === 0 ? { en: "Today", bn: "আজ" } : n === 1 ? { en: "Yesterday", bn: "গতকাল" } : { en: "2 days ago", bn: "দুই দিন আগে" } };
  });
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {quick.map((o) => (
          <button
            key={o.id} type="button" disabled={busy} onClick={() => onSave(o.id)}
            className={cn("min-h-11 rounded-lg border px-4 text-base transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none", picked === o.id ? "border-primary bg-primary/15" : "border-border bg-background hover:border-primary/60")}
          >
            {bi(o.label)}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <div className="min-w-44 flex-1 sm:max-w-60">
          <label htmlFor="q-date" className="text-sm text-muted-foreground">{T("Or choose the day", "অথবা তারিখ বেছে নিন")}</label>
          <Input id="q-date" type="date" max={today} value={day} onChange={(e) => setDay(e.target.value)} className="mt-1.5 h-12 bg-background text-base" />
        </div>
        <Button type="button" size="lg" className="h-12" disabled={busy || !ok} onClick={() => onSave(day)}>{T("Save", "ঠিক আছে")}</Button>
      </div>
    </div>
  );
}
