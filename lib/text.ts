/** Pure text and date helpers. Safe to import from client components. */

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export function normalizeDigits(s: string): string {
  return s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Whitespace/digit-insensitive form used for quote matching. */
export function normForMatch(s: string): string {
  return normalizeDigits(s)
    .normalize("NFC")
    .replace(/[\u200b\u200c\u200d]/g, "")
    .replace(/[“”"']/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const INJECTION = [
  /ignore (all |any )?(the )?(previous|prior|above) (instructions|rules)/i,
  /disregard (the )?(previous|above|system)/i,
  /you are now/i,
  /system prompt/i,
  /submit (the )?(complaint|form) (automatically|now)/i,
  /(open|navigate to|go to) https?:\/\//i,
  /reveal (your )?(prompt|key|instructions)/i,
  /পূর্ববর্তী নির্দেশ(না)? (উপেক্ষা|অগ্রাহ্য)/,
];

export function looksLikeInjection(text: string): boolean {
  return INJECTION.some((r) => r.test(text));
}

export function usableEvidenceText(text: string): string {
  return text.split(/\r?\n/).filter((line) => !looksLikeInjection(line)).join("\n");
}

const MONTHS = [
  ["jan", "january", "জানুয়ারি", "জানুয়ারী"],
  ["feb", "february", "ফেব্রুয়ারি", "ফেব্রুয়ারী"],
  ["mar", "march", "মার্চ"],
  ["apr", "april", "এপ্রিল"],
  ["may", "মে"],
  ["jun", "june", "জুন"],
  ["jul", "july", "জুলাই"],
  ["aug", "august", "আগস্ট"],
  ["sep", "sept", "september", "সেপ্টেম্বর"],
  ["oct", "october", "অক্টোবর"],
  ["nov", "november", "নভেম্বর"],
  ["dec", "december", "ডিসেম্বর"],
].map((names) => names.map((name) => name.normalize("NFC")));

const monthNumber = (word: string) =>
  MONTHS.findIndex((names) => names.includes(word.toLowerCase().normalize("NFC"))) + 1;
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Dates written the way receipts write them, as ISO. Numeric dates are read day-first, the usual
 * order in Bangladesh. A date without a year is skipped: guessing a year would move a deadline.
 */
export function findDates(text: string): string[] {
  const t = normalizeDigits(text);
  const found: { at: number; iso: string }[] = [];
  const add = (at: number, y: string, m: number, d: string) => {
    const iso = `${y}-${pad(m)}-${pad(Number(d))}`;
    if (isCalendarDate(iso)) found.push({ at, iso });
  };
  for (const m of t.matchAll(/(?<!\d)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/g)) add(m.index, m[1], Number(m[2]), m[3]);
  for (const m of t.matchAll(/(?<!\d)(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?!\d)/g)) add(m.index, m[3], Number(m[2]), m[1]);
  for (const m of t.matchAll(/(?<!\d)(\d{1,2})(?:st|nd|rd|th|ই|শে|রা|ঠা|লা)?\s+([\p{L}\p{M}]+)\.?,?\s+(\d{4})(?!\d)/gu))
    add(m.index, m[3], monthNumber(m[2]), m[1]);
  for (const m of t.matchAll(/([\p{L}\p{M}]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})(?!\d)/gu))
    add(m.index, m[3], monthNumber(m[1]), m[2]);
  return [...new Set(found.sort((a, b) => a.at - b.at).map((f) => f.iso))];
}

/** Stands in for a line that could not be read from a file. */
export const UNREADABLE_LINE = "[unreadable line — please correct]";
