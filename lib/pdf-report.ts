import PDFDocument from "pdfkit";
import path from "path";
import { lawName } from "./law-text";
import type { CaseRecord, Lang, ReporterDetails } from "./types";
import { toView } from "./cases";
import { todayIso } from "./rules";
import { currentLetter, letterTargets } from "./complaint";
import { letterBlocks, redact } from "./export";
import { FACT_LABEL, factDisplay, KIND_LABEL, pick, STATUS_LABEL } from "./labels";
import { bnPages, formatDateDisplay, toBnDigits } from "./bn-format";

const FONTS = {
  sans: path.join(process.cwd(), "public/fonts/NotoSans-Regular.ttf"),
  sansBold: path.join(process.cwd(), "public/fonts/NotoSans-SemiBold.ttf"),
  serif: path.join(process.cwd(), "public/fonts/NotoSerif-Regular.ttf"),
  serifBold: path.join(process.cwd(), "public/fonts/NotoSerif-Bold.ttf"),
  bn: path.join(process.cwd(), "public/fonts/NotoSansBengali-Regular.ttf"),
  bnBold: path.join(process.cwd(), "public/fonts/NotoSansBengali-SemiBold.ttf"),
};

const INK = "#14211c";
const MUTED = "#52625a";
const RULE = "#c3cdc7";
export const ACCENT = "#0b5d43";
const MARGIN = 54;
const PAGE_W = 595.28;
const PAGE_H = 841.89;
const FOOTER_Y = PAGE_H - 40;
const CONTENT_BOTTOM = FOOTER_Y - 16;
const CONTENT_W = PAGE_W - MARGIN * 2;

export const T = (l: Lang, en: string, bn: string) => (l === "bn" ? bn : en);

type Role = "body" | "bodyBold" | "display" | "displayBold";

export function registerFonts(doc: PDFKit.PDFDocument) {
  doc.registerFont("body", FONTS.sans);
  doc.registerFont("bodyBold", FONTS.sansBold);
  doc.registerFont("display", FONTS.serif);
  doc.registerFont("displayBold", FONTS.serifBold);
  doc.registerFont("bn", FONTS.bn);
  doc.registerFont("bnBold", FONTS.bnBold);
}

/** Neither font has both scripts, so each run of text is drawn with the font that has its letters. */
const BANGLA = /[\u0980-\u09FF\u0964\u0965\u200C\u200D]/;
const fontFor = (role: Role, bangla: boolean) => (!bangla ? role : role.endsWith("Bold") ? "bnBold" : "bn");
type Run = { text: string; font: string; width: number };
type Line = { runs: Run[]; width: number };

function runsOf(text: string, role: Role): { text: string; font: string }[] {
  const runs: { text: string; font: string }[] = [];
  for (const ch of text) {
    const last = runs.at(-1);
    // Spaces stay with the run before them, so words keep their shaping.
    const font = /\s/.test(ch) && last ? last.font : fontFor(role, BANGLA.test(ch));
    if (last?.font === font) last.text += ch;
    else runs.push({ text: ch, font });
  }
  return runs;
}

function layout(doc: PDFKit.PDFDocument, text: string, role: Role, size: number, width: number): Line[] {
  const measure = (piece: string): Run[] =>
    runsOf(piece, role).map((r) => ({ ...r, width: doc.font(r.font).fontSize(size).widthOfString(r.text) }));
  const lines: Line[] = [];
  for (const paragraph of text.split("\n")) {
    let line: Line = { runs: [], width: 0 };
    const push = (piece: string) => {
      const runs = measure(piece);
      const w = runs.reduce((n, r) => n + r.width, 0);
      if (line.width && line.width + measure(piece.trimEnd()).reduce((n, r) => n + r.width, 0) > width) {
        lines.push(line);
        line = { runs: [], width: 0 };
      }
      line.runs.push(...runs);
      line.width += w;
    };
    for (const word of paragraph.match(/\S+\s*|\s+/g) ?? [""]) {
      if (measure(word.trimEnd()).reduce((n, r) => n + r.width, 0) <= width) push(word);
      else {
        // Long links and file names are cut where they reach the edge.
        let part = "";
        for (const ch of word) {
          if (part && measure(part + ch).reduce((n, r) => n + r.width, 0) > width) {
            push(part);
            part = "";
          }
          part += ch;
        }
        if (part) push(part);
      }
    }
    lines.push(line);
  }
  return lines;
}

const lineHeight = (size: number) => size * 1.55;

