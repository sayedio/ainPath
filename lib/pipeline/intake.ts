import { z } from "zod";
import type { AgentRun, CaseRecord, Evidence, Fact, FactKey, IntakeCandidate } from "../types";
import { llmInfo, llmJson, LLMError, modelFingerprint, sha, UNTRUSTED_NOTE, type Answered } from "../llm";
import { classifyChat } from "../chat";
import { caseNow, todayIso } from "../engines/deadline";
import { DATE_KEYS, FACT_OPTIONS, PROGRESS_KEYS } from "../facts";
import { findDates, isCalendarDate, normForMatch, normalizeDigits, usableEvidenceText } from "../text";

export { classifyChat, type ChatContext } from "../chat";

export const FACT_KEYS: FactKey[] = [
  "item_ordered",
  "item_received",
  "seller",
  "order_date",
  "delivery_date",
  "rejection_reason",
  "prior_action",
  "has_receipt",
  "chat_context",
  "delivery_estimate_in_order",
];

/** Progress facts are left out: no file says them, only the buyer in the case chat. */
const INTAKE_OPTIONS = Object.fromEntries(Object.entries(FACT_OPTIONS).filter(([k]) => !PROGRESS_KEYS.includes(k as FactKey)));

/** First date on a line that names it, skipping promised or estimated dates. */
function datesOnLines(text: string, label: RegExp): string[] {
  return text.split(/\r?\n/)
    .filter((l) => label.test(l) && !/estimated|expected|will (arrive|be)|deliver(y|ed)? by|আনুমানিক|সম্ভাব্য/i.test(l))
    .flatMap((l) => findDates(l).slice(0, 1));
}

const firstMatch = (t: string, re: RegExp) => t.match(re)?.[1]?.trim();
const joined = (ev: Evidence[], kinds: Evidence["kind"][]) =>
  ev
    .filter((e) => kinds.includes(e.kind))
    .map((e) => e.pages.map((p) => usableEvidenceText(p.text)).join("\n"))
    .join("\n");
const ids = (ev: Evidence[], kinds: Evidence["kind"][]) =>
  ev.filter((e) => kinds.includes(e.kind)).map((e) => e.id);

type Cand = IntakeCandidate;

const COLOUR = /^(?:Colou?r|রঙ|রং|কালার)\s*[:：]\s*(.+)$/iu;

/** The product on an order or a parcel: a labelled row, the row above its colour, or what the model saw. */
function itemIn(ev: Evidence[], label: RegExp): Cand | undefined {
  for (const e of ev) {
    const rows = e.pages.flatMap((p) => normalizeDigits(usableEvidenceText(p.text)).split(/\r?\n/)).map((l) => l.trim()).filter(Boolean);
    const named = rows.map((l) => l.match(label)?.[1]?.trim()).find(Boolean);
    const at = rows.findIndex((l) => COLOUR.test(l));
    const above = at > 0 && !/[:：]/.test(rows[at - 1]) ? rows[at - 1] : undefined;
    const name = named ?? above ?? e.lines?.find((l) => l.role === "item")?.text;
    if (!name) continue;
    const colour = rows[at]?.match(COLOUR)?.[1].trim();
    const value = colour && !normForMatch(name).includes(normForMatch(colour)) ? `${name}, ${colour}` : name;
    return { value: value.slice(0, 300), evidenceIds: [e.id] };
  }
}

