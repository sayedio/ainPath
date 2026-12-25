"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, FileText, Pencil, X } from "lucide-react";
import { ClaimCheck } from "@/components/desk/claim-check";
import { FallingStamp } from "@/components/desk/falling-stamp";
import { Cutout } from "@/components/desk/picture-stage";
import { CHANNEL_CHOICES, choicePatch, Choices, choicesFor, PAYMENT_CHOICES } from "@/components/desk/question-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCaseAction } from "@/hooks/use-case";
import { formatDateDisplay } from "@/lib/bn-format";
import type { ChatReading } from "@/lib/chat";
import { fileUrl, patchCase } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import { KIND_LABEL, VALUE_LABEL } from "@/lib/labels";
import { dateClash, differingWords } from "@/lib/questions";
import { sameItem } from "@/lib/rules";
import { isCalendarDate } from "@/lib/text";
import type { CaseView, Evidence, Fact, FactKey } from "@/lib/types";
import { cn } from "@/lib/utils";

const DATES: FactKey[] = ["order_date", "delivery_date"];
type RowKey = "channel" | "seller" | "order_date" | "delivery_date" | "payment" | "prior_action" | "rejection_reason";

/** One stop on the green line. It lights up when something is known. */
function Stop({ on, last, children }: { on: boolean; last?: boolean; children: React.ReactNode }) {
  return (
    <li className={cn("grid grid-cols-[0.875rem_minmax(0,1fr)] gap-x-4 sm:gap-x-5", !last && "pb-8")}>
      <span aria-hidden className="relative flex justify-center">
        {!last && <span className="metro-line absolute top-4 -bottom-10 w-0.5" />}
        <span className={cn("relative z-10 mt-1.5 size-3.5 rounded-full border-2 border-primary transition-colors duration-300", on ? "bg-primary" : "bg-background")} />
      </span>
      <div className="min-w-0">{children}</div>
    </li>
  );
}

