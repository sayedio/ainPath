import { ok, fail, type Ctx } from "@/lib/api";
import { invalidateAnalysis, refreshFacts, requireCase, requireConsent, toView, updateCase } from "@/lib/cases";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 45;

/** The language model reads the story and every file together. The buyer may answer questions meanwhile. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    rateLimit(req, "intake", 30);
    const { id } = await params;
    const c = await requireCase(id);
    if (c.consent?.withdrawnAt) requireConsent(c);
    await refreshFacts(c);
    const read = c.pipelineCache?.intake;
    return ok(toView(await updateCase(id, async (fresh) => {
      const before = JSON.stringify([fresh.facts, fresh.channel, fresh.paymentChannel]);
      if (read) (fresh.pipelineCache ??= {}).intake = read;
      await refreshFacts(fresh, { model: false });
      if (JSON.stringify([fresh.facts, fresh.channel, fresh.paymentChannel]) !== before) invalidateAnalysis(fresh);
    })));
  } catch (e) {
    return fail(e);
  }
}