function drawText(doc: PDFKit.PDFDocument, text: string, x: number, y: number, o: {
  role?: Role; size: number; color: string; width: number; align?: "right";
}) {
  layout(doc, text, o.role ?? "body", o.size, o.width).forEach((line, i) => {
    let at = o.align === "right" ? x + o.width - line.width : x;
    const base = y + i * lineHeight(o.size) + o.size * 1.1;
    for (const r of line.runs) {
      doc.font(r.font).fontSize(o.size).fillColor(o.color).text(r.text, at, base, { lineBreak: false, baseline: "alphabetic" });
      at += r.width;
    }
  });
}

export async function collect(doc: PDFKit.PDFDocument): Promise<Buffer> {
  const chunks: Buffer[] = [];
  return new Promise((resolve, reject) => {
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.end();
  });
}

export class ReportWriter {
  y = MARGIN;
  constructor(readonly doc: PDFKit.PDFDocument) {}

  sectionPage() {
    this.doc.addPage();
    this.y = MARGIN;
  }

  ensure(needed: number) {
    if (this.y + needed > CONTENT_BOTTOM) this.sectionPage();
  }

  height(text: string, size: number, width = CONTENT_W, role: Role = "body") {
    return layout(this.doc, text, role, size, width).length * lineHeight(size);
  }

  /** Draws text at the cursor and moves below it. Long text continues on the next page. */
  text(text: string, o: { size: number; role?: Role; color?: string; indent?: number; gap?: number }) {
    const width = CONTENT_W - (o.indent ?? 0);
    const h = this.height(text, o.size, width, o.role);
    if (h > CONTENT_BOTTOM - MARGIN) {
      const parts = text.split(/(?<=\n|[.।!?]\s)/);
      const half = Math.ceil(parts.length / 2);
      if (parts.length > 1) {
        this.text(parts.slice(0, half).join("").trimEnd(), { ...o, gap: 0 });
        this.text(parts.slice(half).join(""), o);
        return;
      }
    }
    this.ensure(h);
    drawText(this.doc, text, MARGIN + (o.indent ?? 0), this.y, { size: o.size, role: o.role, color: o.color ?? INK, width });
    this.y += h + (o.gap ?? 6);
  }

  line(color = RULE, weight = 0.7, width = CONTENT_W) {
    this.doc.strokeColor(color).lineWidth(weight).moveTo(MARGIN, this.y).lineTo(MARGIN + width, this.y).stroke();
  }

  rule() {
    this.ensure(16);
    this.line();
    this.y += 14;
  }

  h1(s: string) {
    this.text(s, { size: 18, role: "displayBold", gap: 2 });
    this.line(INK, 2);
    this.y += 12;
  }

  h2(s: string) {
    this.ensure(56);
    this.y += 6;
    this.text(s, { size: 11.5, role: "displayBold", gap: 4 });
  }

  p(s: string, o?: { muted?: boolean; size?: number }) {
    this.text(s, { size: o?.size ?? 10, color: o?.muted ? MUTED : INK, gap: 8 });
  }

  quote(s: string) {
    if (!s.trim()) return;
    const h = this.height(s, 9.5, CONTENT_W - 12);
    this.ensure(h + 6);
    const top = this.y;
    this.text(s, { size: 9.5, indent: 12, gap: 10 });
    this.doc.strokeColor(ACCENT).lineWidth(2).moveTo(MARGIN + 2, top).lineTo(MARGIN + 2, top + h).stroke();
  }

  bullets(items: string[]) {
    for (const item of items) {
      this.ensure(this.height(item, 10, CONTENT_W - 14));
      drawText(this.doc, "•", MARGIN, this.y, { size: 10, color: ACCENT, width: 12 });
      this.text(item, { size: 10, indent: 14, gap: 3 });
    }
    this.y += 5;
  }

  metaRow(label: string, value: string) {
    const h = Math.max(this.height(label, 9, 130, "bodyBold"), this.height(value, 9.5, CONTENT_W - 136));
    this.ensure(h + 6);
    drawText(this.doc, label, MARGIN, this.y, { size: 9, role: "bodyBold", color: MUTED, width: 130 });
    drawText(this.doc, value, MARGIN + 136, this.y, { size: 9.5, color: INK, width: CONTENT_W - 136 });
    this.y += h + 5;
  }

