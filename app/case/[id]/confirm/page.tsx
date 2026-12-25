"use client";

import { use, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { BusyOverlay, BusySpinner } from "@/components/busy-overlay";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { QuestionTitle } from "@/components/question-stage";
import { QuestionTop } from "@/components/question-top";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCase, useCaseAction } from "@/hooks/use-case";
import { analyzeCase, patchCase } from "@/lib/client";
import { todayIso } from "@/lib/engines/deadline";
import { DATE_KEYS, FACT_OPTIONS } from "@/lib/facts";
import { useI18n } from "@/lib/i18n/context";
import { factDisplay } from "@/lib/labels";
import type { Bi, CaseView, Fact, FactKey, FactStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const ASK: Partial<Record<FactKey, Bi>> = {
  item_ordered: { en: "You ordered", bn: "আপনি চেয়েছিলেন" },
  item_received: { en: "You received", bn: "আপনি পেয়েছেন" },
  delivery_date: { en: "You got it on", bn: "হাতে পেয়েছেন" },
  prior_action: { en: "What you did so far", bn: "এ পর্যন্ত যা করেছেন" },
  rejection_reason: { en: "The reason they gave", bn: "ওরা যে কারণ দিয়েছে" },
  chat_context: { en: "Your “yes” in the chat answered", bn: "চ্যাটে আপনার “হ্যাঁ” যে কথার উত্তর" },
  has_receipt: { en: "Proof that you paid", bn: "টাকা দেওয়ার প্রমাণ" },
  seller: { en: "Seller", bn: "বিক্রেতা" },
  order_date: { en: "You ordered on", bn: "অর্ডার করেছিলেন" },
};
/** Always asked. The rest is shown only when something was found. */
const MAIN: FactKey[] = ["item_ordered", "item_received", "delivery_date", "prior_action", "rejection_reason", "chat_context", "has_receipt"];
const EXTRA: FactKey[] = ["seller", "order_date"];

function Row({ f, ask, from, saving, onSave }: { f: Fact; ask: string; from: string; saving: boolean; onSave: (v: { value?: string; status: FactStatus }) => Promise<boolean> }) {
  const { T, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(f.value);
  const [bad, setBad] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const options = FACT_OPTIONS[f.key];
  const isDate = DATE_KEYS.includes(f.key);
  const id = `fact-${f.key}`;
  const unsure = f.status === "disputed" || f.status === "unreadable";

  async function save(status: FactStatus) {
    if (status === "confirmed" && input.current && !input.current.checkValidity()) return setBad(true);
    if (await onSave({ ...(status === "confirmed" && draft.trim() !== f.value ? { value: draft.trim() } : {}), status })) setOpen(false);
  }

  if (!open)
    return (
      <li className="flex items-center gap-3 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">{ask}</p>
          <p className={cn("mt-0.5 text-lg leading-snug break-words", f.value ? "font-medium" : "text-muted-foreground")}>
            {f.value ? factDisplay(f.key, f.value, lang) : T("Not known yet", "এখনো জানা নেই")}
            {unsure && <span className="ml-2 text-sm font-normal text-[color-mix(in_oklch,var(--warn)_80%,var(--foreground))]">{T("(you are not sure)", "(আপনি নিশ্চিত নন)")}</span>}
          </p>
          {from && <p className="mt-0.5 truncate text-sm text-muted-foreground">{T("From", "পেয়েছি")}: {from}</p>}
        </div>
        {saving ? <BusySpinner className="mr-4 size-4" /> : (
          <Button type="button" variant="ghost" className="shrink-0 text-primary" aria-label={`${f.value ? T("Change", "বদলান") : T("Add", "লিখুন")}: ${ask}`} onClick={() => { setDraft(f.value); setBad(false); setOpen(true); }}>
            {f.value ? T("Change", "বদলান") : T("Add", "লিখুন")}
          </Button>
        )}
      </li>
    );

  return (
    <li className="py-4">
      <label htmlFor={id} className="text-base font-medium">{ask}</label>
      {options ? (
        <select id={id} value={draft} onChange={(e) => setDraft(e.target.value)} className="mt-2 h-14 w-full rounded-lg border border-input bg-card px-3 text-lg outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
          {!draft && <option value="">{T("Choose an answer", "উত্তর বেছে নিন")}</option>}
          {options.map((o) => <option key={o} value={o}>{factDisplay(f.key, o, lang)}</option>)}
        </select>
      ) : (
        <Input id={id} ref={input} className="mt-2 h-14 text-lg" type={isDate ? "date" : "text"} {...(isDate ? { min: "2015-01-01", max: todayIso() } : { maxLength: 300 })} value={draft} aria-invalid={bad || undefined} aria-describedby={bad ? `${id}-error` : undefined} onChange={(e) => { setBad(false); setDraft(e.target.value); }} />
      )}
      {bad && <p id={`${id}-error`} className="mt-2 text-base text-[var(--risk)]">{T("Enter a full date that is not in the future.", "পুরো তারিখ দিন। ভবিষ্যতের তারিখ হবে না।")}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={saving || !draft.trim()} onClick={() => void save("confirmed")}>{T("Save", "সেভ করুন")}</Button>
        {f.value && <Button type="button" variant="ghost" disabled={saving} onClick={() => void save("disputed")}>{T("I am not sure", "আমি নিশ্চিত নই")}</Button>}
        <Button type="button" variant="ghost" disabled={saving} onClick={() => setOpen(false)}>{T("Cancel", "বাদ দিন")}</Button>
      </div>
    </li>
  );
}

const STAGES: { ids: string[]; label: Bi }[] = [
  { ids: ["intake"], label: { en: "Reading what you gave us", bn: "আপনার দেওয়া সব পড়ছি" } },
  { ids: ["deadlines"], label: { en: "Counting your last dates", bn: "শেষ তারিখ গুনছি" } },
  { ids: ["research", "review"], label: { en: "Matching it with the rules", bn: "নিয়মের সঙ্গে মিলাচ্ছি" } },
  { ids: ["verify", "verify_p2"], label: { en: "Checking it once more", bn: "আরেকবার মিলিয়ে দেখছি" } },
];
const FINISHED = ["done", "fallback", "error"];

export default function ConfirmPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { T, bi, t, lang } = useI18n();
  const router = useRouter();
  const { data, setData, loading, error } = useCase(id);
  const { busy: saving, run } = useCaseAction(id);
  const [working, setWorking] = useState(false);
  const [stage, setStage] = useState<Record<string, string>>({});

  if (loading) return <CaseLoading />;
  if (error || !data) return <CaseMissing />;

  const get = (key: FactKey): Fact => data.facts.find((f) => f.key === key) ?? { key, value: "", status: "candidate", evidenceIds: [], source: "user" };
  const alt = get("delivery_date_alt");
  const date = get("delivery_date");
  const twoDates = !!alt.value && !!date.value && date.status !== "confirmed";
  const keys = [...MAIN, ...EXTRA.filter((k) => get(k).value)].filter((k) => !(twoDates && k === "delivery_date"));
  const pending = data.facts.filter((f) => f.value && f.status === "candidate" && f.key !== "delivery_date_alt" && !(twoDates && f.key === "delivery_date"));

  async function show(view: CaseView) {
    setWorking(true);
    setStage({});
    try {
      if (pending.length) setData(await patchCase(id, { facts: pending.map((f) => ({ key: f.key, status: "confirmed" as const })) }));
      if (pending.length || !view.analysis)
        setData(await analyzeCase(id, (ev) => {
          if ("agent" in ev && ev.agent) setStage((s) => ({ ...s, [ev.agent]: ev.status }));
        }));
      router.push(`/case/${id}/roadmap`);
    } catch {
      toast.error(t.common.error);
      setWorking(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <QuestionTop n={8} onBack={() => router.push(`/case/${id}/documents`)} />
      <QuestionTitle hint={T("Read it once. If something is wrong, change it. A wrong answer gives wrong advice.", "একবার পড়ে দেখুন। কিছু ভুল থাকলে বদলান। উত্তর ভুল হলে পরামর্শও ভুল হবে।")}>
        {T("This is what we understood", "আমরা যা বুঝেছি")}
      </QuestionTitle>

      {twoDates && (
        <fieldset className="mb-6 rounded-xl border border-[color-mix(in_oklch,var(--warn)_45%,transparent)] bg-[color-mix(in_oklch,var(--warn)_8%,transparent)] p-5">
          <legend className="sr-only">{T("Two delivery dates", "দুটি তারিখ")}</legend>
          <p className="text-lg font-medium">{T("We found two dates. On which day did you get it?", "দুটি তারিখ পেয়েছি। আসলে কবে হাতে পেয়েছেন?")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" className="h-12 text-base sm:h-12" disabled={!!saving} onClick={() => void run("date", () => patchCase(id, { facts: [{ key: "delivery_date", status: "confirmed" }] }))}>{factDisplay("delivery_date", date.value, lang)}</Button>
            <Button variant="outline" className="h-12 text-base sm:h-12" disabled={!!saving} onClick={() => void run("date", () => patchCase(id, { facts: [{ key: "delivery_date_alt", pick: true }] }))}>{factDisplay("delivery_date", alt.value, lang)}</Button>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{T("If you leave this, we will not show a last date.", "না বাছলে শেষ তারিখ দেখাতে পারব না।")}</p>
        </fieldset>
      )}

      <ul className="divide-y divide-border rounded-xl border border-border bg-card px-5">
        {keys.map((k) => {
          const f = get(k);
          return (
            <Row key={k} f={f} ask={bi(ASK[k]!)} saving={saving === k}
              from={data.evidence.filter((e) => f.evidenceIds.includes(e.id)).map((e) => e.filename).join(", ")}
              onSave={(v) => run(k, () => patchCase(id, { facts: [{ key: k, ...v }] }))} />
          );
        })}
      </ul>

      <Button size="lg" className="mt-8 h-14 w-full text-lg sm:h-14 sm:w-auto sm:px-8" disabled={working || !!saving} onClick={() => void show(data)}>
        {T("Yes, show me what to do", "ঠিক আছে, কী করব দেখান")}
      </Button>
      <p className="mt-3 text-sm text-muted-foreground">{T("Pressing this confirms the answers above. Nothing is sent to anyone.", "চাপ দিলে ওপরের উত্তরগুলো নিশ্চিত হবে। কারও কাছে কিছু যাবে না।")}</p>

      <BusyOverlay open={working} title={T("Finding your way forward…", "আপনার পথ খুঁজছি…")}>
        <ul className="grid gap-3">
          {STAGES.map((s) => {
            const states = s.ids.map((i) => stage[i]);
            const done = states.every((x) => FINISHED.includes(x));
            const now = !done && states.some(Boolean);
            return (
              <li key={s.label.en} className={cn("flex items-center gap-3 text-base", !done && !now && "text-muted-foreground")}>
                <span className="flex size-6 items-center justify-center">
                  <AnimatePresence mode="wait" initial={false}>
                    {done ? <motion.span key="d" initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ duration: 0.15 }}><Check aria-hidden className="size-5 text-primary" strokeWidth={3} /></motion.span>
                      : now ? <BusySpinner key="n" className="size-5" /> : <span key="w" className="size-2 rounded-full bg-muted-foreground/40" />}
                  </AnimatePresence>
                </span>
                {bi(s.label)}
              </li>
            );
          })}
        </ul>
      </BusyOverlay>
    </div>
  );
}
