import crypto from "node:crypto";
import type {
  CaseRecord,
  CaseView,
  Channel,
  Evidence,
  EvidenceKind,
  Lang,
  PaymentChannel,
  ProcessingMode,
} from "./types";
import {
  allAuthorities,
  getCase,
  purgeExpiredCases,
  type PendingFile,
  saveCase,
  storageMode,
} from "./db";
import { extractImage, extractPdf, extractPlain, looksLikeInjection } from "./extract";
import { inferCase, kindOfText } from "./infer";
import { readImage, type ImageReading } from "./vision";
import { cloudAllowed, isSample, sha, llmInfo } from "./llm";
import { chatAllowed, geminiReady } from "./gemini";
import { currentLetter, letterTargets } from "./complaint";
import { buildRoadmap } from "./rules";
import { caseNow, todayIso } from "./engines/deadline";
import { buildFixture, fixtureStory, readFixtureFile, type ChatVariant } from "./fixtures";
import { runIntake } from "./pipeline/intake";
import { HttpError } from "./http-error";

export { HttpError } from "./http-error";

export function limits() {
  return {
    maxMb: Number(process.env.MAX_UPLOAD_MB || 8),
    maxPages: Number(process.env.MAX_PDF_PAGES || 12),
    maxFiles: Number(process.env.MAX_FILES || 10),
  };
}

const sampleId = (name: string) => "E" + sha("sample:" + name).slice(0, 12);
export const newId = () => crypto.randomBytes(16).toString("hex");

export function toView(c: CaseRecord): CaseView {
  const { pipelineCache, demoModelEligible, ...view } = c;
  void pipelineCache;
  void demoModelEligible;
  return { ...view, roadmap: buildRoadmap(c), today: todayIso(caseNow(c)), authorities: allAuthorities(), limits: limits(), llm: llmInfo(c), storage: storageMode(),
    ai: { available: !!process.env.GROQ_API_KEY?.trim(), allowed: !!process.env.GROQ_API_KEY?.trim() && cloudAllowed(c) },
    chatAi: { available: geminiReady(), allowed: geminiReady() && chatAllowed(c) },
    drafts: Object.fromEntries(letterTargets(c).flatMap((target) =>
      (["bn", "en"] as const).map((l) => [`${target}_${l}`, currentLetter(c, l, target)]))),
  };
}

export async function requireCase(id: string): Promise<CaseRecord> {
  const c = await getCase(id);
  if (!c) throw new HttpError(404, "case-not-found");
  return c;
}

/**
 * Applies a change to the newest saved copy, and again if another request saved in between. Reading a
 * picture takes a second or two, and the buyer may answer a question in that time.
 */
export async function updateCase(
  id: string,
  change: (c: CaseRecord, files: PendingFile[]) => Promise<void> | void,
): Promise<CaseRecord> {
  for (let attempt = 1; ; attempt++) {
    const c = await requireCase(id);
    const files: PendingFile[] = [];
    await change(c, files);
    try {
      await saveCase(c, files);
      return c;
    } catch (e) {
      if (!(e instanceof HttpError && e.status === 409) || attempt === 5) throw e;
    }
  }
}

/** Works the facts out again. Without the model it is instant, and keeps what the model found before. */
export async function refreshFacts(c: CaseRecord, opts?: { model?: boolean }) {
  inferCase(c);
  c.facts = (await runIntake(c, opts)).facts;
}

export function requireConsent(c: CaseRecord) {
  if (!c.consent?.sensitiveDataAck || c.consent.withdrawnAt) {
    throw new HttpError(403, "consent-required");
  }
}

export function invalidateAnalysis(c: CaseRecord, clearHistory = false) {
  c.analysis = undefined;
  c.approvedAt = undefined;
  if (clearHistory) {
    c.runs = [];
    c.activeRunId = undefined;
    c.pipelineCache = undefined;
  }
}

export function resetEvidenceFacts(c: CaseRecord, evidenceId: string) {
  // What the model found in the old text must not come back on the next quick refresh.
  const cache = c.pipelineCache?.intake;
  if (cache) {
    cache.hash = "";
    cache.candidates = Object.fromEntries(Object.entries(cache.candidates).filter(([, v]) => !v.evidenceIds.includes(evidenceId)));
  }
  for (const fact of c.facts) {
    if (!fact.evidenceIds.includes(evidenceId)) continue;
    fact.evidenceIds = fact.evidenceIds.filter((id) => id !== evidenceId);
    if (fact.source !== "user") {
      fact.value = "";
      fact.status = "candidate";
    }
  }
}

