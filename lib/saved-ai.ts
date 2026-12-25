/**
 * Real model answers recorded once for the fictional sample cases (scripts/record-ai.mjs).
 * They let the samples run without internet or quota. The UI always labels them as saved.
 *
 * Sample dates move with the calendar, so dates are swapped for numbered marks before hashing
 * and swapped back in the answer. Any other change to the prompt is a miss, never a wrong answer.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export type SavedAnswer = { model: string; at: string; content: string };
type Store = Record<string, SavedAnswer>;

const file = path.join(process.cwd(), "fixtures", "saved-ai.json");
let cache: { mtime: number; store: Store } | undefined;

function load(): Store {
  try {
    const mtime = fs.statSync(file).mtimeMs;
    if (cache?.mtime !== mtime) cache = { mtime, store: JSON.parse(fs.readFileSync(file, "utf8")) as Store };
    return cache.store;
  } catch {
    return {};
  }
}

const ISO = /\d{4}-\d{2}-\d{2}/g;
const mark = (i: number) => `<date-${i + 1}>`;

function withMarks(text: string) {
  const dates = [...new Set(text.match(ISO) ?? [])];
  return { dates, text: text.replace(ISO, (d) => mark(dates.indexOf(d))) };
}

const keyFor = (system: string, user: string) =>
  crypto.createHash("sha256").update(JSON.stringify([system, user])).digest("hex").slice(0, 32);

export const hasSavedAi = () => process.env.AINPATH_SAVED_AI !== "0" && Object.keys(load()).length > 0;

export function savedAnswer(system: string, user: string): SavedAnswer | undefined {
  if (!hasSavedAi()) return undefined;
  const { dates, text } = withMarks(user);
  const hit = load()[keyFor(system, text)];
  if (!hit) return undefined;
  return { ...hit, content: hit.content.replace(/<date-(\d+)>/g, (m, n) => dates[Number(n) - 1] ?? m) };
}

export function recordAnswer(system: string, user: string, model: string, content: string) {
  const { dates, text } = withMarks(user);
  const store = { ...load() };
  store[keyFor(system, text)] = {
    model,
    at: new Date().toISOString().slice(0, 10),
    content: content.replace(ISO, (d) => (dates.includes(d) ? mark(dates.indexOf(d)) : d)),
  };
  fs.writeFileSync(file, JSON.stringify(store, null, 1) + "\n");
}

/** Saved screenshot readings are keyed by the exact file. */
export const savedImageAnswer = (sha256: string): SavedAnswer | undefined =>
  hasSavedAi() ? load()["image:" + sha256] : undefined;

export function recordImageAnswer(sha256: string, model: string, content: string) {
  fs.writeFileSync(file, JSON.stringify({
    ...load(), ["image:" + sha256]: { model, at: new Date().toISOString().slice(0, 10), content },
  }, null, 1) + "\n");
}
