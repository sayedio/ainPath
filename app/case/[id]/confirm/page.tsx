"use client";

import { use, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BusyInline, BusyOverlay, BusySpinner } from "@/components/busy-overlay";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { StepNav } from "@/components/case-shell";
import { Stamp } from "@/components/stamp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCase } from "@/hooks/use-case";
import { useI18n } from "@/lib/i18n/context";
import { analyzeCase, patchCase } from "@/lib/client";
import { todayIso } from "@/lib/engines/deadline";
import { DATE_KEYS, FACT_OPTIONS } from "@/lib/facts";
import { factDisplay } from "@/lib/labels";
import type { CaseView, Fact, FactKey, FactStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const ROUTE_KEYS_DARAZ: FactKey[] = [
  "item_ordered",
  "item_received",
  "prior_action",
  "rejection_reason",
  "chat_context",
  "delivery_date",
];
const ROUTE_KEYS_FB: FactKey[] = [
  "item_ordered",
  "item_received",
  "has_receipt",
  "chat_context",
  "delivery_date",
];

function FactRow({
  f,
  ask,
  why,
  files,
  saving,
  onSave,
  onPickAlt,
}: {
  f: Fact;
  ask: string;
  why: string;
  /** names of the files this answer was read from */
  files: string[];
  saving: boolean;
  onSave: (key: FactKey, change: { value?: string; status: FactStatus }) => void;
  onPickAlt: () => void;
}) {
  const { t, T, lang } = useI18n();
  const C = t.confirm;
  const [edit, setEdit] = useState({ source: f.value, value: f.value });
  const [open, setOpen] = useState(false);
  const [bad, setBad] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const draft = edit.source === f.value ? edit.value : f.value;
  const fieldId = `fact-${f.key}`;
  const options = FACT_OPTIONS[f.key];
  const isDate = DATE_KEYS.includes(f.key);
  const tone = ({ confirmed: "ok", disputed: "risk", unreadable: "warn", candidate: "muted", missing: "muted" } as const)[f.status];
  const shown = factDisplay(f.key, f.value, lang);

  function save(status: FactStatus) {
    // An empty or future date would give a wrong deadline.
    if (input.current && !input.current.checkValidity()) return setBad(true);
    setBad(false);
    setOpen(false);
    onSave(f.key, { ...(draft !== f.value ? { value: draft.trim() } : {}), status });
  }

  if (f.status === "confirmed" && !open) {
    return (
      <li className="flex items-center gap-3 rounded-xl border border-border bg-card py-2 pr-2 pl-4 sm:pl-6">
        <div className="min-w-0 flex-1 py-1">
          <p className="text-sm text-muted-foreground">{ask}</p>
          <p className="font-medium break-words">{shown}</p>
        </div>
        {saving ? <BusySpinner className="size-4" /> : <Stamp tone="ok">{t.status.confirmed}</Stamp>}
        <Button type="button" variant="ghost" size="sm" aria-label={`${T("Change", "বদলান")}: ${ask}`} onClick={() => setOpen(true)}>
          {T("Change", "বদলান")}
        </Button>
      </li>
    );
  }

  return (
    <li className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={fieldId} className="font-medium">{ask}</label>
        <Stamp tone={tone} className="shrink-0">{t.status[f.status]}</Stamp>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{why}</p>

      {f.key === "delivery_date_alt" ? (
        <div className="mt-4 rounded-lg border border-dashed border-[color-mix(in_oklch,var(--warn)_40%,transparent)] bg-[color-mix(in_oklch,var(--warn)_8%,transparent)] p-4">
          <p className="font-medium">{C.conflictTitle}</p>
          <p className="mt-1 text-sm text-muted-foreground">{C.conflictBody}</p>
          <Button id={fieldId} size="sm" variant="outline" className="mt-3" disabled={saving} onClick={onPickAlt}>
            {C.use}: {shown}
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-4">
            {options ? (
              <select
                id={fieldId}
                value={draft}
                className="h-12 w-full rounded-lg border border-input bg-card px-3 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                onChange={(e) => setEdit({ source: f.value, value: e.target.value })}
              >
                {!draft && <option value="">{T("Choose an answer", "উত্তর বেছে নিন")}</option>}
                {options.map((o) => (
                  <option key={o} value={o}>{factDisplay(f.key, o, lang)}</option>
                ))}
              </select>
            ) : (
              <Input
                id={fieldId}
                ref={input}
                type={isDate ? "date" : "text"}
                {...(isDate ? { min: "2015-01-01", max: todayIso() } : { maxLength: 300 })}
                value={draft}
                aria-invalid={bad || undefined}
                aria-describedby={bad ? `${fieldId}-error` : undefined}
                placeholder={C.missing}
                onChange={(e) => {
                  setBad(false);
                  setEdit({ source: f.value, value: e.target.value });
                }}
              />
            )}
            {bad && (
              <p id={`${fieldId}-error`} className="mt-2 text-sm text-[var(--risk)]">
                {T("Enter a full date that is not in the future.", "পুরো তারিখ দিন। ভবিষ্যতের তারিখ হবে না।")}
              </p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-primary/60 bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary dark:border-primary/60 dark:bg-primary/10 dark:hover:bg-primary/20"
              disabled={saving || !draft.trim()}
              onClick={() => save("confirmed")}
            >
              {C.confirm}
            </Button>
            {(["disputed", "unreadable"] as const).map((status) => (
              <Button
                key={status}
                type="button"
                variant="ghost"
                aria-pressed={f.status === status}
                className={cn(f.status === status && "bg-muted")}
                disabled={saving}
                onClick={() => save(status)}
              >
                {status === "disputed" ? C.dispute : C.unreadable}
              </Button>
            ))}
            {saving && <BusyInline label={t.common.saving} className="text-sm text-muted-foreground" />}
          </div>
        </>
      )}

      {files.length > 0 && (
        <p className="mt-3 text-sm break-words text-muted-foreground">
          {T("Read from", "যেখান থেকে পড়া")}: {files.join(", ")}
        </p>
      )}
    </li>
  );
}

export default function ConfirmPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, T, fmt } = useI18n();
  const C = t.confirm;
  const router = useRouter();
  const { data, setData, loading, error } = useCase(id);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState<FactKey[]>([]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const [agentStatus, setAgentStatus] = useState<Record<string, string>>({});

  const routeKeys = useMemo(() => {
    if (!data) return [];
    const base = data.channel === "facebook" ? ROUTE_KEYS_FB : ROUTE_KEYS_DARAZ;
    const keys = [...base];
    if (data.facts.some((f) => f.key === "delivery_date_alt")) {
      const i = keys.indexOf("delivery_date");
      keys.splice(i + 1, 0, "delivery_date_alt");
    }
    return keys;
  }, [data]);

  /** Changes are saved one after another, so a quick second tap is never dropped. */
  function change(key: FactKey, action: () => Promise<CaseView>) {
    setSaving((s) => [...s, key]);
    queue.current = queue.current.then(async () => {
      try {
        setData(await action());
      } catch {
        toast.error(t.common.error);
      } finally {
        setSaving((s) => s.filter((k, i) => i !== s.indexOf(key)));
      }
    });
  }

  async function run(view: CaseView) {
    if (!view.evidence.length) return;
    setBusy(true);
    setAgentStatus({});
    try {
      const c = await analyzeCase(id, (ev) => {
        if ("agent" in ev && ev.agent) {
          setAgentStatus((s) => ({ ...s, [ev.agent]: ev.status }));
        }
      });
      setData(c);
      router.push(`/case/${id}/compare`);
    } catch {
      toast.error(t.common.error);
      setBusy(false);
    }
  }

  if (loading) return <CaseLoading />;
  if (error || !data) return <CaseMissing />;

  const otherFacts = data.facts.filter((f) => !routeKeys.includes(f.key));
  const factMap = Object.fromEntries(data.facts.map((f) => [f.key, f])) as Record<
    FactKey,
    Fact | undefined
  >;

  const row = (key: FactKey) => {
    const f = factMap[key] ?? { key, value: "", status: "candidate" as const, evidenceIds: [], source: "user" as const };
    return (
      <FactRow
        key={key}
        f={f}
        ask={C.ask[key]}
        why={C.why[key]}
        files={data.evidence.filter((e) => f.evidenceIds.includes(e.id)).map((e) => e.filename)}
        saving={saving.includes(key)}
        onSave={(k, u) => change(k, () => patchCase(id, { facts: [{ key: k, ...u }] }))}
        onPickAlt={() => change("delivery_date_alt", () => patchCase(id, { facts: [{ key: "delivery_date_alt", pick: true }] }))}
      />
    );
  };
  const asked = [...routeKeys, ...otherFacts.map((f) => f.key)].filter((k) => k !== "delivery_date_alt");
  // Two different dates need a real choice, so they are never confirmed together with the rest.
  const open = asked.filter((k) => factMap[k]?.value && factMap[k]?.status === "candidate" && !(k === "delivery_date" && factMap.delivery_date_alt?.value));
  const done = asked.filter((k) => factMap[k]?.status === "confirmed").length;

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl">{C.title}</h1>
      <p className="mt-2 text-muted-foreground">{C.lead}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <p className="text-sm font-medium" aria-live="polite">
          {fmt(T("{n} of {total} confirmed", "{total}টির মধ্যে {n}টি নিশ্চিত"), { n: done, total: asked.length })}
        </p>
        {open.length > 1 && (
          <Button
            type="button"
            variant="outline"
            disabled={saving.length > 0 || busy}
            onClick={() => change(open[0], () => patchCase(id, { facts: open.map((key) => ({ key, status: "confirmed" as const })) }))}
          >
            {T("I read them, all are right", "পড়েছি, সব ঠিক আছে")}
          </Button>
        )}
      </div>

      <section className="mt-6">
        <h2 className="text-sm font-medium text-primary">{C.route}</h2>
        <ul className="mt-3 space-y-3">{routeKeys.map(row)}</ul>
      </section>

      {otherFacts.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-medium text-muted-foreground">{C.other}</h2>
          <ul className="mt-3 space-y-3">{otherFacts.map((f) => row(f.key))}</ul>
        </section>
      )}

      {!data.evidence.length && (
        <p className="mt-8 rounded-lg border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
          {C.errNeedDocs}{" "}
          <Link href={`/case/${id}/documents`} className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4">{t.docs.title}</Link>
        </p>
      )}

      {/* One main button: it runs the analysis, or just moves on if nothing changed since the last run. */}
      <StepNav
        caseId={id}
        back="documents"
        next={data.analysis ? "compare" : undefined}
        nextLabel={data.analysis ? undefined : busy ? C.running : C.run}
        nextDisabled={busy || saving.length > 0 || !data.evidence.length}
        onNext={data.analysis ? undefined : () => run(data)}
      />

      <BusyOverlay open={busy} title={C.running} detail={C.runningD}>
        <p className="text-sm font-medium text-foreground">{t.agents.title}</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {(["intake", "deadlines", "research", "review", "verify", "verify_p2"] as const).map((a) => (
            <li
              key={a}
              className={cn(
                "rounded-lg border px-3 py-2 text-sm",
                agentStatus[a] === "running" && "border-primary bg-primary/5",
                (agentStatus[a] === "done" || agentStatus[a] === "fallback") &&
                  "border-[color-mix(in_oklch,var(--ok)_40%,transparent)]"
              )}
            >
              <span className="font-medium">{t.memo.agent[a]}</span>
              <span className="ml-2 text-sm text-muted-foreground">
                {agentStatus[a]
                  ? t.agents[agentStatus[a] as keyof typeof t.agents] ?? agentStatus[a]
                  : t.agents.wait}
              </span>
            </li>
          ))}
        </ul>
      </BusyOverlay>
    </div>
  );
}
