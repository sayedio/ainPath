"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, CircleDashed } from "lucide-react";
import { BusySpinner } from "@/components/busy-overlay";
import { CopyButton } from "@/components/copy-button";
import { Sources } from "@/components/result/path";
import { Stamp } from "@/components/stamp";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";
import { FACT_LABEL, factDisplay, KIND_LABEL, MATCH_LABEL, OFF_TOPIC } from "@/lib/labels";
import { nextAction } from "@/lib/next-action";
import type { CaseView, ChatMessage, RouteChange } from "@/lib/types";
import { cn } from "@/lib/utils";

const TONE = { yes: "ok", no: "risk", partly: "warn", cannot_tell: "muted" } as const;

export function ChatBubble({ c, m, busy, canUndo, onAct }: {
  c: CaseView;
  m: ChatMessage;
  busy?: boolean;
  /** the newest confirmed change, the only one that can be taken back */
  canUndo?: boolean;
  onAct?: (action: "confirm" | "reject" | "undo") => void;
}) {
  const { T } = useI18n();
  if (m.role === "user") {
    const whole = m.storeText?.trim() === m.text.trim();
    return (
      <div className="flex flex-col items-end">
        <span className="mb-1 text-sm text-muted-foreground">{whole ? T("You pasted their reply", "আপনি ওদের উত্তর দিয়েছেন") : T("You", "আপনি")}</span>
        <p className={cn("max-w-[88%] rounded-2xl rounded-br-sm border px-4 py-3 leading-relaxed break-words whitespace-pre-wrap", whole ? "border-dashed border-foreground/30 bg-muted" : "border-primary/40 bg-primary/12")}>{m.text}</p>
        {m.injectionFlag && <span className="mt-1 max-w-[88%] text-right text-sm text-muted-foreground">{T("This text gives orders to the AI. It was told to ignore them.", "এই লেখায় এআইকে নির্দেশ দেওয়া আছে। সেগুলো না মানতে বলা হয়েছে।")}</span>}
      </div>
    );
  }
  if (m.role === "note")
    return (
      <div className="rounded-2xl border border-primary/40 bg-primary/[0.06] px-5 py-4">
        <p className="font-medium">{T("You marked this case as solved.", "আপনি জানিয়েছেন, সমস্যার সমাধান হয়েছে।")}</p>
        {m.changeStatus === "undone" ? <p className="mt-1 text-sm text-muted-foreground">{T("You opened it again later.", "পরে আপনি আবার খুলেছেন।")}</p>
          : canUndo && <Button type="button" variant="ghost" className="mt-1 -ml-2.5 h-11" disabled={busy} onClick={() => onAct?.("undo")}>{T("Not solved, open it again", "সমাধান হয়নি, আবার খুলুন")}</Button>}
      </div>
    );
  return <BotAnswer c={c} m={m} busy={busy} canUndo={canUndo} onAct={onAct} />;
}

