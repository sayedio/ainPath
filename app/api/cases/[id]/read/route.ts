import { fail, formOf, noStore, type Ctx } from "@/lib/api";
import {
  HttpError, buildEvidence, checkFile, invalidateAnalysis, limits, refreshFacts, requireCase, requireConsent, resetEvidenceFacts, toView, updateCase,
} from "@/lib/cases";
import { getFile } from "@/lib/db";
import { sha } from "@/lib/llm";
import { rateLimit } from "@/lib/rate-limit";
import { readImage, VisionBusy, type ImageReading } from "@/lib/vision";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Reads one file while the buyer watches. Streams one JSON object a line: {kind} and {line} as the model
 * writes them, then {done, added, case}. {retry: seconds} means the AI plan is full for a moment and
 * nothing was saved, so the same file should be sent again. With last=1 the file is kept either way.
 */
export async function POST(req: Request, { params }: Ctx) {
  try {
    rateLimit(req, "read", 40);
    const { id } = await params;
    const c = await requireCase(id);
    requireConsent(c);
    const form = await formOf(req);
    const again = String(form.get("evidenceId") ?? "");
    const sent = form.get("file");
    const kept = again ? await getFile(id, again) : undefined;
    if (again ? !kept : !(sent instanceof File)) throw new HttpError(400, "no-file");
    const name = kept?.filename ?? (sent as File).name;
    const buf = kept?.data ?? Buffer.from(await (sent as File).arrayBuffer());
    const mime = checkFile(buf, name, kept?.mime ?? (sent as File).type);
    const last = form.get("last") === "1";
    const hash = sha(buf);
    const same = c.evidence.find((e) => e.sha256 === hash);
    if (!same && c.evidence.length >= limits().maxFiles) throw new HttpError(400, "too-many-files");

    const enc = new TextEncoder();
    const stream = new ReadableStream({
      async start(ctrl) {
        const send = (o: unknown) => {
          try {
            ctrl.enqueue(enc.encode(JSON.stringify(o) + "\n"));
          } catch {
            /* the buyer closed the page: the reading is still saved below */
          }
        };
        try {
          if (same && !again) {
            send({ done: true, added: same.id, duplicate: true, case: toView(c) });
          } else {
            let reading: ImageReading | null = null;
            let busy = 0;
            if (mime.startsWith("image/")) {
              try {
                reading = await readImage(c, buf, mime, { onEvent: send });
              } catch (e) {
                if (!(e instanceof VisionBusy)) throw e;
                busy = e.seconds;
              }
            }
            if (busy && !last) send({ retry: busy });
            else {
              const made = await buildEvidence(c, { filename: name, mime, buf, reading, ...(again ? { id: again } : {}) });
              const saved = await updateCase(id, async (fresh, files) => {
                requireConsent(fresh);
                const at = fresh.evidence.findIndex((e) => e.id === made.ev.id || e.sha256 === hash);
                if (at < 0) {
                  if (fresh.evidence.length >= limits().maxFiles) throw new HttpError(400, "too-many-files");
                  fresh.evidence.push(made.ev);
                  files.push(made.file);
                } else {
                  resetEvidenceFacts(fresh, fresh.evidence[at].id);
                  fresh.evidence[at] = { ...made.ev, id: fresh.evidence[at].id };
                }
                fresh.demoModelEligible = false;
                invalidateAnalysis(fresh);
                await refreshFacts(fresh, { model: false });
              });
              send({ done: true, added: saved.evidence.find((e) => e.sha256 === hash)?.id, case: toView(saved) });
            }
          }
        } catch (e) {
          if (!(e instanceof HttpError)) console.error("[read] failed", e instanceof Error ? e.name : "unknown");
          send({ done: true, error: e instanceof HttpError ? e.message : "server-error" });
        }
        try {
          ctrl.close();
        } catch { /* already closed by the browser */ }
      },
    });
    return new Response(stream, { headers: { ...noStore, "content-type": "application/x-ndjson; charset=utf-8" } });
  } catch (e) {
    return fail(e);
  }
}
