"use client";

import { use, useEffect, useRef, useState } from "react";
import { BusyInline, BusyOverlay } from "@/components/busy-overlay";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { StepNav } from "@/components/case-shell";
import { Stamp } from "@/components/stamp";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PaymentChoice } from "@/components/payment-choice";
import { useCase, useCaseAction } from "@/hooks/use-case";
import { useI18n } from "@/lib/i18n/context";
import { patchCase, runIntake } from "@/lib/client";
import { factDisplay } from "@/lib/labels";
import type { Channel, FactKey } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const CHANNELS: Channel[] = ["daraz", "facebook", "other"];

export default function StoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, T, fmt, lang } = useI18n();
  const S = t.story;
  const { data, loading, error } = useCase(id);
  const [story, setStory] = useState<string | null>(null);
  const { busy, run } = useCaseAction(id);
  const [readOnce, setReadOnce] = useState(false);
  const saved = useRef<Promise<boolean>>(Promise.resolve(true));

  // The phone may close or reload the page mid-sentence; keepalive lets this last save finish.
  const pending = data && story !== null && story !== data.story ? story : null;
  useEffect(() => {
    if (pending === null) return;
    const keep = () =>
      void fetch(`/api/cases/${id}`, {
        method: "PATCH",
        keepalive: true,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ story: pending }),
      }).catch(() => {});
    window.addEventListener("pagehide", keep);
    return () => window.removeEventListener("pagehide", keep);
  }, [id, pending]);

  if (loading) return <CaseLoading />;
  if (error || !data) return <CaseMissing />;

  const text = story ?? data.story;
  const channelLabel = (c: Channel) =>
    c === "daraz" ? S.daraz : c === "facebook" ? S.facebook : S.other;

  const unsaved = text !== data.story;
  const reading = busy === "read";
  const noFacts = readOnce && !!data.story.trim() && !unsaved && !data.facts.some((f) => f.value);
  const saysFacebook = !data.fixture && data.channel !== "facebook" && /facebook|\bfb\b|ফেসবুক/i.test(text);

  /** Saves one at a time, so leaving the box and tapping a button never race each other. */
  function save(): Promise<boolean> {
    if (unsaved) saved.current = saved.current.then(() => run("save", () => patchCase(id, { story: text })));
    return saved.current;
  }

  async function read(): Promise<boolean> {
    if (!(await save())) return false;
    setReadOnce(true);
    return run("read", () => runIntake(id));
  }

  /** Continue also reads a story that was changed, so nothing typed is lost. */
  async function next(): Promise<boolean> {
    const nothingYet = !data?.facts.some((f) => f.value);
    return text.trim() && (unsaved || nothingYet) ? read() : save();
  }

  const factAsk = t.confirm.ask as Record<FactKey, string>;

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl">{S.title}</h1>
      <p className="mt-2 text-muted-foreground">{S.lead}</p>

      <fieldset className="mt-8">
        <legend className="text-sm font-medium">{S.channel}</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {CHANNELS.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={data.channel === c}
              onClick={() => void run("channel", () => patchCase(id, { channel: c }))}
              className={cn(
                "min-h-11 rounded-lg border px-3 py-2 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                data.channel === c
                  ? "border-primary bg-primary/8 font-medium"
                  : "border-border bg-card hover:border-foreground/20"
              )}
            >
              {channelLabel(c)}
            </button>
          ))}
        </div>
      </fieldset>
      {saysFacebook && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-[color-mix(in_oklch,var(--warn)_10%,transparent)] px-4 py-3 text-sm">
          <p>{T("You mention Facebook. Did you buy from a Facebook shop?", "আপনি ফেসবুকের কথা লিখেছেন। ফেসবুক শপ থেকে কিনেছেন?")}</p>
          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => void run("channel", () => patchCase(id, { channel: "facebook" }))}>
            {T("Yes, a Facebook shop", "হ্যাঁ, ফেসবুক শপ")}
          </Button>
        </div>
      )}

      <div className="mt-8">
        <PaymentChoice unknown value={data.paymentChannel} onChange={(paymentChannel) => void run("payment", () => patchCase(id, { paymentChannel }))} />
      </div>

      <div className="mt-8 space-y-2">
        <Label htmlFor="story">{S.title}</Label>
        <Textarea
          id="story"
          value={text}
          onChange={(e) => setStory(e.target.value)}
          onBlur={() => void save()}
          placeholder={S.placeholder}
          className="min-h-40 text-base"
          maxLength={4000}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <span>{fmt(S.chars, { n: text.length })}</span>
          <span>{data.llm.mode === "live"
            ? S.llmOn
            : data.llm.mode === "saved"
              ? T("This sample uses AI answers recorded earlier.", "এই নমুনায় আগে রেকর্ড করা এআই-এর উত্তর ব্যবহার হয়েছে।")
              : S.llmOff}</span>
        </div>
      </div>

      <div className="mt-4">
        <Button variant="outline" disabled={reading || !text.trim()} onClick={async () => { if (await read()) toast.success(S.saved); }}>
          {reading ? <BusyInline label={S.reading} /> : S.extract}
        </Button>
      </div>

      {noFacts && (
        <p className="mt-4 rounded-lg border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
          {T("Your story is saved, but we could not pick facts out of it. Continue and add your documents. You can fill in the rest at step 3.", "আপনার লেখা সংরক্ষিত আছে, তবে এখান থেকে তথ্য আলাদা করা যায়নি। এগিয়ে গিয়ে ডকুমেন্ট দিন। বাকিটা ৩ নম্বর ধাপে লিখতে পারবেন।")}
        </p>
      )}

      <BusyOverlay open={reading} title={S.reading} detail={S.readingD} />

      {data.facts.some((f) => f.value) && (
        <section className="mt-10">
          <h2 className="text-lg font-medium">{S.draft}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{S.draftLead}</p>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {data.facts
              .filter((f) => f.value)
              .map((f) => (
                <li key={f.key} className="flex flex-wrap items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm text-muted-foreground">{factAsk[f.key]}</p>
                    <p className="mt-0.5 font-medium">{factDisplay(f.key, f.value, lang)}</p>
                  </div>
                  <Stamp
                    tone={
                      f.status === "confirmed"
                        ? "ok"
                        : f.status === "disputed"
                          ? "risk"
                          : f.status === "unreadable"
                            ? "warn"
                            : "muted"
                    }
                  >
                    {t.status[f.status]}
                  </Stamp>
                </li>
              ))}
          </ul>
        </section>
      )}

      <StepNav caseId={id} next="documents" nextDisabled={reading} onNext={next} />
    </div>
  );
}
