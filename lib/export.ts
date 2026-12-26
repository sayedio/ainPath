import { bnPages } from "./bn-format";
import { lawName } from "./law-text";
import type { CaseRecord, CaseView, Lang, LetterTarget } from "./types";
import { currentLetter, letterTargets } from "./complaint";
import { FACT_LABEL, factDisplay, pick, STATUS_LABEL } from "./labels";
import { toView } from "./cases";
import { redactPii } from "./pii";

export type Block =
  | { t: "h1" | "h2" | "p" | "quote"; s: string }
  | { t: "ul"; items: string[] }
  | { t: "table"; head: string[]; rows: string[][] };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function redact(s: string): string {
  return redactPii(s).replace(/\b(DZ|RR)-[A-Z]+-\d+\b/g, "[id removed]");
}

function toMd(b: Block[]): string {
  return (
    b
      .map((x) => {
        switch (x.t) {
          case "h1": return `# ${x.s}`;
          case "h2": return `## ${x.s}`;
          case "p": return x.s;
          case "quote": return x.s.split("\n").map((l) => `> ${l}`).join("\n");
          case "ul": return x.items.map((i) => `- ${i}`).join("\n");
          case "table":
            return [`| ${x.head.join(" | ")} |`, `| ${x.head.map(() => "---").join(" | ")} |`, ...x.rows.map((r) => `| ${r.map((c) => c.replace(/\|/g, "/").replace(/\n/g, " ")).join(" | ")} |`)].join("\n");
        }
      })
      .join("\n\n") + "\n"
  );
}

