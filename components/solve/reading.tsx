"use client";

import { useState } from "react";
import { ArrowRight, Check, ChevronDown, CircleDashed, Sparkles } from "lucide-react";
import { BusySpinner } from "@/components/busy-overlay";
import { CopyButton } from "@/components/copy-button";
import { Sources } from "@/components/result/path";
import { Words } from "@/components/solve/words";
import { Stamp } from "@/components/stamp";
import { Button } from "@/components/ui/button";
import type { actInChat } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import { factDisplay, FACT_LABEL, KIND_LABEL, MATCH_LABEL, OFF_TOPIC } from "@/lib/labels";
import type { CaseView, ChatMessage } from "@/lib/types";

const TONE = { yes: "ok", no: "risk", partly: "warn", cannot_tell: "muted" } as const;
const big = "h-14 sm:h-14 px-7 text-lg max-sm:w-full";

/** The AI's answer on its own screen. When it heard news, there is one question to answer, and then the next step. */
export function Reading({ c, m, busy, onAct, onClose }: {
  c: CaseView;
  m: ChatMessage;
  busy: string | null;
  onAct: (name: string, body: Parameters<typeof actInChat>[1]) => Promise<boolean>;
  onClose: () => void;
}) {
  const { T, bi, lang } = useI18n();
  const [wrong, setWrong] = useState(false);
  const asked = c.chat?.[c.chat.findIndex((x) => x.id === m.id) - 1];
  const pasted = !!asked?.storeText && asked.storeText.trim() === asked.text.trim();
  const news = m.changeStatus === "proposed" ? m.changes : undefined;
  const files = (m.attachIds ?? []).map((id) => c.evidence.find((e) => e.id === id)).filter((e) => !!e);
  const lead = m.offTopic ? bi(OFF_TOPIC) : m.meaning || m.text;

  if (wrong)
    return (
      <section aria-labelledby="wrong">
        <h1 id="wrong" className="text-3xl leading-tight sm:text-4xl">{T("Sorry. Then what did they say?", "দুঃখিত। তাহলে ওরা কী বলেছে?")}</h1>
        <div className="mt-6 grid gap-3">
          <Button size="lg" variant="outline" className="h-14 sm:h-14 text-lg" disabled={!!busy} onClick={async () => { if (await onAct("reject", { messageId: m.id, action: "reject" })) await onAct("refuse", { happened: "refuse" }); }}>{busy && <BusySpinner className="size-4" />}{T("They said no", "ওরা না বলেছে")}</Button>
          <Button size="lg" variant="outline" className="h-14 sm:h-14 text-lg" disabled={!!busy} onClick={() => void onAct("reject", { messageId: m.id, action: "reject" })}>{T("Something else. I will write it again", "অন্য কিছু। আবার লিখছি")}</Button>
          <Button size="lg" variant="ghost" className="h-12" disabled={!!busy} onClick={() => setWrong(false)}>{T("Back", "ফিরে যান")}</Button>
        </div>
      </section>
    );

  return (
    <article aria-labelledby="ai-says">
      {asked && (
        <div className="mb-7">
          <p className="text-sm text-muted-foreground">{pasted ? T("They wrote", "ওরা লিখেছে") : T("You wrote", "আপনি লিখেছেন")}</p>
          <p className="mt-1 line-clamp-6 rounded-2xl rounded-tl-sm bg-muted px-4 py-3 leading-relaxed break-words whitespace-pre-wrap">{asked.text}</p>
          {asked.injectionFlag && <p className="mt-1.5 text-sm text-muted-foreground">{T("This text gives orders to the AI. It was told to ignore them.", "এই লেখায় এআইকে নির্দেশ দেওয়া আছে। সেগুলো না মানতে বলা হয়েছে।")}</p>}
        </div>
      )}
      <p className="flex items-center gap-2 font-medium text-primary"><Sparkles aria-hidden className="size-5" />{m.meaning ? T("What it means", "এর মানে") : T("AI’s answer", "এআইয়ের উত্তর")}</p>
      <h1 id="ai-says" className="mt-2 font-sans text-2xl leading-snug font-medium tracking-normal text-balance sm:text-[1.75rem]">{lead}</h1>
      {m.meaning && m.text && !pasted && <p className="mt-3 text-lg leading-relaxed">{m.text}</p>}
      {m.match && (
        <div className="mt-4">
          <Stamp tone={TONE[m.match]}>{bi(MATCH_LABEL[m.match])}</Stamp>
          {m.matchWhy && <p className="mt-1.5 leading-relaxed text-muted-foreground">{m.matchWhy}</p>}
        </div>
      )}

      {news ? (
        <section aria-labelledby="right" className="mt-8 rounded-2xl border-2 border-primary/50 bg-primary/[0.06] p-5 sm:p-7">
          <h2 id="right" className="text-2xl">{T("Did we hear this right?", "ঠিক বুঝেছি?")}</h2>
          <dl className="mt-3 grid gap-2.5">
            {news.map((x) => (
              <div key={x.key}><dt className="text-sm text-muted-foreground">{bi(FACT_LABEL[x.key])}</dt><dd className="text-lg font-medium">{factDisplay(x.key, x.value, lang)}</dd></div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button size="lg" className={big} disabled={!!busy} onClick={() => void onAct("confirm", { messageId: m.id, action: "confirm" })}>{busy ? <BusySpinner className="size-4 text-current" /> : null}{T("Yes. What do I do now?", "হ্যাঁ। এখন কী করব?")}<ArrowRight aria-hidden /></Button>
            <Button size="lg" variant="ghost" className="h-14 sm:h-14 px-5 text-base max-sm:w-full" disabled={!!busy} onClick={() => setWrong(true)}>{T("No, that is wrong", "না, ঠিক নয়")}</Button>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{T("Your case changes only after you say yes.", "আপনি হ্যাঁ বললে তবেই কেস বদলাবে।")}</p>
        </section>
      ) : !m.offTopic && (
        <div className="mt-7 grid gap-6">
          {m.nextStep && <div><h2 className="font-sans text-sm font-normal tracking-normal text-muted-foreground">{T("What to do", "কী করবেন")}</h2><p className="mt-1 text-lg leading-relaxed font-medium">{m.nextStep}</p></div>}
          {(files.length > 0 || !!m.missing?.length) && (
            <div>
              <h2 className="font-sans text-sm font-normal tracking-normal text-muted-foreground">{T("What to attach", "সঙ্গে কী দেবেন")}</h2>
              <ul className="mt-2 grid gap-1.5">
                {files.map((e) => <li key={e.id} className="flex gap-2.5"><Check aria-hidden className="mt-1 size-4 shrink-0 text-primary" />{bi(KIND_LABEL[e.kind])}</li>)}
                {m.missing?.map((x) => <li key={x} className="flex gap-2.5"><CircleDashed aria-hidden className="mt-1 size-4 shrink-0 text-warn" /><span>{x} <span className="text-sm text-muted-foreground">{T("(not here yet)", "(এখানে এখনো নেই)")}</span></span></li>)}
              </ul>
            </div>
          )}
          {m.draft && <div><Words title={T("Words you can send", "যা লিখে পাঠাতে পারেন")} text={m.draft} /><CopyButton size="lg" variant="outline" className="mt-3 h-12 px-6 text-base max-sm:w-full" text={m.draft} label={T("Copy the words", "লেখাটা কপি করুন")} /></div>}
        </div>
      )}

      {!!m.authorityIds?.length && (
        <details className="group mt-6 border-t border-border">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">{T("The rules behind this answer", "এই উত্তরের পেছনের নিয়ম")}<ChevronDown aria-hidden className="size-4 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" /></summary>
          <div className="pb-3"><Sources c={c} ids={m.authorityIds} mark /></div>
        </details>
      )}
      {!news && <Button size="lg" className={`mt-8 ${big}`} onClick={onClose}>{T("OK, back to my step", "ঠিক আছে, আমার ধাপে ফিরি")}</Button>}
    </article>
  );
}
