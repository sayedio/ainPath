/** Google Gemini, used only by the case chat. The other AI work in the app stays with Groq. */
import { z } from "zod";
import { redactPii } from "./pii";
import type { CaseRecord } from "./types";

/** GEMINI_BASE_URL points the browser tests at a stand-in, so they never use up the real quota. */
const api = () => (process.env.GEMINI_BASE_URL?.trim() || "https://generativelanguage.googleapis.com") + "/v1beta/models/";
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
/** Tried when the first model is busy, too slow or gives an answer that fails our checks. */
const BACKUP_MODEL = "gemini-3.6-flash";

export const geminiReady = () => !!process.env.GEMINI_API_KEY?.trim();

/** The first consent names Groq only, so the chat asks for its own yes before anything goes to Google. */
export const chatAllowed = (c: CaseRecord) =>
  !!c.consent?.sensitiveDataAck && !c.consent.withdrawnAt && !!c.consent.chatGrantedAt;

export class GeminiError extends Error {}

export async function geminiJson<T>(opts: {
  system: string;
  user: string;
  schema: z.ZodType<T>;
  /** returns a reason to refuse an answer that has the right shape but says something it must not */
  check?: (answer: T, sent: string) => string | undefined;
}): Promise<{ answer: T; model: string }> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new GeminiError("not-configured");
  const user = redactPii(opts.user);
  const { $schema: _drop, ...schema } = z.toJSONSchema(opts.schema, { io: "output" });
  void _drop;

  const ask = async (model: string, timeoutMs: number): Promise<T> => {
    let res: Response;
    try {
      res = await fetch(`${api()}${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: opts.system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseJsonSchema: schema,
            maxOutputTokens: 4096,
            thinkingConfig: { thinkingLevel: "low" },
          },
        }),
        redirect: "error",
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw new GeminiError("network");
    }
    if (!res.ok) throw new GeminiError("http-" + res.status);
    const data = (await res.json().catch(() => ({}))) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
    const text = data.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
    if (!text) throw new GeminiError("empty");
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new GeminiError("bad-json");
    }
    const parsed = opts.schema.safeParse(raw);
    if (!parsed.success) throw new GeminiError("invalid-output");
    const refused = opts.check?.(parsed.data, user);
    if (refused) throw new GeminiError(refused);
    return parsed.data;
  };

  const first = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const second = first === BACKUP_MODEL ? DEFAULT_MODEL : BACKUP_MODEL;
  let failure: unknown;
  let failedChecks = false;
  let model = first;
  // The three waits together stay under the 60 seconds the route may run.
  for (const timeoutMs of [15_000, 20_000, 18_000]) {
    try {
      return { answer: await ask(model, timeoutMs), model };
    } catch (error) {
      failure = error;
      // A wrong key or a bad request fails the same way again.
      const reason = (error as Error).message;
      if (/^http-(400|401|403)$/.test(reason)) break;
      // Busy or silent: ask the other model. An answer that failed our checks: the same one, once more, is quicker.
      const down = reason === "network" || reason.startsWith("http-");
      model = down || failedChecks ? (model === first ? second : first) : model;
      failedChecks = !down;
    }
  }
  throw failure;
}
