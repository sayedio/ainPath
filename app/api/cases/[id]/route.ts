import { z } from "zod";
import { ok, fail, type Ctx } from "@/lib/api";
import { HttpError, invalidateAnalysis, requireCase, requireConsent, toView, updateCase } from "@/lib/cases";
import { deleteCase } from "@/lib/db";
import { caseNow, todayIso } from "@/lib/engines/deadline";
import { isValidFactValue } from "@/lib/facts";
import { isCalendarDate } from "@/lib/text";
import type { CaseRecord, Fact } from "@/lib/types";

const FACT_KEYS = [
  "item_ordered", "item_received", "seller", "order_date", "delivery_date", "delivery_date_alt",
  "rejection_reason", "prior_action", "has_receipt", "chat_context", "delivery_estimate_in_order",
] as const;

const PAYMENTS = [
  "MFS_BKASH", "MFS_NAGAD", "MFS_ROCKET", "CARD_DEBIT_CREDIT", "CASH_ON_DELIVERY", "PLATFORM_WALLET", "UNKNOWN",
] as const;

const Patch = z.object({
  story: z.string().max(4000).optional(),
  channel: z.enum(["daraz", "facebook", "other"]).optional(),
  lang: z.enum(["bn", "en"]).optional(),
  paymentChannel: z.enum(PAYMENTS).optional(),
  facts: z
    .array(
      z.object({
        key: z.enum(FACT_KEYS),
        value: z.string().max(300).optional(),
        status: z.enum(["candidate", "confirmed", "disputed", "unreadable"]).optional(),
        pick: z.boolean().optional(),
      })
    )
    .optional(),
  /** questions the buyer skipped with "I don't know", so they are not asked again */
  answered: z.array(z.string().max(40)).max(12).optional(),
  approved: z.boolean().optional(),
  /** null restores the generated letter */
  letter: z.object({
    target: z.enum(["platform", "dncrp", "seller"]),
    lang: z.enum(["bn", "en"]),
    text: z.string().trim().min(1).max(8000).nullable(),
  }).optional(),
  filing: z.object({
    target: z.enum(["platform", "dncrp", "seller"]),
    date: z.string().nullable(),
    ref: z.string().trim().max(80).optional(),
  }).optional(),
  reporter: z
    .object({
      fullName: z.string().trim().min(1).max(120),
      mobile: z.string().trim().min(6).max(20),
      email: z
        .string()
        .trim()
        .max(120)
        .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "bad-email")
        .optional(),
      address: z.string().trim().max(300).optional(),
      orderRef: z.string().trim().max(80).optional(),
    })
    .optional(),
});

export async function GET(_r: Request, { params }: Ctx) {
  try {
    return ok(toView(await requireCase((await params).id)));
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const p = Patch.parse(await req.json());
    return ok(toView(await updateCase((await params).id, (c) => applyPatch(c, p))));
  } catch (e) {
    if (e instanceof z.ZodError) return Response.json({ error: "bad-request" }, { status: 400 });
    return fail(e);
  }
}

function applyPatch(c: CaseRecord, p: z.infer<typeof Patch>) {
  if (c.consent?.withdrawnAt || p.approved || p.reporter) requireConsent(c);
  const analysisInputs = () => JSON.stringify([c.story, c.channel, c.paymentChannel, c.facts]);
  const previous = analysisInputs();
  if ((p.story !== undefined && p.story !== c.story) || p.facts?.some((f) => f.value !== undefined && f.value !== c.facts.find((old) => old.key === f.key)?.value)) {
    c.demoModelEligible = false;
  }
  if (p.story !== undefined) c.story = p.story;
  const answered = [...(p.answered ?? []), ...(p.channel ? ["channel"] : []), ...(p.paymentChannel ? ["payment"] : [])];
  if (answered.length) c.answered = [...new Set([...(c.answered ?? []), ...answered])];
  if (p.channel) c.channel = p.channel;
  if (p.lang) c.lang = p.lang;
  if (p.paymentChannel) c.paymentChannel = p.paymentChannel;
  if (p.facts?.some((u) => u.value !== undefined && !isValidFactValue(u.key, u.value, todayIso(caseNow(c))))) throw new HttpError(400, "invalid-fact-value");
  for (const u of p.facts ?? []) {
    let f = c.facts.find((x) => x.key === u.key);
    if (!f) {
      f = { key: u.key, value: "", status: "candidate", evidenceIds: [], source: "user" } as Fact;
      c.facts.push(f);
    }
    if (u.pick && u.key === "delivery_date_alt") {
      const main = c.facts.find((x) => x.key === "delivery_date");
      if (!main || !isCalendarDate(f.value)) throw new HttpError(400, "invalid-delivery-date");
      const old = { ...main };
      main.value = f.value;
      main.source = "user";
      main.status = "confirmed";
      main.evidenceIds = [...f.evidenceIds];
      f.value = old.value;
      f.evidenceIds = old.evidenceIds;
      f.source = old.source;
      f.status = "candidate";
      continue;
    }
    if (u.value !== undefined && u.value !== f.value) {
      f.value = u.value;
      f.source = "user";
      f.evidenceIds = [];
      if (u.status === undefined) f.status = "candidate";
    }
    if (u.status) f.status = u.status;
    if (!f.value && f.status === "confirmed") f.status = "candidate";
  }
  if (previous !== analysisInputs()) {
    invalidateAnalysis(c);
    // An edited letter would still state the old facts.
    if (p.facts?.some((f) => f.value !== undefined || f.pick)) c.letters = undefined;
  }
  if (p.letter) {
    const key = `${p.letter.target}_${p.letter.lang}` as const;
    const { [key]: _old, ...others } = c.letters ?? {};
    void _old;
    c.letters = p.letter.text === null ? others : { ...others, [key]: p.letter.text };
  }
  if (p.filing) {
    const { target, date, ref } = p.filing;
    if (date !== null && (!isCalendarDate(date) || date > todayIso(caseNow(c)))) throw new HttpError(400, "invalid-filing-date");
    c.filings = [...(c.filings ?? []).filter((f) => f.target !== target), ...(date ? [{ target, date, ...(ref ? { ref } : {}) }] : [])];
  }
  if (p.approved && !c.analysis) throw new HttpError(409, "analysis-required");
  if (p.approved !== undefined) c.approvedAt = p.approved ? new Date().toISOString() : undefined;
  if (p.reporter) {
    c.reporter = {
      fullName: p.reporter.fullName,
      mobile: p.reporter.mobile,
      ...(p.reporter.email ? { email: p.reporter.email } : {}),
      ...(p.reporter.address ? { address: p.reporter.address } : {}),
      ...(p.reporter.orderRef ? { orderRef: p.reporter.orderRef } : {}),
    };
  }
}

export async function DELETE(_r: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    await requireCase(id);
    await deleteCase(id);
    return ok({ deleted: true });
  } catch (e) {
    return fail(e);
  }
}
