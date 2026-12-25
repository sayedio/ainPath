import { z } from "zod";
import { ok, fail, formOf, type Ctx } from "@/lib/api";
import { HttpError, addEvidence, invalidateAnalysis, limits, refreshFacts, removeEvidence, requireCase, requireConsent, resetEvidenceFacts, toView, updateCase } from "@/lib/cases";
import { saveCase, type PendingFile } from "@/lib/db";
import { looksLikeInjection } from "@/lib/extract";
import { linesToText } from "@/lib/reading";
import { rateLimit } from "@/lib/rate-limit";
import type { EvidenceKind } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const KINDS = ["terms", "order", "chat", "receipt", "rejection", "delivery", "other"] as const;

export async function POST(req: Request, { params }: Ctx) {
  try {
    rateLimit(req, "upload", 20);
    const c = await requireCase((await params).id);
    requireConsent(c);
    const form = await formOf(req);
    const files = form.getAll("file").filter((f): f is File => f instanceof File);
    if (!files.length) throw new HttpError(400, "no-file");
    const kindRaw = String(form.get("kind") ?? "");
    const kind = (KINDS as readonly string[]).includes(kindRaw) ? (kindRaw as EvidenceKind) : undefined;
    if (c.evidence.length + files.length > limits().maxFiles) throw new HttpError(400, "too-many-files");
    const pending: PendingFile[] = [];
    const added = [];
    for (const f of files) {
      const buf = Buffer.from(await f.arrayBuffer());
      added.push(await addEvidence(c, { filename: f.name, mime: f.type, buf, kind }, pending));
    }
    c.demoModelEligible = false;
    invalidateAnalysis(c);
    await refreshFacts(c);
    await saveCase(c, pending);
    return ok({ added: added.map((a) => a.id), case: toView(c) }, 201);
  } catch (e) {
    return fail(e);
  }
}

const Body = z.union([
  z.object({ evidenceId: z.string(), kind: z.enum(KINDS) }),
  z.object({ evidenceId: z.string(), page: z.number().int(), text: z.string().max(50000) }),
  /** one line of a picture that was read wrong */
  z.object({ evidenceId: z.string(), line: z.number().int().min(0), text: z.string().trim().min(1).max(2000) }),
  /** the buyer and the seller were taken for each other */
  z.object({ evidenceId: z.string(), swapSides: z.literal(true) }),
]);

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const k = Body.parse(await req.json());
    const saved = await updateCase((await params).id, async (c) => {
      requireConsent(c);
      const ev = c.evidence.find((e) => e.id === k.evidenceId);
      if (!ev) throw new HttpError(404, "evidence-not-found");
      if ("kind" in k) {
        if (ev.kind === k.kind) return;
        ev.kind = k.kind;
      } else if ("line" in k || "swapSides" in k) {
        if (!ev.lines?.length || ("line" in k && !ev.lines[k.line])) throw new HttpError(404, "evidence-not-found");
        if ("line" in k) ev.lines[k.line].text = k.text;
        else for (const l of ev.lines) if (l.side !== "T") l.side = l.side === "L" ? "R" : "L";
        ev.corrected = true;
      } else {
        const page = ev.pages.find((p) => p.page === k.page);
        if (!page) throw new HttpError(404, "evidence-not-found");
        if (page.text === k.text) return;
        page.text = k.text;
        page.confidence = 1;
        ev.lines = undefined; // the places on the picture belong to the old text
        ev.corrected = true;
      }
      if (ev.lines?.length) ev.pages = [{ page: 1, text: linesToText(ev.kind, ev.lines), confidence: 1 }];
      ev.injectionFlag = ev.pages.some((p) => looksLikeInjection(p.text));
      resetEvidenceFacts(c, ev.id);
      c.demoModelEligible = false;
      invalidateAnalysis(c);
      await refreshFacts(c, { model: false });
    });
    return ok(toView(saved));
  } catch (e) {
    if (e instanceof z.ZodError) return Response.json({ error: "bad-request" }, { status: 400 });
    return fail(e);
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  try {
    const evId = new URL(req.url).searchParams.get("evidenceId") ?? "";
    const saved = await updateCase((await params).id, async (c) => {
      removeEvidence(c, evId);
      c.demoModelEligible = false;
      invalidateAnalysis(c);
      await refreshFacts(c, { model: false });
    });
    return ok(toView(saved));
  } catch (e) {
    return fail(e);
  }
}
