import type { EvidencePage } from "./types";
import { normForMatch, UNREADABLE_LINE } from "./text";

export {
  findDates,
  isCalendarDate,
  looksLikeInjection,
  normalizeDigits,
  normForMatch,
  usableEvidenceText,
} from "./text";

export async function extractPdf(
  buf: Buffer,
  maxPages: number
): Promise<{ pages: EvidencePage[]; truncated: boolean; total: number }> {
  const { getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  try {
    const pages: EvidencePage[] = [];
    for (let number = 1; number <= Math.min(pdf.numPages, maxPages); number++) {
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();
      const text = content.items.map((item) => "str" in item ? item.str + (item.hasEOL ? "\n" : "") : "").join("");
      pages.push(cleanPdfPage(text, number));
      page.cleanup();
    }
    return { pages, truncated: pdf.numPages > maxPages, total: pdf.numPages };
  } finally {
    await pdf.loadingTask.destroy();
  }
}

export { UNREADABLE_LINE };

/**
 * Some PDF fonts lose their Unicode mapping for Bengali conjuncts and extraction yields NUL
 * characters. Lines with such damage are replaced by a visible marker and page confidence drops,
 * so the UI can ask the user to correct them instead of silently analysing garbage.
 */
export function cleanPdfPage(raw: string, page: number): EvidencePage {
  const lines = raw.replace(/[ \t]+\n/g, "\n").split("\n");
  let bad = 0;
  let total = 0;
  const out = lines.map((l) => {
    if (!l.trim()) return l;
    total++;
    const nul = (l.match(/\u0000/g) || []).length;
    if (nul >= 2) {
      bad++;
      return UNREADABLE_LINE;
    }
    return l.replace(/\u0000/g, "");
  });
  const confidence = total ? Math.max(0, 1 - bad / total) : 0;
  return { page, text: out.join("\n").trim(), confidence: Number(confidence.toFixed(2)) };
}

const OCR_LIMIT_MS = 30_000;
let ocrDownUntil = 0;

/**
 * Reads the words in a picture without AI. The language files come from the internet, or from
 * TESSERACT_LANG_PATH. When they cannot be loaded the library never answers and only calls
 * errorHandler, so this ends the wait itself and does not try again for a minute.
 */
export async function extractImage(buf: Buffer): Promise<EvidencePage[]> {
  if (Date.now() < ocrDownUntil) throw new Error("ocr-unavailable");
  const { createWorker } = await import("tesseract.js");
  const langPath = process.env.TESSERACT_LANG_PATH?.trim();
  let giveUp: (why: Error) => void = () => {};
  const failed = new Promise<never>((_, reject) => { giveUp = reject; });
  failed.catch(() => {});
  const timer = setTimeout(() => giveUp(new Error("ocr-timeout")), OCR_LIMIT_MS);
  const making = createWorker("ben+eng", undefined, {
    ...(langPath ? { langPath, cacheMethod: "none" } : { cacheMethod: "readOnly" }),
    errorHandler: (e: unknown) => giveUp(new Error("ocr-failed: " + String(e).slice(0, 200))),
  });
  try {
    const worker = await Promise.race([making, failed]).catch((e) => {
      ocrDownUntil = Date.now() + 60_000;
      void making.then((late) => late.terminate(), () => {});
      throw e;
    });
    try {
      const { data } = await Promise.race([worker.recognize(buf), failed]);
      return [
        {
          page: 1,
          text: (data.text || "").trim(),
          confidence: Math.max(0, Math.min(1, (data.confidence ?? 0) / 100)),
        },
      ];
    } finally {
      await worker.terminate();
    }
  } finally {
    clearTimeout(timer);
  }
}

export function extractPlain(text: string): EvidencePage[] {
  return [{ page: 1, text: text.trim(), confidence: 1 }];
}

/** Find which page of a set contains a (normalised) quote. */
export function findQuotePage(pages: EvidencePage[], quote: string): number | null {
  const q = normForMatch(quote);
  if (!q) return null;
  for (const p of pages) if (normForMatch(p.text).includes(q)) return p.page;
  return null;
}
