import type { ReplyKind } from "./seller-reply";
import type { DiffResult } from "./engines/diff";
import type {
  CaseView,
  Channel,
  EvidenceKind,
  EvidenceLine,
  FactKey,
  FactStatus,
  Lang,
  LetterTarget,
  PaymentChannel,
  ProcessingMode,
} from "./types";

async function parse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((data as { error?: string }).error || `http-${res.status}`);
    (err as Error & { status: number }).status = res.status;
    throw err;
  }
  return data as T;
}

/** The server has too many people at once. That is not the visitor's internet. */
export const isCrowded = (e: unknown) => (e as { status?: number } | null)?.status === 429;

/** Reads one JSON object a line while the answer is still coming in. */
async function eachLine<T>(res: Response, onItem: (item: T) => void) {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  for (;;) {
    const { value, done } = await reader.read();
    const parts = (rest + (done ? decoder.decode() : decoder.decode(value, { stream: true }))).split("\n");
    rest = done ? "" : parts.pop() ?? "";
    for (const part of parts) if (part.trim()) onItem(JSON.parse(part) as T);
    if (done) return;
  }
}

export async function createCase(body: {
  lang?: Lang;
  channel?: Channel;
  paymentChannel?: PaymentChannel;
  processingMode?: ProcessingMode;
  retentionDays?: 1 | 7 | 30;
  story?: string;
  fixture?: "daraz" | "facebook";
  variant?: "address" | "substitution";
}): Promise<CaseView> {
  return parse(
    await fetch("/api/cases", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

export async function getCase(id: string): Promise<CaseView> {
  return parse(await fetch(`/api/cases/${id}`));
}

export async function recordConsent(
  id: string,
  body: {
    processingMode: ProcessingMode;
    retentionDays: 1 | 7 | 30;
    sensitiveDataAck: boolean;
    withdraw?: boolean;
  }
): Promise<CaseView> {
  return parse(
    await fetch(`/api/cases/${id}/consent`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

export async function getCaseDiff(
  id: string,
  baseRunId?: string,
  targetRunId?: string,
  lang?: Lang,
): Promise<DiffResult> {
  const q = new URLSearchParams();
  if (baseRunId) q.set("base_run_id", baseRunId);
  if (targetRunId) q.set("target_run_id", targetRunId);
  if (lang) q.set("lang", lang);
  return parse(await fetch(`/api/cases/${id}/diff?${q}`));
}

export async function patchCase(
  id: string,
  body: {
    story?: string;
    channel?: Channel;
    lang?: Lang;
    facts?: { key: FactKey; value?: string; status?: FactStatus; pick?: boolean }[];
    approved?: boolean;
    paymentChannel?: PaymentChannel;
    answered?: string[];
    letter?: { target: LetterTarget; lang: Lang; text: string | null };
    filing?: { target: LetterTarget; date: string | null; ref?: string };
    reporter?: {
      fullName: string;
      mobile: string;
      email?: string;
      address?: string;
      orderRef?: string;
    };
  }
): Promise<CaseView> {
  return parse(
    await fetch(`/api/cases/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

export async function deleteCase(id: string): Promise<void> {
  await parse(await fetch(`/api/cases/${id}`, { method: "DELETE" }));
}

export async function runIntake(id: string): Promise<CaseView> {
  return parse(await fetch(`/api/cases/${id}/intake`, { method: "POST" }));
}

export async function uploadDocuments(
  id: string,
  files: FileList | File[],
  kind?: EvidenceKind
): Promise<CaseView> {
  const fd = new FormData();
  for (const f of Array.from(files)) fd.append("file", f);
  if (kind) fd.append("kind", kind);
  const data = await parse<{ case: CaseView }>(
    await fetch(`/api/cases/${id}/documents`, { method: "POST", body: fd })
  );
  return data.case;
}

export type PictureEvent =
  | { kind: EvidenceKind }
  | { line: EvidenceLine }
  | { retry: number }
  | { done: true; added: string; duplicate?: boolean; case: CaseView }
  | { done: true; error: string };

/** Sends one file and reports each line as the AI reads it. "retry" means: nothing saved, try again later. */
export async function readPicture(
  id: string,
  input: { file: File } | { evidenceId: string },
  last: boolean,
  onEvent: (e: { kind: EvidenceKind } | { line: EvidenceLine }) => void,
): Promise<{ retry: number } | { added: string; duplicate?: boolean; case: CaseView }> {
  const form = new FormData();
  if ("file" in input) form.append("file", input.file);
  else form.append("evidenceId", input.evidenceId);
  if (last) form.append("last", "1");
  const res = await fetch(`/api/cases/${id}/read`, { method: "POST", body: form });
  if (!res.ok || !res.body) return parse(res);
  let end: { retry: number } | { added: string; duplicate?: boolean; case: CaseView } | undefined;
  await eachLine<PictureEvent>(res, (e) => {
    if ("retry" in e) end = e;
    else if (!("done" in e)) onEvent(e);
    else if ("error" in e) throw new Error(e.error);
    else end = e;
  });
  if (!end) throw new Error("read-incomplete");
  return end;
}

export async function voiceToText(id: string, sound: Blob, lang: Lang): Promise<string> {
  const form = new FormData();
  form.append("file", sound, "story");
  form.append("lang", lang);
  return (await parse<{ text: string }>(await fetch(`/api/cases/${id}/voice`, { method: "POST", body: form }))).text;
}

export type ReplyReading = { text: string; kind: ReplyKind | null; by: "rules" | "ai"; quote?: string };

/** What the seller's new message means, from its words or from a screenshot. */
export async function readReply(id: string, input: { text: string } | { file: File }): Promise<ReplyReading> {
  const form = new FormData();
  if ("file" in input) form.append("file", input.file);
  else form.append("text", input.text);
  return parse(await fetch(`/api/cases/${id}/reply`, { method: "POST", body: form }));
}

export async function patchDocument(
  id: string,
  body:
    | { evidenceId: string; kind: EvidenceKind }
    | { evidenceId: string; page: number; text: string }
    | { evidenceId: string; line: number; text: string }
    | { evidenceId: string; swapSides: true }
): Promise<CaseView> {
  return parse(
    await fetch(`/api/cases/${id}/documents`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

export async function deleteDocument(id: string, evidenceId: string): Promise<CaseView> {
  return parse(
    await fetch(`/api/cases/${id}/documents?evidenceId=${encodeURIComponent(evidenceId)}`, {
      method: "DELETE",
    })
  );
}

export type AnalyzeEvent =
  | { agent: string; status: string; run?: { model?: string; note?: string; ms?: number }; done?: false }
  | { done: true; case: CaseView }
  | { done: true; error: string };

export async function analyzeCase(
  id: string,
  onEvent: (e: AnalyzeEvent) => void
): Promise<CaseView> {
  const res = await fetch(`/api/cases/${id}/analyze`, { method: "POST" });
  if (!res.ok || !res.body) throw new Error("analyze-failed");
  let final: CaseView | null = null;
  await eachLine<AnalyzeEvent>(res, (ev) => {
    onEvent(ev);
    if (!ev.done) return;
    if ("error" in ev) throw new Error(ev.error);
    final = ev.case;
  });
  if (!final) throw new Error("analyze-incomplete");
  return final;
}

export async function swapChat(
  id: string,
  variant: "address" | "substitution"
): Promise<CaseView> {
  return parse(
    await fetch(`/api/cases/${id}/swap-chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ variant }),
    })
  );
}

/** Asks the case chat. Nothing is saved when it fails. */
export async function askChat(id: string, body: { text: string; fromStore: boolean; lang: Lang }): Promise<CaseView> {
  return parse(await fetch(`/api/cases/${id}/chat`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  }));
}

/** Allow the chat, answer what it heard, or close the case. */
export async function actInChat(
  id: string,
  body: { allow: true } | { happened: "no_reply" | "refuse" | "solved" } | { messageId: string; action: "confirm" | "reject" | "undo" },
): Promise<CaseView> {
  return parse(await fetch(`/api/cases/${id}/chat`, {
    method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  }));
}

export function exportUrl(
  id: string,
  type: "memo" | "buyer" | "index" | "report" | "chat",
  format: "html" | "md" | "pdf",
  opts?: { lang?: Lang; redact?: boolean; download?: boolean }
) {
  const q = new URLSearchParams({ type, format });
  if (opts?.lang) q.set("lang", opts.lang);
  if (opts?.redact === false) q.set("redact", "0");
  if (opts?.download === false) q.set("download", "0");
  else if (opts?.download || format === "pdf") q.set("download", "1");
  return `/api/cases/${id}/export?${q}`;
}

/** The complaint, the case PDF and the buyer's own files in one download. */
export const packUrl = (id: string, lang: Lang) => `/api/cases/${id}/pack?lang=${lang}`;

export function fileUrl(id: string, evId: string) {
  return `/api/cases/${id}/files/${evId}`;
}
