import { ok, fail, type Ctx } from "@/lib/api";
import { HttpError, requireCase, requireConsent } from "@/lib/cases";
import { cloudAllowed } from "@/lib/llm";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 45;

/** Turns a short spoken story into text. The sound is not stored, and the buyer checks the words. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    rateLimit(req, "voice", 12);
    const c = await requireCase((await params).id);
    requireConsent(c);
    const key = process.env.GROQ_API_KEY?.trim();
    if (!key || !cloudAllowed(c)) throw new HttpError(403, "ai-not-allowed");
    const form = await req.formData();
    const sound = form.get("file");
    if (!(sound instanceof File) || !sound.size) throw new HttpError(400, "no-file");
    if (sound.size > 6 * 1024 * 1024) throw new HttpError(400, "file-too-large");
    const body = new FormData();
    body.append("file", sound, /mp4|aac|m4a/.test(sound.type) ? "story.m4a" : /wav/.test(sound.type) ? "story.wav" : /ogg/.test(sound.type) ? "story.ogg" : "story.webm");
    body.append("model", "whisper-large-v3");
    body.append("language", form.get("lang") === "en" ? "en" : "bn");
    body.append("temperature", "0");
    body.append("response_format", "json");
    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST", headers: { authorization: "Bearer " + key }, body, redirect: "error", signal: AbortSignal.timeout(30_000),
    }).catch(() => undefined);
    if (res?.status === 429) throw new HttpError(429, "ai-busy");
    if (!res?.ok) throw new HttpError(502, "voice-failed");
    const text = String(((await res.json()) as { text?: string }).text ?? "").trim().slice(0, 4000);
    if (!text) throw new HttpError(422, "voice-empty");
    return ok({ text });
  } catch (e) {
    return fail(e);
  }
}