export function docFacts(c: CaseRecord): Partial<Record<FactKey, Cand>> {
  const ev = c.evidence;
  const out: Partial<Record<FactKey, Cand>> = {};
  const order = normalizeDigits(joined(ev, ["order"]));
  const deliveryDates = ev.filter((e) => e.kind === "delivery").flatMap((e) =>
    datesOnLines(joined([e], ["delivery"]), /deliver|received on|ডেলিভারি|বিতরণ|পৌঁছে/iu)
      .map((value) => ({ value, evidenceIds: [e.id] }))
  );
  const rej = joined(ev, ["rejection"]);
  const chat = joined(ev, ["chat"]);

  const put = (k: FactKey, v: string | undefined, kinds: Evidence["kind"][]) => {
    if (v) out[k] = { value: v, evidenceIds: ids(ev, kinds) };
  };
  const kept = (kind: Evidence["kind"]) => ev.filter((e) => e.kind === kind);
  out.item_ordered = itemIn(kept("order"), /^(?:Item ordered|Product|Item|অর্ডার করা পণ্য|পণ্য)[ \t]*[:：][ \t]*(.+)/iu);
  put("seller", firstMatch(order, /(?:Seller|Sold by|Shop|বিক্রেতা)(?:[ \t]*[:：][ \t]*|[ \t]+)(.+)/iu), ["order"]);
  put("order_date", datesOnLines(order, /order date|ordered on|placed on|অর্ডারের তারিখ/iu)[0], ["order"]);
  if (!out.seller) {
    const talk = ev.find((e) => e.kind === "chat" && e.lines?.some((l) => l.role === "shop"));
    if (talk) out.seller = { value: talk.lines!.find((l) => l.role === "shop")!.text.slice(0, 120), evidenceIds: [talk.id] };
  }
  out.item_received = itemIn(kept("delivery"), /^(?:Item delivered|Item in box|Item received|প্রাপ্ত পণ্য)[ \t]*[:：][ \t]*(.+)/iu);
  out.delivery_date = deliveryDates[0];
  out.delivery_date_alt = deliveryDates.find((d) => d.value !== deliveryDates[0].value);

  if (rej.trim()) {
    const reason = firstMatch(rej, /Reason:\s*(.+)/i) ?? rej;
    const cat = /substitut|বিকল্প/i.test(reason)
      ? "substitute_approved"
      : /as described|description/i.test(reason)
        ? "item_as_described"
        : /window|expired|days/i.test(reason)
          ? "outside_window"
          : "other";
    out.rejection_reason = { value: cat, evidenceIds: ids(ev, ["rejection"]) };
    out.prior_action = { value: "platform_return_rejected", evidenceIds: ids(ev, ["rejection"]) };
  }
  if (chat.trim()) {
    const seller = out.seller?.value ?? (c.facts.find((f) => f.key === "seller")?.value || undefined);
    const contexts = ev.filter((e) => e.kind === "chat")
      .map((e) => ({ id: e.id, context: classifyChat(joined([e], ["chat"]), seller) }))
      .filter((entry) => entry.context !== "none");
    const unique = new Set(contexts.map((entry) => entry.context));
    out.chat_context = { value: unique.size > 1 ? "unclear" : contexts[0]?.context ?? "none", evidenceIds: contexts.map((entry) => entry.id) };
  }

  const hasReceipt =
    ev.some((e) => e.kind === "receipt") || (c.channel === "daraz" && ev.some((e) => e.kind === "order"));
  if (ev.length) out.has_receipt = { value: hasReceipt ? "yes" : "no", evidenceIds: ids(ev, ["receipt", "order"]) };

  if (order.trim()) {
    const has = /(estimated|expected) (delivery|arrival)|deliver(y|ed) by|delivery date|will arrive|arrives? by/i.test(order);
    out.delivery_estimate_in_order = { value: has ? "yes" : "no", evidenceIds: ids(ev, ["order"]) };
  }
  return out;
}

const IntakeSchema = z.object({
  facts: z.array(z.object({
    key: z.string(),
    value: z.string().trim().min(1).max(300),
    source: z.string().max(40),
    quote: z.string().trim().min(5).max(500),
  })).max(20),
});

const ORDERED = /order|bought|অর্ডার|কিনেছি|কিনি|kinechi|kinsi/iu;
const ARRIVED = /arriv|deliver|receiv|\bgot\b|\bcame\b|পেয়েছি|পেলাম|হাতে পা|এসেছে|এলো|ডেলিভারি পা|peyechi|peyesi|pelam|esheche|esechhe|aslo/iu;