  table(head: string[], rows: string[][]) {
    const rest = CONTENT_W - 140;
    const widths = head.length === 3 ? [140, rest * 0.62, rest * 0.38] : head.map(() => CONTENT_W / head.length);
    const drawRow = (cells: string[], header: boolean) => {
      const role: Role = header ? "bodyBold" : "body";
      const h = Math.max(...cells.map((c, i) => this.height(c || "—", 8.5, widths[i] - 10, role))) + 8;
      this.ensure(h);
      if (header) this.doc.save().rect(MARGIN, this.y, CONTENT_W, h).fill("#e6ece8").restore();
      let x = MARGIN;
      cells.forEach((c, i) => {
        drawText(this.doc, c || "—", x + 5, this.y + 4, { size: 8.5, role, color: header ? MUTED : INK, width: widths[i] - 10 });
        x += widths[i];
      });
      this.y += h;
      this.line(RULE, 0.4);
    };
    drawRow(head, true);
    for (const row of rows) drawRow(row, false);
    this.y += 10;
  }

  step(n: string, title: string, detail?: string, url?: string, caveat?: string) {
    const w = CONTENT_W - 22;
    this.ensure(this.height(title, 10, w, "bodyBold") + (detail ? this.height(detail, 9, w) : 0) + 4);
    drawText(this.doc, n, MARGIN, this.y, { size: 10, role: "bodyBold", color: ACCENT, width: 18 });
    this.text(title, { size: 10, role: "bodyBold", indent: 22, gap: 1 });
    if (detail) this.text(detail, { size: 9, color: MUTED, indent: 22, gap: 1 });
    if (url) this.text(url, { size: 8.5, color: ACCENT, indent: 22, gap: 1 });
    if (caveat) this.text(caveat, { size: 8.5, color: MUTED, indent: 22, gap: 1 });
    this.y += 9;
  }
}

export function paintFooters(doc: PDFKit.PDFDocument, lang: Lang, code: string) {
  const range = doc.bufferedPageRange();
  const n = (v: number) => (lang === "bn" ? toBnDigits(v) : String(v));
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);
    doc.strokeColor(RULE).lineWidth(0.6).moveTo(MARGIN, FOOTER_Y - 8).lineTo(PAGE_W - MARGIN, FOOTER_Y - 8).stroke();
    drawText(doc, `${T(lang, "AinPath case report", "আইনপথ কেস রিপোর্ট")} · ${code}`, MARGIN, FOOTER_Y, { size: 8, color: MUTED, width: CONTENT_W * 0.7 });
    drawText(doc, `${n(i + 1)} / ${n(range.count)}`, MARGIN, FOOTER_Y, { size: 8, color: MUTED, width: CONTENT_W, align: "right" });
  }
}

export const CLOCK_STATUS: Record<string, { en: string; bn: string }> = {
  ACTIVE: { en: "Time left", bn: "সময় আছে" },
  EXPIRING_SOON: { en: "Ending soon", bn: "শেষ হয়ে আসছে" },
  EXPIRED: { en: "Over", bn: "শেষ" },
  REFUSED_UNCONFIRMED_TRIGGER: { en: "Date not confirmed", bn: "তারিখ নিশ্চিত নয়" },
};

