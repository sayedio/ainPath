/**
 * Turns the vision model's plain lines into text, sides and places on the picture. Pure code, used
 * while the answer streams in, for recorded answers, and by the tests.
 */
import { formatDateDisplay } from "./bn-format";
import { findDates, normForMatch } from "./text";
import type { EvidenceKind, EvidenceLine } from "./types";

type Size = { w: number; h: number };
export type ReadEvent = { kind: EvidenceKind } | { line: EvidenceLine };
export interface PictureReading {
  kind: EvidenceKind;
  lines: EvidenceLine[];
  app?: string;
}

const KINDS: Record<string, EvidenceKind> = {
  chat: "chat", order: "order", delivery: "delivery", payment: "receipt", rejection: "rejection",
  terms: "terms", item: "delivery", other: "other",
};
const TAG = /^(KIND|APP|NAME|ITEM|L|R|T)(?=[\s:[]|$)[\s:]*(.*)$/;
const BOX = /\[\s*(\d{1,4})\s*,\s*(\d{1,4})\s*,\s*(\d{1,4})\s*,\s*(\d{1,4})\s*\]/;
const clean = (s: string) => s.replace(/^\s*<|>\s*$/g, "").replace(/\s+/g, " ").trim();
const clamp = (n: number) => Math.min(1, Math.max(0, Math.round(n * 1e4) / 1e4));

/** The model counts 0-1000 along the longer side of the picture, on both axes. */
function place(raw: number[], size: Size, ownAxis: boolean): EvidenceLine["box"] {
  const long = Math.max(size.w, size.h) / 1000;
  const fx = ownAxis ? 0.001 : long / size.w;
  const fy = ownAxis ? 0.001 : long / size.h;
  const box: NonNullable<EvidenceLine["box"]> = [clamp(raw[0] * fx), clamp(raw[1] * fy), clamp(raw[2] * fx), clamp(raw[3] * fy)];
  return box[2] - box[0] > 0.004 && box[3] - box[1] > 0.004 ? box : undefined;
}

export function pictureReader(size: Size | null, emit: (e: ReadEvent) => void = () => {}) {
  const found: { line: EvidenceLine; raw?: number[] }[] = [];
  let kind: EvidenceKind | undefined;
  let app: string | undefined;
  let ownAxis = false;
  let rest = "";

  const add = (side: EvidenceLine["side"], text: string, raw: number[] | undefined, role?: EvidenceLine["role"]) => {
    if (!text) return;
    if (size && raw) {
      const long = Math.max(size.w, size.h) / 1000;
      // Past the edge of the picture means that this answer counted each side on its own.
      if (raw[2] * long > size.w * 1.06 || raw[3] * long > size.h * 1.06) ownAxis = true;
    }
    const line: EvidenceLine = { side, text, ...(role ? { role } : {}) };
    const box = size && raw && place(raw, size, ownAxis);
    if (box) line.box = box;
    found.push({ line, raw });
    emit({ line });
  };

  const take = (source: string) => {
    const s = source.trim().replace(/^[-*•]\s+/, "");
    if (!s || s.startsWith("```")) return;
    const m = s.match(TAG);
    const raw = s.match(BOX)?.slice(1).map(Number);
    const text = clean((m ? m[2] : s).replace(BOX, " "));
    if (!kind && (!m || m[1] === "KIND")) {
      kind = KINDS[text.toLowerCase().match(/^[a-z]+/)?.[0] ?? ""];
      if (kind) return emit({ kind });
    }
    if (!m) {
      // A bubble the model broke over two lines.
      const last = found.at(-1)?.line;
      if (last && !raw) last.text += " " + text;
      return;
    }
    if (m[1] === "APP") app = text || undefined;
    else if (m[1] === "NAME") add("T", text, raw, "shop");
    else if (m[1] === "ITEM") add("T", text, raw, "item");
    else if (m[1] !== "KIND") add(m[1] as EvidenceLine["side"], text, raw);
  };

  return {
    push(chunk: string) {
      const parts = (rest + chunk).split("\n");
      rest = parts.pop() ?? "";
      parts.forEach(take);
    },
    end(): PictureReading | null {
      take(rest);
      rest = "";
      const lines = found.map(({ line, raw }) => {
        const box = size && raw ? place(raw, size, ownAxis) : undefined;
        return box ? { ...line, box } : line;
      });
      if (!lines.length) return null;
      const chat = lines.some((l) => l.side !== "T");
      const settled = kind === "chat" && !chat ? "other" : kind ?? (chat ? "chat" : "other");
      return { kind: settled, lines: settled === "chat" ? lines : joinRows(lines), ...(app ? { app } : {}) };
    },
  };
}

export function parseReading(content: string, size: Size | null): PictureReading | null {
  const reader = pictureReader(size);
  reader.push(content);
  return reader.end();
}

/** "Order date" and "5 Dec 2026" on the same row belong together. */
function joinRows(lines: EvidenceLine[]): EvidenceLine[] {
  const out: EvidenceLine[] = [];
  for (const line of lines) {
    const last = out.at(-1);
    const a = last?.box, b = line.box;
    const sameRow = a && b && !last.role && !line.role && b[0] >= a[2] &&
      Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.6 * Math.min(a[3] - a[1], b[3] - b[1]);
    if (sameRow)
      out[out.length - 1] = {
        side: "T",
        text: `${last.text.replace(/\s*[:：]\s*$/, "")}: ${line.text.replace(/^[:：]\s*/, "")}`,
        box: [a[0], Math.min(a[1], b[1]), b[2], Math.max(a[3], b[3])],
      };
    else out.push(line);
  }
  return out;
}

/** The text the rules and the language model work on. Chat apps draw the phone owner's messages on the right. */
export function linesToText(kind: EvidenceKind, lines: EvidenceLine[]): string {
  if (kind !== "chat") {
    const item = lines.find((l) => l.role === "item")?.text;
    return [...(item ? [`Product: ${item}`] : []), ...lines.filter((l) => !l.role).map((l) => l.text)].join("\n");
  }
  let day = "";
  const out: string[] = [];
  for (const line of lines) {
    if (line.role) continue;
    if (line.side === "T") {
      // A heading such as "5 Dec 2026, 6:02 PM" dates the messages under it. One without a year does not.
      const iso = findDates(line.text)[0];
      if (iso || /\d/.test(line.text)) day = iso ? `[${formatDateDisplay(iso, "en")}] ` : "";
      continue;
    }
    out.push(`${day}${line.side === "R" ? "Buyer" : "Seller"}: ${line.text}`);
  }
  return out.join("\n");
}

/** Which line on the picture each chat turn is, so the thread can be drawn on the picture itself. */
export function turnLines(lines: EvidenceLine[], turns: { text: string }[]): number[] {
  let at = 0;
  return turns.map((turn) => {
    const want = normForMatch(turn.text);
    for (let i = at; i < lines.length; i++) {
      if (lines[i].side === "T" || normForMatch(lines[i].text) !== want) continue;
      at = i + 1;
      return i;
    }
    return -1;
  });
}

/** The line a fact was read from: the one that holds its value, or its date. */
export function lineOf(lines: EvidenceLine[] | undefined, value: string): number {
  if (!lines || !value) return -1;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return lines.findIndex((l) => findDates(l.text).includes(value));
  const want = normForMatch(value);
  const exact = lines.findIndex((l) => normForMatch(l.text).includes(want));
  if (exact >= 0) return exact;
  // "Aster X1 Lite Headphone, Blue" was put together from two rows: point at the first.
  const head = normForMatch(value.split(",")[0]);
  return head.length > 3 ? lines.findIndex((l) => normForMatch(l.text).includes(head)) : -1;
}