function toHtml(b: Block[], lang: Lang, title: string): string {
  const body = b
    .map((x) => {
      switch (x.t) {
        case "h1": return `<h1>${esc(x.s)}</h1>`;
        case "h2": return `<h2>${esc(x.s)}</h2>`;
        case "p": return `<p>${esc(x.s)}</p>`;
        case "quote": return `<blockquote>${esc(x.s).replace(/\n/g, "<br>")}</blockquote>`;
        case "ul": return `<ul>${x.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
        case "table": return `<table><thead><tr>${x.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${x.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c).replace(/\n/g, "<br>")}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      }
    })
    .join("\n");
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
body{font:15px/1.7 "Noto Sans Bengali","Nirmala UI",system-ui,sans-serif;max-width:780px;margin:40px auto;padding:0 20px;color:#1b1f2a}
h1{font-family:Georgia,"Noto Serif Bengali",serif;font-size:26px;margin:0 0 8px}h2{font-family:Georgia,"Noto Serif Bengali",serif;font-size:18px;margin:28px 0 6px;border-bottom:1px solid #ddd;padding-bottom:4px}
blockquote{margin:8px 0;padding:8px 14px;border-left:3px solid #2b6b57;background:#f4f1ea;white-space:normal}
table{border-collapse:collapse;width:100%;font-size:13.5px}th,td{border:1px solid #ddd;padding:6px 8px;vertical-align:top;text-align:left}th{background:#f4f1ea}
@media print{body{margin:0}}
</style></head><body>${body}</body></html>`;
}

const T = (l: Lang, en: string, bn: string) => (l === "bn" ? bn : en);

function factsTable(v: CaseView, l: Lang, r: (s: string) => string): Block {
  return {
    t: "table",
    head: [T(l, "Fact", "তথ্য"), T(l, "Value", "মান"), T(l, "Status", "অবস্থা"), T(l, "Evidence", "প্রমাণ")],
    rows: v.facts
      .filter((f) => f.value)
      .map((f) => [pick(FACT_LABEL[f.key], l), r(factDisplay(f.key, f.value, l)), pick(STATUS_LABEL[f.status], l), f.evidenceIds.join(", ") || "—"]),
  };
}

/** Turns the plain-text letter into printable blocks. */
export function letterBlocks(text: string): Block[] {
  return text.split(/\n{2,}/).filter((p) => p.trim()).map((p): Block => {
    const lines = p.split("\n");
    if (p.startsWith("## ")) return { t: "h2", s: p.slice(3) };
    if (lines.every((x) => x.startsWith("- "))) return { t: "ul", items: lines.map((x) => x.slice(2)) };
    if (lines.every((x) => x.startsWith("> "))) return { t: "quote", s: lines.map((x) => x.slice(2)).join("\n") };
    return { t: "p", s: p };
  });
}

export function buyerDraft(c: CaseRecord, l: Lang, doRedact: boolean, target: LetterTarget = letterTargets(c)[0]): Block[] {
  const text = currentLetter(c, l, target);
  return letterBlocks(doRedact ? redact(text) : text);
}

export function evidenceIndex(c: CaseRecord, l: Lang, selected: string[] | null): Block[] {
  const ev = c.evidence.filter((e) => !selected || selected.includes(e.id));
  return [
    { t: "h1", s: T(l, "Evidence index", "প্রমাণের সূচি") },
    { t: "p", s: T(l, `Case ${c.id}. SHA-256 lets anyone check that a file has not changed since upload.`, `কেস ${c.id}। SHA-256 দিয়ে যে কেউ যাচাই করতে পারেন আপলোডের পর ফাইল বদলায়নি।`) },
    {
      t: "table",
      head: [T(l, "ID", "আইডি"), T(l, "File", "ফাইল"), T(l, "Type", "ধরন"), T(l, "Pages", "পৃষ্ঠা"), T(l, "Extraction", "এক্সট্র্যাকশন"), "SHA-256"],
      rows: ev.map((e) => [e.id, e.filename, e.kind, String(e.pages.length), `${e.extraction}${e.corrected ? " + corrected" : ""}${e.extraction === "ocr" ? ` (${Math.round(Math.min(...e.pages.map((p) => p.confidence)) * 100)}%)` : ""}${e.injectionFlag ? " ⚠ instructions in text ignored" : ""}`, e.sha256.slice(0, 16) + "…"]),
    },
  ];
}

export function memo(c: CaseRecord, l: Lang, doRedact: boolean): Block[] {
  const v = toView(c);
  const r = doRedact ? redact : (s: string) => s;
  const a = c.analysis;
  const labels = {
    verified: T(l, "Matches the original", "মূলের সঙ্গে মিলেছে"),
    unresolved: T(l, "Not confirmed", "নিশ্চিত নয়"),
    review: T(l, "Check the original law", "মূল আইন মিলিয়ে নিন"),
    disputed_fact_dependent: T(l, "Depends on a disputed fact", "বিতর্কিত তথ্যের ওপর নির্ভরশীল"),
    rejected_ungrounded: T(l, "Source check failed", "উৎস যাচাই ব্যর্থ"),
  };
  const blocks: Block[] = [
    { t: "h1", s: T(l, "The full case, with its sources", "পুরো কেস, উৎসসহ") },
    { t: "p", s: T(l, `Case ${c.id} · Channel: ${c.channel} · Generated ${new Date().toISOString().slice(0, 10)}. Drafted by software for a qualified reviewer. It flags risks; it does not find that any breach occurred.`, `কেস ${c.id} · চ্যানেল: ${c.channel} · তৈরি ${new Date().toISOString().slice(0, 10)}। সফটওয়্যার তৈরি, যোগ্য পর্যালোচকের জন্য। এটি ঝুঁকি চিহ্নিত করে; কোনো লঙ্ঘন ঘটেছে বলে সিদ্ধান্ত দেয় না।`) },
    { t: "h2", s: T(l, "Confirmed facts", "নিশ্চিত তথ্য") },
    factsTable(v, l, r),
    { t: "h2", s: T(l, "Findings on the uploaded terms", "আপলোড করা শর্তাবলির ওপর পর্যবেক্ষণ") },
  ];
  if (!a?.findings.length) blocks.push({ t: "p", s: T(l, "No analysis has been run.", "কোনো বিশ্লেষণ চালানো হয়নি।") });
  for (const f of a?.findings ?? []) {
    const auths = f.authorityIds.map((id) => v.authorities.find((x) => x.id === id)).filter(Boolean);
    blocks.push(
      { t: "h2", s: `${r(pick(f.title, l))} — ${labels[f.status]}` },
      { t: "p", s: bnPages(r(pick(f.risk, l))) },
      { t: "quote", s: `${T(l, "Page", "পৃষ্ঠা")} ${f.anchor.page} (${f.anchor.evidenceId}) · “${r(f.anchor.quote)}”${f.secondAnchor ? `\n${T(l, "Page", "পৃষ্ঠা")} ${f.secondAnchor.page} (${f.secondAnchor.evidenceId}) · “${r(f.secondAnchor.quote)}”` : ""}` },
      { t: "p", s: `${T(l, "Authority", "কর্তৃপক্ষ")}: ${auths.map((x) => `${pick(lawName(x!), l)} (${x!.textKind === "verbatim" ? T(l, "official text", "সরকারি পাঠ") : T(l, "paraphrase — verify", "সারসংক্ষেপ — যাচাই করুন")}) ${x!.url}`).join("; ")}` },
      { t: "quote", s: `“${f.authorityQuote}”` },
      { t: "p", s: `${T(l, "Counterpoint", "পাল্টা যুক্তি")}: ${r(pick(f.counterpoint, l))}` },
      { t: "p", s: `${T(l, "Assumptions", "অনুমান")}: ${r(pick(f.assumptions, l))}` },
      { t: "p", s: `${T(l, "Next check", "পরবর্তী যাচাই")}: ${r(pick(f.nextCheck, l))}` },
      { t: "p", s: `${T(l, "Verification", "যাচাই")}: ${r(pick(f.statusReason, l))}` }
    );
  }
  blocks.push({ t: "h2", s: T(l, "Positions on the actual order", "প্রকৃত অর্ডারে দুই পক্ষের অবস্থান") });
  for (const p of a?.positions ?? []) {
    blocks.push(
      { t: "p", s: `${p.side === "buyer" ? T(l, "Buyer", "ক্রেতা") : T(l, "Seller", "বিক্রেতা")}: ${pick(p.claim, l)}` },
      { t: "ul", items: [...p.support.map((s) => `${T(l, "Support", "সমর্থন")}: ${r(pick(s, l))}`), ...p.missing.map((s) => `${T(l, "Missing", "অনুপস্থিত")}: ${pick(s, l)}`)] }
    );
  }
  blocks.push(
    { t: "h2", s: T(l, "Roadmap summary", "রোডম্যাপের সারসংক্ষেপ") },
    { t: "p", s: pick(v.roadmap.headline, l) },
    { t: "ul", items: v.roadmap.steps.map((s) => `${pick(s.title, l)} [${s.label}]${s.caveat ? " — " + pick(s.caveat, l) : ""}`) },
    { t: "p", s: `${T(l, "Statutory period (s.60)", "আইনি সময়সীমা (ধারা ৬০)")}: ${v.roadmap.deadline.date ?? "—"} — ${pick(v.roadmap.deadline.note, l)}` },
    { t: "h2", s: T(l, "Unresolved issues", "অমীমাংসিত বিষয়") },
    {
      t: "ul",
      items: [
        ...(a?.findings.filter((f) => f.status !== "verified").map((f) => `${pick(f.title, l)}: ${pick(f.statusReason, l)}`) ?? []),
        ...c.facts.filter((f) => f.status !== "confirmed" && f.value).map((f) => `${pick(FACT_LABEL[f.key], l)}: ${pick(STATUS_LABEL[f.status], l)}`),
        ...c.evidence.filter((e) => e.injectionFlag).map((e) => T(l, `${e.filename} contains instruction-like text; it was treated as evidence only.`, `${e.filename}-এ নির্দেশ-সদৃশ লেখা আছে; এটি শুধু প্রমাণ হিসেবে গণ্য হয়েছে।`)),
      ].length
        ? [
            ...(a?.findings.filter((f) => f.status !== "verified").map((f) => `${pick(f.title, l)}: ${pick(f.statusReason, l)}`) ?? []),
            ...c.facts.filter((f) => f.status !== "confirmed" && f.value).map((f) => `${pick(FACT_LABEL[f.key], l)}: ${pick(STATUS_LABEL[f.status], l)}`),
            ...c.evidence.filter((e) => e.injectionFlag).map((e) => T(l, `${e.filename} contains instruction-like text; it was treated as evidence only.`, `${e.filename}-এ নির্দেশ-সদৃশ লেখা আছে; এটি শুধু প্রমাণ হিসেবে গণ্য হয়েছে।`)),
          ]
        : [T(l, "None recorded.", "কিছু নেই।")],
    },
    { t: "h2", s: T(l, "Source register", "উৎসের তালিকা") },
    {
      t: "table",
      head: [T(l, "ID", "আইডি"), T(l, "Type", "ধরন"), T(l, "Title", "শিরোনাম"), T(l, "Text", "পাঠ"), T(l, "Checked", "যাচাইয়ের তারিখ"), "URL"],
      rows: v.authorities.map((x) => [x.id, x.type, pick(lawName(x), l), x.textKind, x.dateChecked, x.url]),
    },
    { t: "h2", s: T(l, "Run record", "চালানোর রেকর্ড") },
    {
      t: "table",
      head: ["Agent", "Status", "Model", "Input hash", "ms", "Note"],
      rows: (a?.runs ?? []).map((x) => [x.agent, x.status, x.model, x.inputHash, String(x.ms), x.note ?? ""]),
    }
  );
  return blocks;
}

export function render(blocks: Block[], format: "md" | "html", lang: Lang, title: string) {
  return format === "md" ? toMd(blocks) : toHtml(blocks, lang, title);
}