/** What the pictures and the story say, in the buyer's words. Every line shows where it came from. */
export function Understanding({ c, known, chat, busy, onPoint, onShowChat, claimExtra }: {
  c: CaseView;
  /** false while the picture a fact comes from has not been read yet */
  known: (f: Fact | undefined) => boolean;
  chat: (ChatReading & { evidenceId: string }) | null;
  busy: boolean;
  /** points at the place a fact was read from */
  onPoint: (evidenceId: string, value: string) => void;
  onShowChat: () => void;
  claimExtra?: React.ReactNode;
}) {
  const { T, bi, lang } = useI18n();
  const still = useReducedMotion();
  const [edit, setEdit] = useState<RowKey | "items" | null>(null);
  const fact = (k: FactKey) => {
    const f = c.facts.find((x) => x.key === k);
    return f?.value && known(f) ? f : undefined;
  };
  const ordered = fact("item_ordered"), received = fact("item_received");
  const reason = fact("rejection_reason");
  const context = fact("chat_context");
  const chatShown = !!chat?.turns.length && known({ evidenceIds: [chat.evidenceId] } as Fact);
  const claimMatters = chatShown || reason?.value === "substitute_approved";

  const source = (f: Fact | undefined) => {
    if (!f) return null;
    if (f.source === "user") return <span className="text-sm text-muted-foreground">{T("you said", "আপনি বলেছেন")}</span>;
    const ev = c.evidence.find((e) => e.id === f.evidenceIds[0]);
    if (!ev) return <span className="text-sm text-muted-foreground">{T("from your story", "আপনার লেখা থেকে")}</span>;
    return (
      <button
        type="button"
        onClick={() => onPoint(ev.id, f.value)}
        className="-mx-1 inline-flex min-h-9 items-center gap-1 rounded-sm px-1 text-sm text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <FileText aria-hidden className="size-3.5" />
        {bi(KIND_LABEL[ev.kind])}
        <span className="sr-only">{T("Show where", "কোথায় আছে দেখান")}</span>
      </button>
    );
  };

  const clash = dateClash(c);
  const day = (iso: string) => formatDateDisplay(iso, lang);
  const prior = fact("prior_action");
  const label = (list: { id: string; label: { en: string; bn: string } }[], id: string) => {
    const hit = list.find((o) => o.id === id);
    return hit ? bi(hit.label) : "";
  };
  const rows: { key: RowKey; name: string; value: string; from: React.ReactNode }[] = [
    { key: "channel", name: T("Bought from", "কিনেছেন"), value: c.channel === "other" && !c.answered?.includes("channel") ? "" : label(CHANNEL_CHOICES, c.channel), from: null },
    { key: "seller", name: T("Seller", "বিক্রেতা"), value: fact("seller")?.value ?? "", from: source(fact("seller")) },
    { key: "order_date", name: T("Ordered on", "অর্ডার করেছেন"), value: fact("order_date") ? day(fact("order_date")!.value) : "", from: source(fact("order_date")) },
    { key: "delivery_date", name: T("Arrived on", "হাতে পেয়েছেন"), value: !clash && fact("delivery_date") ? day(fact("delivery_date")!.value) : "", from: source(fact("delivery_date")) },
    { key: "payment", name: T("Paid by", "টাকা দিয়েছেন"), value: label(PAYMENT_CHOICES, c.paymentChannel), from: null },
    { key: "prior_action", name: T("Return", "ফেরত"), value: prior ? (prior.value === "none" ? T("Not asked for yet", "এখনো চাননি") : bi(VALUE_LABEL[prior.value])) : "", from: source(prior) },
    ...(reason && !["none", "substitute_approved"].includes(reason.value)
      ? [{ key: "rejection_reason" as const, name: T("Their reason", "ওদের কারণ"), value: bi(VALUE_LABEL[reason.value]), from: source(reason) }] : []),
  ];
  const shown = rows.filter((r) => r.value);

  return (
    <ol className="relative">
      <Stop on={!!(ordered && received)}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl leading-snug">{T("What you wanted, and what came", "কী চেয়েছিলেন, কী এসেছে")}</h2>
          {(ordered || received) && edit !== "items" && <EditButton label={T("Correct the items", "পণ্যের নাম ঠিক করুন")} onClick={() => setEdit("items")} />}
        </div>
        {edit === "items" ? (
          <ItemsEdit c={c} onDone={() => setEdit(null)} />
        ) : (
          <div className="relative mt-4 grid grid-cols-2 gap-3 sm:gap-5">
            <ItemPicture name={T("You ordered", "চেয়েছিলেন")} f={ordered} other={received?.value} c={c} busy={busy} onPoint={onPoint} />
            <ItemPicture name={T("What arrived", "এসেছে")} f={received} other={ordered?.value} c={c} busy={busy} onPoint={onPoint} wrong />
            {ordered && received && (
              <div className="col-span-2">
                {sameItem(ordered.value, received.value)
                  ? <p className="text-muted-foreground">{T("The names are the same. Write in your story what is wrong with it.", "নাম দুটো একই। কী সমস্যা, সেটা আপনার লেখায় জানান।")}</p>
                  : <FallingStamp word={T("Not the same item", "এক জিনিস নয়")} tone="risk" delay={0.2} />}
              </div>
            )}
          </div>
        )}
      </Stop>

      {claimMatters && (
        <Stop on={!!context && context.value !== "unclear"}>
          <h2 className="text-xl leading-snug">{T("Is the seller’s claim true?", "বিক্রেতার কথা কি মেলে?")}</h2>
          <div className="mt-4">
            {chatShown ? (
              <ClaimCheck claim={reason?.value} context={context?.value} reading={chat} onShow={c.evidence.find((e) => e.id === chat?.evidenceId)?.lines?.length ? onShowChat : undefined}>
                {claimExtra}
              </ClaimCheck>
            ) : (
              <p className="leading-relaxed text-muted-foreground">
                {T(
                  "They say you agreed to another item. Add your chat with them, and we will show what your reply really answered.",
                  "ওরা বলছে, আপনি অন্য পণ্যে রাজি ছিলেন। ওদের সঙ্গে চ্যাটের ছবি দিন, আপনার উত্তরটা কোন কথার ছিল দেখিয়ে দেব।",
                )}
              </p>
            )}
          </div>
        </Stop>
      )}

      <Stop on={shown.length > 2} last>
        <h2 className="text-xl leading-snug">{T("The rest", "বাকি তথ্য")}</h2>
        {shown.length === 0 && (
          <p className="mt-2 text-muted-foreground">{busy ? T("Looking for the shop, dates and payment.", "দোকান, তারিখ আর টাকার কথা খুঁজছি।") : T("Nothing yet.", "এখনো কিছু নেই।")}</p>
        )}
        <dl className="mt-2">
          <AnimatePresence initial={false}>
            {shown.map((r) => (
              <motion.div
                key={r.key}
                initial={still ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="overflow-hidden border-b border-border last:border-b-0"
              >
                {edit === r.key ? (
                  <RowEdit c={c} row={r.key} name={r.name} onDone={() => setEdit(null)} />
                ) : (
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 py-1.5">
                    <div className="grid gap-x-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline">
                      <dt className="text-sm text-muted-foreground">{r.name}</dt>
                      <dd className="flex flex-wrap items-baseline gap-x-3">
                        <span className="text-base font-medium break-words">{r.value}</span>
                        {r.from}
                      </dd>
                    </div>
                    <EditButton label={`${T("Correct", "ঠিক করুন")}: ${r.name}`} onClick={() => setEdit(r.key)} />
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </dl>
      </Stop>
    </ol>
  );
}

function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="ghost" size="icon" aria-label={label} title={label} className="size-11 shrink-0 text-muted-foreground hover:text-foreground" onClick={onClick}>
      <Pencil aria-hidden className="size-4" />
    </Button>
  );
}

/** One of the two items, cut out of the buyer's own picture when the AI saw it there. */
export function ItemPicture({ name, f, other, c, busy, onPoint, wrong }: {
  name: string; f: Fact | undefined; other?: string; c: CaseView; busy?: boolean; wrong?: boolean; onPoint?: (evidenceId: string, value: string) => void;
}) {
  const { T } = useI18n();
  const still = useReducedMotion();
  const ev: Evidence | undefined = c.evidence.find((e) => e.id === f?.evidenceIds[0]);
  const line = ev?.lines?.find((l) => l.role === "item");
  const odd = differingWords(f?.value ?? "", other ?? "");
  return (
    <div className="min-w-0">
      <p className="text-sm text-muted-foreground">{name}</p>
      <div className="mt-2 grid h-36 place-items-center overflow-hidden rounded-lg border border-border bg-card sm:h-44">
        {f && ev && line?.box && ev.size ? (
          <motion.button
            type="button"
            disabled={!onPoint}
            onClick={() => onPoint?.(ev.id, f.value)}
            className="size-full rounded-lg bg-white p-2 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
            initial={still ? false : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <span className="grid size-full place-items-center [container-type:size]">
              <Cutout contain url={fileUrl(c.id, ev.id)} size={ev.size} line={line} label={f.value} className="border-0" />
            </span>
          </motion.button>
        ) : (
          <span className={cn("px-3 text-center text-sm text-muted-foreground", busy && !f && "animate-pulse")}>
            {f ? T("No picture of it", "ছবি নেই") : busy ? T("Looking for it", "খুঁজছি") : T("Not known yet", "এখনো জানা নেই")}
          </span>
        )}
      </div>
      {f && (
        <p className="mt-2 leading-snug font-medium break-words">
          {f.value.split(/(\s+)/).map((w, i) => {
            const odds = !!other && odd.has(w.toLowerCase().replace(/[,()–—-]+/g, ""));
            return <span key={i} className={cn(odds && (wrong ? "text-risk underline decoration-2 underline-offset-4" : "underline decoration-primary decoration-2 underline-offset-4"))}>{w}</span>;
          })}
        </p>
      )}
    </div>
  );
}

function ItemsEdit({ c, onDone }: { c: CaseView; onDone: () => void }) {
  const { T } = useI18n();
  const { busy, run } = useCaseAction(c.id);
  const val = (k: FactKey) => c.facts.find((f) => f.key === k)?.value ?? "";
  const [a, setA] = useState(val("item_ordered"));
  const [b, setB] = useState(val("item_received"));
  return (
    <form
      className="mt-4 grid gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run("items", () => patchCase(c.id, { facts: [
          { key: "item_ordered", value: a.trim(), status: "confirmed" },
          { key: "item_received", value: b.trim(), status: "confirmed" },
        ] }))) onDone();
      }}
    >
      <label className="text-sm">{T("You ordered", "চেয়েছিলেন")}<Input value={a} maxLength={200} autoFocus onChange={(e) => setA(e.target.value)} className="mt-1 h-12 text-base" /></label>
      <label className="text-sm">{T("What arrived", "এসেছে")}<Input value={b} maxLength={200} onChange={(e) => setB(e.target.value)} className="mt-1 h-12 text-base" /></label>
      <SaveRow busy={!!busy} ok={!!a.trim() && !!b.trim()} onCancel={onDone} />
    </form>
  );
}

