/** The PDF for the end of the case: what the shop answered, the chat, what to do now, and the words to send. */
import PDFDocument from "pdfkit";
import { formatDateDisplay, toBnDigits } from "./bn-format";
import { currentLetter } from "./complaint";
import { letterBlocks, redact } from "./export";
import { FACT_LABEL, factDisplay, KIND_LABEL, MATCH_LABEL, NOTE_TEXT, OFF_TOPIC, pick, STATUS_LABEL } from "./labels";
import { lawText } from "./law-text";
import { AUTHORITIES } from "../corpus/authorities";
import { nextAction } from "./next-action";
import { ACCENT, CLOCK_STATUS, collect, paintFooters, registerFonts, ReportWriter, T } from "./pdf-report";
import { buildRoadmap, todayIso } from "./rules";
import { stageOf } from "./stage";
import type { CaseRecord, ChatMessage, Lang } from "./types";

/** The fonts in the PDF have no emoji. An empty box would look like missing text. */
const printable = (s: string) => s.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\uFE0F]/gu, "");

export async function buildChatPdf(c: CaseRecord, lang: Lang, doRedact: boolean): Promise<Buffer> {
  const r = (s: string) => printable(doRedact ? redact(s) : s);
  const L = (en: string, bn: string) => T(lang, en, bn);
  const day = (iso: string) => formatDateDisplay(iso, lang);
  const n = (i: number) => (lang === "bn" ? toBnDigits(i) : String(i));
  const code = c.caseCode ?? c.id.slice(0, 8);
  const roadmap = buildRoadmap(c);
  const now = nextAction(c, roadmap);
  const stage = stageOf(c);
  const chat = c.chat ?? [];
  const get = (k: string) => c.facts.find((f) => f.key === k)?.value ?? "";
  const file = (id: string) => c.evidence.find((e) => e.id === id);

  const doc = new PDFDocument({
    size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 }, bufferPages: true,
    info: { Title: `AinPath — ${code}`, Author: "AinPath", Subject: L("The case and the next steps", "কেস ও পরের ধাপ"), Creator: "AinPath" },
  });
  registerFonts(doc);
  const w = new ReportWriter(doc);
  let section = 0;
  const title = (en: string, bn: string) => {
    if (section++) { w.ensure(150); w.y += 14; }
    w.h1(`${n(section)}. ${L(en, bn)}`);
  };

  w.text(L("AinPath", "আইনপথ"), { size: 24, role: "displayBold", color: ACCENT, gap: 2 });
  if (c.fixture) w.text(L("Fictional sample. Not a real case.", "কাল্পনিক নমুনা। বাস্তব কেস নয়।"), { size: 9.5, role: "bodyBold", color: "#b3261e" });
  w.metaRow(L("Case", "কেস"), code);
  w.metaRow(L("Made on", "তৈরির তারিখ"), day(todayIso()));
  w.p(L(
    "For you to keep or attach. Not legal advice. AinPath has not sent this to anyone. The chat answers were written by AI and can be wrong, so check them first.",
    "নিজের কাছে রাখার বা সঙ্গে দেওয়ার জন্য। এটি আইনি পরামর্শ নয়। আইনপথ এটি কাউকে পাঠায়নি। চ্যাটের উত্তর এআইয়ের লেখা, ভুল হতে পারে, তাই আগে মিলিয়ে নিন।"), { muted: true, size: 9 });
  w.y += 4;

  title("The case in short", "সংক্ষেপে কেস");
  if (get("item_ordered") || get("item_received"))
    w.p(r(L(`Ordered: ${get("item_ordered") || "—"}. Received: ${get("item_received") || "—"}.`, `অর্ডার করা হয়েছিল: ${get("item_ordered") || "—"}। এসেছে: ${get("item_received") || "—"}।`)));
  if (c.story.trim()) w.quote(r(c.story.trim()));
  const facts = c.facts.filter((f) => f.value);
  if (facts.length)
    w.table([L("Fact", "তথ্য"), L("Value", "কী আছে"), L("Status", "অবস্থা")],
      facts.map((f) => [pick(FACT_LABEL[f.key], lang), r(factDisplay(f.key, f.value, lang)), pick(STATUS_LABEL[f.status], lang)]));

  title("What they answered", "ওরা কী উত্তর দিয়েছে");
  const replies = chat.filter((m) => m.storeText);
  for (const m of replies) {
    w.text(day(m.at.slice(0, 10)), { size: 9, role: "bodyBold", gap: 2 });
    w.quote(r(m.storeText!));
  }
  if (!replies.length)
    w.p(get("store_reply") === "no_reply" ? L("The buyer says they did not answer.", "ক্রেতা জানিয়েছেন, ওরা উত্তর দেয়নি।") : L("No reply was added.", "কোনো উত্তর যোগ করা হয়নি।"));

  title(stage === "closed" ? "How it ended" : "What to do now", stage === "closed" ? "শেষে কী হলো" : "এখন কী করবেন");
  w.text(pick(now.title, lang), { size: 12, role: "bodyBold", gap: 3 });
  w.p(pick(now.detail, lang));
  w.h2(L("The whole path", "পুরো পথ"));
  roadmap.steps.forEach((s, i) => w.step(n(i + 1), r(pick(s.title, lang)) + (s.id === now.stepId ? L("  (you are here)", "  (এখন এখানে)") : ""), r(pick(s.detail, lang)), s.where?.url, s.caveat && pick(s.caveat, lang)));
  const clocks = roadmap.clocks.filter((x) => x.status !== "NOT_APPLICABLE");
  if (clocks.length) {
    w.h2(L("Deadlines", "শেষ তারিখ"));
    w.table([L("For", "কীসের জন্য"), L("Last day", "শেষ দিন"), L("Status", "অবস্থা")],
      clocks.map((x) => [pick(x.name, lang), x.dueDate ? day(x.dueDate) : L("Not counted", "গোনা হয়নি"), pick(CLOCK_STATUS[x.status], lang)]));
  }

  const draft = chat.findLast((m) => m.draft)?.draft;
  if (stage !== "closed" && stage !== "government" && draft) {
    title("Message you can send", "যে বার্তা পাঠাতে পারেন");
    w.p(L("A draft. Read it and change it before you send it.", "এটি খসড়া। পাঠানোর আগে পড়ে দরকারমতো বদলান।"), { muted: true, size: 9 });
    w.quote(r(draft));
  }
  if (stage === "government") {
    title("Complaint to the consumer directorate", "ভোক্তা অধিদপ্তরে অভিযোগ");
    w.p(L("A draft. You submit it yourself on their website.", "এটি খসড়া। ওদের ওয়েবসাইটে জমা দেবেন আপনি নিজে।"), { muted: true, size: 9 });
    for (const b of letterBlocks(r(currentLetter(c, lang, "dncrp")))) {
      if (b.t === "h2") w.h2(b.s);
      else if (b.t === "ul") w.bullets(b.items);
      else if (b.t === "quote") w.quote(b.s);
      else if (b.t === "p") w.p(b.s);
    }
  }

  if (chat.length) {
    title("What happened, step by step", "ধাপে ধাপে কী হয়েছে");
    for (const m of chat) writeMessage(m);
  }

  title("List of proof", "প্রমাণের তালিকা");
  if (c.evidence.length) {
    w.table([L("Type", "ধরন"), L("File", "ফাইল"), L("Fingerprint", "ফিঙ্গারপ্রিন্ট")],
      c.evidence.map((e) => [pick(KIND_LABEL[e.kind], lang), printable(e.filename), e.sha256.slice(0, 16)]));
    w.p(L("The fingerprint (SHA-256) shows whether a file was changed later.", "ফাইল পরে বদলানো হয়েছে কি না, ফিঙ্গারপ্রিন্ট (SHA-256) দিয়ে বোঝা যায়।"), { muted: true, size: 8.5 });
  } else w.p(L("No files were added to this case.", "এই কেসে কোনো ফাইল দেওয়া হয়নি।"));
  if (replies.length) w.p(L("Also attach a screenshot of each answer from the shop. The chat keeps only the words.", "দোকানের প্রতিটি উত্তরের স্ক্রিনশটও সঙ্গে দিন। চ্যাটে শুধু লেখাটা রাখা আছে।"));

  function writeMessage(m: ChatMessage) {
    const who = m.role === "user" ? L("You", "আপনি") : m.role === "bot" ? L("AinPath (AI)", "আইনপথ (এআই)") : L("Note", "নোট");
    w.ensure(44);
    w.text(`${who} · ${day(m.at.slice(0, 10))}`, { size: 9, role: "bodyBold", color: m.role === "bot" ? ACCENT : undefined, gap: 2 });
    if (m.role === "note") return w.p(pick(NOTE_TEXT[m.text] ?? NOTE_TEXT.solved, lang) + (m.changeStatus === "undone" ? L(" You took this back later.", " পরে এটি ফিরিয়ে নিয়েছেন।") : ""));
    if (m.offTopic) return w.p(pick(OFF_TOPIC, lang));
    const part = (label: string, s?: string) => { if (s) w.p(`${label}: ${r(s)}`); };
    if (m.text) w.p(r(m.text));
    part(L("What it means", "মানে কী"), m.meaning);
    if (m.match) part(pick(MATCH_LABEL[m.match], lang), m.matchWhy || "—");
    part(L("Next step", "পরের ধাপ"), m.nextStep);
    const attach = [...(m.attachIds ?? []).map(file).filter((e) => !!e).map((e) => `${pick(KIND_LABEL[e.kind], lang)} (${e.filename})`), ...(m.missing ?? []).map((x) => `${x} ${L("(still missing)", "(এখনো নেই)")}`)];
    if (attach.length) { w.ensure(60); w.p(L("Attach:", "সঙ্গে দিন:")); w.bullets(attach.map(r)); }
    if (m.draft) { w.ensure(70); w.p(L("Draft:", "খসড়া:")); w.quote(r(m.draft)); }
    for (const id of m.authorityIds ?? []) {
      const a = AUTHORITIES.find((x) => x.id === id);
      if (!a) continue;
      const law = lawText(a, lang);
      w.p(`${law.title}: ${law.meaning ?? ""} ${a.textKind === "paraphrase" || law.needsCheck ? L("(In our own words. Check the original.)", "(আমাদের ভাষায় লেখা। মূলটা মিলিয়ে নিন।)") : ""} ${a.url}`, { muted: true, size: 8.5 });
    }
    if (m.changes && m.changeStatus === "confirmed")
      w.p(`${L("You confirmed", "আপনি নিশ্চিত করেছেন")}: ${m.changes.map((x) => `${pick(FACT_LABEL[x.key], lang)}: ${r(factDisplay(x.key, x.value, lang))}`).join("; ")}`, { size: 9 });
  }

  paintFooters(doc, lang, code);
  return collect(doc);
}
