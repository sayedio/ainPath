/** What still has to be asked. Everything the pictures already answered is left out. */
import type { CaseRecord } from "./types";

export type QuestionId = "items" | "chat_context" | "channel" | "delivery_date" | "payment" | "prior_action" | "rejection_reason";

export function openQuestions(
  c: Pick<CaseRecord, "facts" | "evidence" | "channel" | "paymentChannel" | "answered">,
): QuestionId[] {
  const fact = (key: string) => c.facts.find((f) => f.key === key);
  const has = (key: string) => !!fact(key)?.value;
  const asked = (q: QuestionId) => !!c.answered?.includes(q);
  const out: QuestionId[] = [];
  if (!(has("item_ordered") && has("item_received")) && !asked("items")) out.push("items");
  if (c.evidence.some((e) => e.kind === "chat") && fact("chat_context")?.value === "unclear" && fact("chat_context")?.source !== "user" && !asked("chat_context"))
    out.push("chat_context");
  if (c.channel === "other" && !asked("channel")) out.push("channel");
  if (dateClash(c) || (!has("delivery_date") && !asked("delivery_date"))) out.push("delivery_date");
  if (c.paymentChannel === "UNKNOWN" && !asked("payment")) out.push("payment");
  if (!has("prior_action") && !asked("prior_action") && c.channel !== "other") out.push("prior_action");
  if (fact("prior_action")?.value === "platform_return_rejected" && !has("rejection_reason") && !asked("rejection_reason")) out.push("rejection_reason");
  return out;
}

/** Two papers give two delivery days, and only the buyer knows which one is right. */
export function dateClash(c: Pick<CaseRecord, "facts">): [string, string] | null {
  const main = c.facts.find((f) => f.key === "delivery_date");
  const other = c.facts.find((f) => f.key === "delivery_date_alt");
  return main?.value && other?.value && main.value !== other.value && main.status !== "confirmed" ? [main.value, other.value] : null;
}

/** The words that are in one product name but not in the other, so the eye goes to the difference. */
export function differingWords(a: string, b: string): Set<string> {
  const words = (s: string) => s.toLowerCase().split(/[\s,()–—-]+/).filter(Boolean);
  const other = new Set(words(b));
  return new Set(words(a).filter((w) => !other.has(w)));
}