function storyFallback(story: string): Record<string, string> {
  const o: Record<string, string> = {};
  const models = [...new Set([...story.matchAll(/model\s+([A-Za-z0-9]+)/gi)].map((m) => m[1].toUpperCase()))];
  if (models.length === 2) {
    o.item_ordered = `Model ${models[0]}`;
    o.item_received = `Model ${models[1]}`;
  }
  const seller = story.match(/(?:from|থেকে)\s+([A-Z][\w ]{2,24}?)(?:\s+(?:on|and|এ|এবং)|[,.]|\s+[\u0980-\u09FF])/);
  if (seller) o.seller = seller[1].trim();
  if (/reject|declin|বাতিল|প্রত্যাখ্যান/i.test(story)) o.prior_action = "platform_return_rejected";
  if (/substitut|বিকল্প/i.test(story) && o.prior_action) o.rejection_reason = "substitute_approved";
  if (/no receipt|রসিদ নেই|কোনো রসিদ/i.test(story)) o.has_receipt = "no";
  // A sentence with one full date and one of the two events. Anything less clear is asked instead.
  for (const sentence of story.split(/[।!?\n]|\.(?=\s|$)/)) {
    const days = findDates(sentence);
    const arrived = ARRIVED.test(sentence);
    if (days.length !== 1 || arrived === ORDERED.test(sentence)) continue;
    o[arrived ? "delivery_date" : "order_date"] ??= days[0];
  }
  return o;
}

async function modelCandidates(c: CaseRecord, useModel: boolean) {
  const sources = [
    { id: "story", text: usableEvidenceText(c.story), evidenceIds: [] as string[] },
    ...c.evidence.filter((e) => e.kind !== "terms").flatMap((e) =>
      e.pages.map((p) => ({
        id: e.id + ":" + p.page,
        kind: e.kind,
        text: usableEvidenceText(p.text).slice(0, 1800),
        evidenceIds: [e.id],
      }))),
  ].filter((source) => source.text.trim()).slice(0, 16);
  const hash = sha(JSON.stringify(["intake-v3", modelFingerprint(c), sources]));
  const previous = c.pipelineCache?.intake;
  if (previous?.hash === hash) return { ...previous, reused: true };

  const t0 = Date.now();
  const info = llmInfo(c);
  // A quick refresh keeps what the model found in files that are still here. The full read comes after.
  const candidates: Partial<Record<FactKey, Cand>> = useModel ? {} : Object.fromEntries(
    Object.entries(previous?.candidates ?? {}).filter(([, v]) => v.evidenceIds.every((id) => c.evidence.some((e) => e.id === id))));
  let note = sources.length ? "model-disabled" : "no-source-text";
  let usedModel = false;
  let answered: Answered | undefined;
  let reusable = useModel && (!info.enabled || !sources.length);

  if (useModel && info.enabled && sources.length) {
    try {
      const raw = await llmJson(c, {
        schema: IntakeSchema,
        onAnswer: (a) => { answered = a; },
        system: "Extract explicitly stated facts from an online-shopping dispute. Understand English, Bangla, and romanized Bangla. " + UNTRUSTED_NOTE +
          " Output {\"facts\":[{\"key\",\"value\",\"source\",\"quote\"}]}. Quote a verbatim line from that exact source. " +
          " Omit unmentioned values. Write dates as YYYY-MM-DD, reading numeric dates day first. Never fill in a missing year. " +
          " delivery_date is only a completed delivery, never an estimate. Allowed keys: " + FACT_KEYS.join(", ") +
          ". Allowed enum values: " + JSON.stringify(INTAKE_OPTIONS) + ". Do not interpret an address confirmation as substitution approval.",
        user: JSON.stringify(sources.map(({ id, text, ...rest }) => ({ id, text, kind: "kind" in rest ? rest.kind : "story" }))),
      });
      for (const fact of raw.facts) {
        if (!FACT_KEYS.includes(fact.key as FactKey)) continue;
        const key = fact.key as FactKey;
        const source = sources.find((entry) => entry.id === fact.source);
        const quote = normForMatch(fact.quote);
        if (!source || !quote || !normForMatch(source.text).includes(quote)) continue;
        const value = normalizeDigits(fact.value);
        const allowed = FACT_OPTIONS[key];
        if (allowed && !allowed.includes(value)) continue;
        if (DATE_KEYS.includes(key) && !findDates(fact.quote).includes(value)) continue;
        if (!allowed && !DATE_KEYS.includes(key) && !quote.includes(normForMatch(value))) continue;
        const old = candidates[key];
        if (old && old.evidenceIds.length >= source.evidenceIds.length) continue;
        candidates[key] = { value, evidenceIds: source.evidenceIds };
      }
      usedModel = Object.keys(candidates).length > 0;
      reusable = true;
      note = Object.keys(candidates).length + " source-backed model candidates";
    } catch (e) {
      note = e instanceof LLMError ? e.message : "invalid-output";
    }
  }

  for (const [key, value] of Object.entries(storyFallback(usableEvidenceText(c.story)))) {
    candidates[key as FactKey] ??= { value, evidenceIds: [] };
  }
  const run: AgentRun = {
    agent: "intake",
    status: usedModel ? "done" : "fallback",
    model: usedModel ? answered?.model ?? info.model : "rules",
    savedAt: usedModel ? answered?.savedAt : undefined,
    inputHash: hash,
    ms: Date.now() - t0,
    note,
    at: new Date().toISOString(),
  };
  if (reusable) (c.pipelineCache ??= {}).intake = { hash, candidates, run };
  return { hash, candidates, run, reused: false };
}