function BotAnswer({ c, m, busy, canUndo, onAct }: Parameters<typeof ChatBubble>[0]) {
  const { T, bi } = useI18n();
  const files = (m.attachIds ?? []).map((id) => c.evidence.find((e) => e.id === id)).filter((e) => !!e);
  const clock = m.clockId && c.roadmap.clocks.find((x) => x.clockId === m.clockId && x.status !== "NOT_APPLICABLE");
  const routed = m.changeStatus === "confirmed" && m.route;
  const asked = c.chat?.[c.chat.findIndex((x) => x.id === m.id) - 1];
  // For a pasted reply with no question, the opening line and the meaning say the same thing twice.
  const lead = m.meaning && asked?.storeText && asked.storeText.trim() === asked.text.trim() ? "" : m.text;
  return (
    <div className="flex flex-col items-start">
      <span className="mb-1 text-sm text-muted-foreground">{T("AinPath, with AI", "আইনপথ, এআই দিয়ে")}</span>
      <div className="grid w-full gap-6 rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-5 leading-relaxed break-words sm:px-6 sm:py-6">
        {m.offTopic ? <p>{bi(OFF_TOPIC)}</p> : (
          <>
            {lead && <p className="whitespace-pre-wrap">{lead}</p>}
            {(m.meaning || m.match) && (
              <Part title={T("What it means", "মানে কী")}>
                {m.meaning && <p className="text-lg leading-relaxed">{m.meaning}</p>}
                {m.match && <div className="mt-2.5"><Stamp tone={TONE[m.match]}>{bi(MATCH_LABEL[m.match])}</Stamp></div>}
                {m.matchWhy && <p className="mt-1.5 text-muted-foreground">{m.matchWhy}</p>}
              </Part>
            )}
            {/* The one thing that needs the buyer comes before the long part. */}
            {routed && <Route c={c} route={routed} />}
            {m.changes && <Changes m={m} busy={busy} canUndo={canUndo} onAct={onAct} />}
            {m.nextStep && !routed && <Part title={T("What to do next", "এরপর কী করবেন")}><p className="font-medium">{m.nextStep}</p></Part>}
            {(files.length > 0 || !!m.missing?.length || clock) && (
              <div className="grid gap-6 sm:grid-cols-2">
                {(files.length > 0 || !!m.missing?.length) && (
                  <Part title={T("What to attach", "সঙ্গে কী দেবেন")}>
                    <ul className="mt-1 grid gap-1.5">
                      {files.map((e) => <li key={e.id} className="flex gap-2.5"><Check aria-hidden className="mt-1.5 size-4 shrink-0 text-primary" /><span className="min-w-0">{bi(KIND_LABEL[e.kind])} <span className="block text-sm break-all text-muted-foreground">{e.filename}</span></span></li>)}
                      {m.missing?.map((x) => <li key={x} className="flex gap-2.5"><CircleDashed aria-hidden className="mt-1.5 size-4 shrink-0 text-warn" /><span className="min-w-0">{x} <span className="block text-sm text-muted-foreground">{T("You do not have it here yet", "এখানে এখনো নেই")}</span></span></li>)}
                    </ul>
                  </Part>
                )}
                {clock && (
                  <Part title={clock.status === "REFUSED_UNCONFIRMED_TRIGGER" ? T("Last date: not counted", "শেষ তারিখ: গোনা হয়নি") : T("The last date still matters", "শেষ তারিখটা মনে রাখুন")}>
                    <p className="mt-1">{bi(clock.refusalReason ?? clock.note)}</p>
                  </Part>
                )}
              </div>
            )}
            {m.draft && (
              <Part title={T("Words you can send", "যা লিখে পাঠাতে পারেন")}>
                <p className="mt-1.5 rounded-xl rounded-br-sm border border-primary/40 bg-primary/10 px-4 py-3 whitespace-pre-wrap">{m.draft}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <CopyButton size="lg" variant="outline" className="h-11 px-5 max-sm:w-full" text={m.draft} label={T("Copy these words", "লেখাটা কপি করুন")} />
                  <p className="text-sm text-muted-foreground">{T("Read it first. You send it yourself.", "আগে পড়ে নিন। পাঠাবেন আপনি নিজে।")}</p>
                </div>
              </Part>
            )}
            {!!m.authorityIds?.length && (
              <details className="group border-t border-border pt-2">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                  {T("The rules behind this answer", "এই উত্তরের পেছনের নিয়ম")}<ChevronDown aria-hidden className="size-4 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
                </summary>
                <div className="pt-1 pb-2"><Sources c={c} ids={m.authorityIds} mark /></div>
              </details>
            )}
          </>
        )}
      </div>
    </div>
  );
}

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="min-w-0">
    <h3 className="font-sans text-sm font-normal tracking-normal text-muted-foreground">{title}</h3>
    <div className="mt-0.5">{children}</div>
  </section>
);