export function guessKind(filename: string): EvidenceKind {
  const n = filename.toLowerCase();
  if (/term|condition|policy/.test(n)) return "terms";
  if (/reject|return/.test(n)) return "rejection";
  if (/chat|messenger|whatsapp|conversation/.test(n)) return "chat";
  if (/receipt|bkash|nagad|payment/.test(n)) return "receipt";
  if (/deliver|courier/.test(n)) return "delivery";
  if (/order|invoice/.test(n)) return "order";
  return "other";
}

export function sniffMime(buf: Buffer, name: string, declared?: string): string {
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  if (buf.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "image/png";
  if (buf.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (/\.bmp$/i.test(name) && buf.subarray(0, 2).toString("ascii") === "BM") return "image/bmp";
  if (/\.(txt|md|csv)$/i.test(name) || ["text/plain", "text/markdown", "text/csv"].includes(declared ?? "")) {
    if (!buf.includes(0)) {
      try {
        new TextDecoder("utf-8", { fatal: true }).decode(buf);
        return "text/plain";
      } catch { /* Reject binary data presented as text. */ }
    }
  }
  throw new HttpError(400, "unsupported-type");
}

const safeName = (name: string) => name.replace(/[^\p{L}\p{M}\p{N}_.\- ]+/gu, "_").slice(0, 80) || "file";

/** Returns the real type of the file, or refuses it. */
export function checkFile(buf: Buffer, filename: string, declared?: string): string {
  if (buf.length > limits().maxMb * 1024 * 1024) throw new HttpError(400, "file-too-large");
  if (!buf.length) throw new HttpError(400, "empty-file");
  return sniffMime(buf, safeName(filename), declared);
}

type EvidenceInput = {
  filename: string;
  mime?: string;
  buf: Buffer;
  kind?: EvidenceKind;
  id?: string;
  /** what the model already read, or null when it could not. Left out, the picture is read here. */
  reading?: ImageReading | null;
};

/** The slow part: reads the file without touching the case. */
export async function buildEvidence(c: CaseRecord, input: EvidenceInput): Promise<{ ev: Evidence; file: PendingFile }> {
  const lim = limits();
  const name = safeName(input.filename);
  const mime = checkFile(input.buf, input.filename, input.mime);

  let pages;
  let extraction: Evidence["extraction"] = "text";
  let reading: ImageReading | null = null;
  let kind = input.kind ?? guessKind(name);
  try {
    if (mime === "application/pdf") {
      const r = await extractPdf(input.buf, lim.maxPages);
      pages = r.pages;
      if (pages.every((page) => !page.confidence)) extraction = "failed";
    } else if (mime.startsWith("image/")) {
      reading = input.reading !== undefined ? input.reading
        : await readImage(c, input.buf, mime, { waitSeconds: isSample(c) ? 75 : 15 });
      if (reading) {
        // The model gives no score, so 1 here means "not measured". The UI never shows it as one.
        pages = [{ page: 1, text: reading.text, confidence: 1 }];
        extraction = "vision";
        if (!input.kind && reading.kind !== "other") kind = reading.kind;
      } else {
        pages = await extractImage(input.buf);
        extraction = "ocr";
      }
    } else {
      pages = extractPlain(input.buf.toString("utf8"));
    }
  } catch {
    pages = [{ page: 1, text: "", confidence: 0 }];
    extraction = "failed";
  }
  if (kind === "other" && !input.kind) kind = kindOfText(pages.map((p) => p.text).join("\n"));

  // Sample files keep the same id in every case, so recorded AI answers still match.
  const id = input.id ?? "E" + newId().slice(0, 12);

  const ev: Evidence = {
    id,
    kind,
    filename: name,
    mime,
    sha256: sha(input.buf),
    bytes: input.buf.length,
    pages,
    extraction,
    ...(reading ? {
      readBy: { model: reading.model, ...(reading.savedAt ? { savedAt: reading.savedAt } : {}) },
      lines: reading.lines,
      ...(reading.size ? { size: reading.size } : {}),
      ...(reading.app ? { app: reading.app } : {}),
    } : {}),
    injectionFlag: pages.some((p) => looksLikeInjection(p.text)),
    createdAt: new Date().toISOString(),
  };
  return { ev, file: { evidenceId: id, filename: name, mime, data: input.buf } };
}

export async function addEvidence(c: CaseRecord, input: EvidenceInput, files: PendingFile[]): Promise<Evidence> {
  if (c.evidence.length >= limits().maxFiles) throw new HttpError(400, "too-many-files");
  const { ev, file } = await buildEvidence(c, input);
  files.push(file);
  c.evidence.push(ev);
  return ev;
}

export function removeEvidence(c: CaseRecord, evId: string) {
  if (!c.evidence.some((e) => e.id === evId)) throw new HttpError(404, "evidence-not-found");
  c.evidence = c.evidence.filter((e) => e.id !== evId);
  resetEvidenceFacts(c, evId);
}

interface NewCase {
  lang: Lang;
  channel: Channel;
  paymentChannel?: PaymentChannel;
  processingMode?: ProcessingMode;
  retentionDays?: number;
  story?: string;
  fixture?: "daraz" | "facebook";
  variant?: ChatVariant;
}

/** A new case that is not saved yet. */
export async function draftCase(opts: NewCase): Promise<{ c: CaseRecord; files: PendingFile[] }> {
  const now = new Date().toISOString();
  const retentionDays = opts.retentionDays ?? 7;
  const expires = new Date(Date.now() + retentionDays * 86400000).toISOString();
  const id = newId();
  const c: CaseRecord = {
    id,
    caseCode: `AP-2026-${id.slice(0, 4).toUpperCase()}`,
    lang: opts.lang,
    channel: opts.fixture ? (opts.fixture as Channel) : opts.channel,
    paymentChannel: opts.paymentChannel ?? (opts.fixture === "facebook" ? "MFS_BKASH" : opts.fixture === "daraz" ? "CASH_ON_DELIVERY" : "UNKNOWN"),
    processingMode: opts.processingMode ?? "LOCAL_OFFLINE",
    retentionExpiresAt: expires,
    story: opts.story ?? "",
    facts: [],
    evidence: [],
    runs: [],
    fixture: opts.fixture,
    answered: [
      ...(opts.channel !== "other" ? ["channel"] : []),
      ...(opts.paymentChannel && opts.paymentChannel !== "UNKNOWN" ? ["payment"] : []),
    ],
    createdAt: now,
    updatedAt: now,
  };
  const files: PendingFile[] = [];

  if (opts.fixture) {
    c.demoModelEligible = !opts.story;
    c.consent = {
      version: "demo-synthetic-v1",
      processingMode: "LOCAL_OFFLINE",
      cloudRegion: null,
      purposes: ["ocr_extraction", "legal_triage", "draft_generation"],
      sensitiveDataAck: true,
      retentionDays,
      grantedAt: now,
    };
    c.story = opts.story || fixtureStory(opts.fixture, opts.lang);
    const fx = buildFixture(opts.fixture, opts.variant ?? "address", opts.lang);
    for (const d of fx.docs)
      await addEvidence(c, { filename: d.name, mime: d.mime, buf: readFixtureFile(d), kind: d.kind, id: sampleId(d.name) }, files);
  }
  await refreshFacts(c);
  return { c, files };
}

export async function createCase(opts: NewCase): Promise<CaseRecord> {
  const { c, files } = await draftCase(opts);
  await purgeExpiredCases();
  await saveCase(c, files);
  return c;
}

/** Replace the chat evidence with the other fixture variant (demo of evidence sensitivity). */
export async function swapChat(c: CaseRecord, variant: ChatVariant) {
  if (!c.fixture) throw new HttpError(403, "sample-only");
  for (const e of c.evidence.filter((x) => x.kind === "chat")) removeEvidence(c, e.id);
  const ch = c.channel === "facebook" ? "facebook" : "daraz";
  const fx = buildFixture(ch, variant, c.lang);
  const d = fx.docs.find((x) => x.kind === "chat")!;
  const files: PendingFile[] = [];
  await addEvidence(c, { filename: d.name, mime: d.mime, buf: readFixtureFile(d), kind: "chat", id: sampleId(d.name) }, files);
  invalidateAnalysis(c);
  const f = c.facts.find((x) => x.key === "chat_context");
  if (f) {
    f.value = "";
    f.status = "candidate";
    f.source = "model";
  }
  return files;
}