export async function runIntake(c: CaseRecord, opts: { model?: boolean } = {}): Promise<{ facts: Fact[]; run: AgentRun; reused: boolean }> {
  const intake = await modelCandidates(c, opts.model !== false);
  // A day that has not come yet was read wrong, so it is left out and asked.
  const today = todayIso(caseNow(c));
  const past = (all: Partial<Record<FactKey, Cand>>): Partial<Record<FactKey, Cand>> =>
    Object.fromEntries(Object.entries(all).filter(([k, v]) => !(v && DATE_KEYS.includes(k as FactKey) && v.value > today)));
  const docs = past(docFacts(c));
  const found = past(intake.candidates);
  const previous = new Map(c.facts.map((f) => [f.key, f]));
  const facts: Fact[] = [];
  for (const key of FACT_KEYS) {
    const old = previous.get(key);
    const model = found[key];
    const doc = docs[key];
    const candidate = doc?.value === "none" && key === "chat_context" && model?.evidenceIds.length
      ? model : doc ?? model;
    if (old?.source === "user") {
      facts.push({ ...old });
    } else if (candidate) {
      const same = old?.value === candidate.value;
      facts.push({
        key, value: candidate.value, status: same && old ? old.status : "candidate",
        evidenceIds: candidate.evidenceIds, source: candidate === doc ? "document" : "model",
      });
    } else if (old && ["disputed", "unreadable"].includes(old.status)) {
      facts.push({ ...old });
    } else {
      facts.push({ key, value: "", status: "candidate", evidenceIds: [], source: "model" });
    }
  }

  const delivery = facts.find((f) => f.key === "delivery_date")!;
  const savedAlt = previous.get("delivery_date_alt");
  const other = [docs.delivery_date, docs.delivery_date_alt, found.delivery_date, savedAlt?.source === "user" ? savedAlt : undefined]
    .find((candidate) => candidate && candidate.value !== delivery.value && isCalendarDate(candidate.value));
  if (delivery.value && other) {
    facts.push({
      key: "delivery_date_alt", value: other.value, evidenceIds: other.evidenceIds, status: "candidate",
      source: other === docs.delivery_date || other === docs.delivery_date_alt ? "document" : "model",
    });
    if (delivery.status !== "confirmed" && delivery.status !== "unreadable") delivery.status = "disputed";
  }
  facts.push(...c.facts.filter((f) => PROGRESS_KEYS.includes(f.key)).map((f) => ({ ...f })));
  return { facts, run: intake.run, reused: intake.reused };
}