export async function buildCasePdf(c: CaseRecord, lang: Lang, doRedact: boolean, reporter?: ReporterDetails | null): Promise<Buffer> {
  const v = toView(c);
  const r = doRedact ? redact : (s: string) => s;
  const day = (iso: string) => formatDateDisplay(iso, lang);
  const n = (i: number) => (lang === "bn" ? toBnDigits(i) : String(i));
  const today = todayIso();
  const details = reporter ?? c.reporter;
  const code = c.caseCode ?? c.id.slice(0, 8);

  const doc = new PDFDocument({
    size: "A4",
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
    bufferPages: true,
    autoFirstPage: true,
    info: { Title: `AinPath — ${code}`, Author: "AinPath", Subject: T(lang, "Case report", "কেস রিপোর্ট"), Creator: "AinPath" },
  });
  registerFonts(doc);
  const w = new ReportWriter(doc);
  let section = 0;
  const title = (en: string, bn: string) => {
    if (section++) w.sectionPage();
    w.h1(`${n(section)}. ${T(lang, en, bn)}`);
  };

  w.text(T(lang, "AinPath", "আইনপথ"), { size: 24, role: "displayBold", color: ACCENT, gap: 2 });
  if (c.fixture) w.text(T(lang, "Fictional sample. Not a real case.", "কাল্পনিক নমুনা। বাস্তব কেস নয়।"), { size: 9.5, role: "bodyBold", color: "#b3261e" });
  w.metaRow(T(lang, "Case", "কেস"), code);
  w.metaRow(T(lang, "Made on", "তৈরির তারিখ"), day(today));
  w.p(T(lang,
    "A draft to help you. AinPath is not a lawyer and does not send anything. Check it, change it, and submit it yourself.",
    "আপনাকে সাহায্য করার জন্য একটি খসড়া। আইনপথ আইনজীবী নয় এবং কিছু জমা দেয় না। দেখে, বদলে, নিজে জমা দিন।"), { muted: true, size: 9 });
  w.y += 4;

  for (const target of letterTargets(c)) {
    if (target === "platform") title("Letter to the marketplace", "মার্কেটপ্লেসে পাঠানোর চিঠি");
    else if (target === "seller") title("Message to the seller", "বিক্রেতাকে বার্তা");
    else title("Complaint to the consumer directorate", "ভোক্তা অধিদপ্তরে অভিযোগ");
    const text = details && !c.letters?.[`${target}_${lang}`] ? currentLetter({ ...c, reporter: details }, lang, target) : currentLetter(c, lang, target);
    for (const b of letterBlocks(r(text))) {
      if (b.t === "h2") w.h2(b.s);
      else if (b.t === "ul") w.bullets(b.items);
      else if (b.t === "quote") w.quote(b.s);
      else if (b.t === "p") w.p(b.s);
    }
  }

  title("Next steps", "পরের ধাপ");
  w.p(pick(v.roadmap.headline, lang));
  v.roadmap.steps.forEach((s, i) =>
    w.step(n(i + 1), pick(s.title, lang), pick(s.detail, lang), s.where?.url, s.caveat && pick(s.caveat, lang)));
  const clocks = v.roadmap.clocks.filter((x) => x.status !== "NOT_APPLICABLE");
  if (clocks.length) {
    w.h2(T(lang, "Deadlines", "শেষ তারিখ"));
    w.table(
      [T(lang, "For", "কীসের জন্য"), T(lang, "Last day", "শেষ দিন"), T(lang, "Status", "অবস্থা")],
      clocks.map((x) => [pick(x.name, lang), x.dueDate ? day(x.dueDate) : "—", pick(CLOCK_STATUS[x.status], lang)]));
  }

  title("Facts and evidence", "তথ্য ও প্রমাণ");
  const facts = c.facts.filter((x) => x.value);
  if (facts.length) {
    w.table(
      [T(lang, "Fact", "তথ্য"), T(lang, "Value", "কী আছে"), T(lang, "Status", "অবস্থা")],
      facts.map((x) => [pick(FACT_LABEL[x.key], lang), r(factDisplay(x.key, x.value, lang)), pick(STATUS_LABEL[x.status], lang)]));
  }
  if (c.story.trim()) {
    w.h2(T(lang, "In your words", "আপনার কথায়"));
    w.p(r(c.story.trim()));
  }
  if (c.evidence.length) {
    w.h2(T(lang, "Files", "ফাইল"));
    w.table(
      [T(lang, "Type", "ধরন"), T(lang, "File", "ফাইল"), T(lang, "Fingerprint", "ফিঙ্গারপ্রিন্ট")],
      c.evidence.map((e) => [pick(KIND_LABEL[e.kind], lang), e.filename, e.sha256.slice(0, 16)]));
    w.p(T(lang, "The fingerprint (SHA-256) shows whether a file was changed later.", "ফাইল পরে বদলানো হয়েছে কি না, ফিঙ্গারপ্রিন্ট (SHA-256) দিয়ে বোঝা যায়।"), { muted: true, size: 8.5 });
  }

  const findings = c.analysis?.findings ?? [];
  if (findings.length) {
    title("For a lawyer: points in the seller's terms", "আইনজীবীর জন্য: বিক্রেতার শর্তে যা দেখার আছে");
    for (const f of findings) {
      w.h2(r(pick(f.title, lang)));
      w.p(bnPages(r(pick(f.risk, lang))));
      for (const a of [f.anchor, f.secondAnchor]) {
        if (a?.quote) w.quote(`${T(lang, "Page", "পৃষ্ঠা")} ${n(a.page)}: “${r(a.quote)}”`);
      }
      for (const id of f.authorityIds) {
        const a = v.authorities.find((x) => x.id === id);
        if (a) w.p(`${pick(lawName(a), lang)}: “${f.authorityQuote}” ${a.url}`, { muted: true, size: 9 });
      }
      w.p(`${T(lang, "Check", "যাচাই")}: ${r(pick(f.statusReason, lang))}`, { size: 9, muted: true });
      w.p(`${T(lang, "Other side", "অন্য পক্ষের যুক্তি")}: ${r(pick(f.counterpoint, lang))}`, { size: 9, muted: true });
    }
  }

  paintFooters(doc, lang, code);
  return collect(doc);
}
