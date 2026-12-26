import { z } from "zod";
import { fail, ok, type Ctx } from "@/lib/api";
import { addMessages, answerChange, askCaseChat, MAX_MESSAGE, MAX_MESSAGES, report } from "@/lib/case-chat";
import { HttpError, requireCase, requireConsent, toView, updateCase } from "@/lib/cases";
import { chatAllowed, GeminiError, geminiReady } from "@/lib/gemini";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const Ask = z.object({
  text: z.string().trim().min(1).max(MAX_MESSAGE),
  /** the whole text was written by the shop, seller or platform */
  fromStore: z.boolean().default(false),
  lang: z.enum(["bn", "en"]),
});

const Act = z.union([
  z.object({ allow: z.literal(true) }),
  z.object({ happened: z.enum(["no_reply", "refuse", "solved"]) }),
  z.object({ messageId: z.string().max(64), action: z.enum(["confirm", "reject", "undo"]) }),
]);

const badRequest = (e: unknown) => (e instanceof z.ZodError ? fail(new HttpError(400, "bad-request")) : fail(e));

/** One question and its answer. Both are saved together, or nothing is. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    rateLimit(req, "chat", 60);
    const { id } = await params;
    const input = Ask.parse(await req.json());
    const c = await requireCase(id);
    requireConsent(c);
    if (!geminiReady()) throw new HttpError(503, "chat-not-configured");
    if (!chatAllowed(c)) throw new HttpError(403, "chat-consent-required");
    if ((c.chat?.length ?? 0) + 2 > MAX_MESSAGES) throw new HttpError(409, "chat-full");
    const messages = await askCaseChat(c, input).catch((e) => {
      if (!(e instanceof GeminiError)) throw e;
      console.error("[chat] no usable answer:", e.message);
      throw new HttpError(e.message === "http-429" ? 429 : 502, e.message === "http-429" ? "chat-busy" : "chat-failed");
    });
    return ok(toView(await updateCase(id, (latest) => {
      if (!chatAllowed(latest)) throw new HttpError(403, "chat-consent-required");
      addMessages(latest, messages);
    })));
  } catch (e) {
    return badRequest(e);
  }
}

/** What the buyer taps in the chat: allow Gemini, answer a suggested change, or close the case. */
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const act = Act.parse(await req.json());
    return ok(toView(await updateCase((await params).id, async (c) => {
      requireConsent(c);
      if ("allow" in act) c.consent = { ...c.consent!, chatGrantedAt: new Date().toISOString() };
      else if ("happened" in act) await report(c, act.happened);
      else await answerChange(c, act.messageId, act.action);
    })));
  } catch (e) {
    return badRequest(e);
  }
}