/** What the chat heard. The case stays as it is until the buyer says yes. */
function Changes({ m, busy, canUndo, onAct }: Pick<Parameters<typeof ChatBubble>[0], "m" | "busy" | "canUndo" | "onAct">) {
  const { T, bi, lang } = useI18n();
  const open = m.changeStatus === "proposed";
  return (
    <section className={cn("rounded-xl border px-4 py-3.5", open ? "border-warn/60 bg-warn/[0.07]" : "border-border")}>
      <h3 className="font-sans text-base font-medium tracking-normal">
        {open ? T("Did we hear this right?", "ঠিক বুঝেছি?") : m.changeStatus === "confirmed" ? T("You confirmed this", "আপনি এটা নিশ্চিত করেছেন")
          : m.changeStatus === "undone" ? T("You took this back", "আপনি এটা ফিরিয়ে নিয়েছেন") : T("Not added to the case", "কেসে যোগ করা হয়নি")}
      </h3>
      <dl className="mt-2 grid gap-2">
        {m.changes!.map((x) => (
          <div key={x.key}>
            <dt className="text-sm text-muted-foreground">{bi(FACT_LABEL[x.key])}</dt>
            <dd>{factDisplay(x.key, x.value, lang)} {x.quote && <span className="text-sm text-muted-foreground">“{x.quote}”</span>}</dd>
          </div>
        ))}
      </dl>
      {open && (
        <>
          <p className="mt-2 text-sm text-muted-foreground">{T("Your case changes only after you say yes.", "আপনি হ্যাঁ বললে তবেই কেস বদলাবে।")}</p>
          <div className="mt-3 grid gap-2 sm:flex sm:flex-wrap">
            <Button type="button" className="h-11 px-5" disabled={busy} onClick={() => onAct?.("confirm")}>{busy ? <BusySpinner className="size-4 text-current" /> : <Check aria-hidden />}{T("Yes, update my case", "হ্যাঁ, কেসে যোগ করুন")}</Button>
            <Button type="button" variant="ghost" className="h-11" disabled={busy} onClick={() => onAct?.("reject")}>{T("No, that is wrong", "না, এটা ঠিক নয়")}</Button>
          </div>
        </>
      )}
      {canUndo && <Button type="button" variant="ghost" className="mt-1 -ml-2.5 h-11" disabled={busy} onClick={() => onAct?.("undo")}>{T("Undo this change", "এই বদল ফিরিয়ে নিন")}</Button>}
    </section>
  );
}

/** The advice before and after, and which steps came or went. */
function Route({ c, route }: { c: CaseView; route: RouteChange }) {
  const { T, bi } = useI18n();
  const moved = route.before.en !== route.after.en;
  const action = nextAction(c, c.roadmap);
  const current = action.title.en === route.after.en;
  const word = { added: T("Added to your path", "পথে যোগ হয়েছে"), removed: T("Not needed", "আর লাগবে না"), changed: T("Changed", "বদলেছে") };
  return (
    <section role="status" className="w-full rounded-xl border border-primary/40 bg-primary/[0.06] px-4 py-4">
      <h3 className="font-sans text-sm font-medium tracking-normal text-primary">{moved ? T("Your next step changed", "আপনার পরের ধাপ বদলেছে") : T("Your case is updated. The next step is the same", "কেস আপডেট হয়েছে। পরের ধাপ একই আছে")}</h3>
      {moved && <p className="mt-2 text-muted-foreground line-through decoration-risk">{bi(route.before)}</p>}
      <p className="mt-1 font-serif text-xl leading-snug">{bi(route.after)}</p>
      {route.steps.length > 0 && (
        <ul className="mt-3 grid gap-1 text-sm">
          {route.steps.map((s, i) => <li key={i}><span className="text-muted-foreground">{word[s.type]}:</span> {bi(s.title)}</li>)}
        </ul>
      )}
      {current && action.do.kind === "copy" && (
        <Button size="lg" className="mt-4 h-11 px-5 max-sm:w-full" nativeButton={false} render={<Link href={`/case/${c.id}/export?to=${action.do.target}`} />}>
          {action.do.target === "dncrp" ? T("Read and copy the complaint", "অভিযোগ পড়ুন ও কপি করুন") : T("Read and copy the letter", "চিঠি পড়ুন ও কপি করুন")}
        </Button>
      )}
      {current && c.analysis && <Link href={`/case/${c.id}/roadmap`} className="mt-2 flex min-h-11 w-fit items-center gap-1.5 rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{T("See the whole path", "পুরো পথ দেখুন")}<ArrowRight aria-hidden className="size-4" /></Link>}
    </section>
  );
}