function SaveRow({ busy, ok, onCancel }: { busy: boolean; ok: boolean; onCancel: () => void }) {
  const { T } = useI18n();
  return (
    <div className="flex gap-2">
      <Button type="submit" size="lg" disabled={busy || !ok}><Check aria-hidden />{T("Save", "ঠিক আছে")}</Button>
      <Button type="button" size="lg" variant="ghost" onClick={onCancel}><X aria-hidden />{T("Cancel", "বাদ দিন")}</Button>
    </div>
  );
}

function RowEdit({ c, row, name, onDone }: { c: CaseView; row: RowKey; name: string; onDone: () => void }) {
  const { T } = useI18n();
  const { busy, run } = useCaseAction(c.id);
  const now = row === "channel" ? c.channel : row === "payment" ? c.paymentChannel : c.facts.find((f) => f.key === row)?.value ?? "";
  const [value, setValue] = useState(now);
  const choices = choicesFor(row, c.channel);
  const isDate = DATES.includes(row as FactKey);
  const ok = isDate ? isCalendarDate(value) && value <= c.today : !!value.trim();
  if (choices.length)
    return (
      <div className="py-3">
        <p className="mb-2 text-sm text-muted-foreground">{name}</p>
        <Choices list={choices} value={now} busy={!!busy} onPick={async (id) => { if (id === now || (await run(row, () => patchCase(c.id, choicePatch(row, id))))) onDone(); }} />
        <Button type="button" variant="ghost" className="mt-1 -ml-3" onClick={onDone}>{T("Cancel", "বাদ দিন")}</Button>
      </div>
    );
  return (
    <form
      className="grid gap-3 py-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(row, () => patchCase(c.id, { facts: [{ key: row as FactKey, value: value.trim(), status: "confirmed" }] }))) onDone();
      }}
    >
      <label className="text-sm text-muted-foreground">
        {name}
        <Input
          type={isDate ? "date" : "text"} value={value} autoFocus maxLength={200} max={isDate ? c.today : undefined}
          onChange={(e) => setValue(e.target.value)} className="mt-1 h-12 max-w-sm text-base text-foreground"
        />
      </label>
      {isDate && value > c.today && <p className="text-sm text-risk">{T("That day has not come yet.", "এই তারিখ এখনো আসেনি।")}</p>}
      <SaveRow busy={!!busy} ok={ok} onCancel={onDone} />
    </form>
  );
}
