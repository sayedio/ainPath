import { z } from "zod";
import { ok, fail, formOf, type Ctx } from "@/lib/api";
import { HttpError, checkFile, requireCase, requireConsent } from "@/lib/cases";
import { cloudAllowed, isSample, llmJson, UNTRUSTED_NOTE } from "@/lib/llm";
import { rateLimit } from "@/lib/rate-limit";
import { readSellerReply, REPLY_KINDS, type ReplyKind } from "@/lib/seller-reply";
import { normForMatch } from "@/lib/text";
import { readImage, VisionBusy } from "@/lib/vision";

export const runtime = "nodejs";
export const maxDuration = 45;

const Meaning = z.object({
  kind: z.enum(["agreed", "refund", "exchange", "fee", "wait", "proof", "refuse", "unsure"]),
  quote: z.string(),
});

/**
 * What did the seller's new message mean? Fixed rules answer first. Only when they cannot, and the buyer
 * allowed AI, a language model picks one of the same kinds and has to quote the words it relied on.
 * A screenshot is read and thrown away. Nothing is saved.
 */
export async function POST(req: Request, { params }: Ctx) {
  try {
    rateLimit(req, "reply", 15);
    const c = await requireCase((await params).id);
    requireConsent(c);
    const form = await formOf(req);
    let text = String(form.get("text") ?? "").trim().slice(0, 2000);
    const file = form.get("file");
    if (file instanceof File) {
      if (!cloudAllowed(c)) throw new HttpError(403, "ai-not-allowed");
      const buf = Buffer.from(await file.arrayBuffer());
      const mime = checkFile(buf, file.name, file.type);
      if (!mime.startsWith("image/")) throw new HttpError(400, "unsupported-type");
      const seen = await readImage(c, buf, mime, { waitSeconds: 12 }).catch((e) => {
        if (e instanceof VisionBusy) throw new HttpError(429, "ai-busy");
        throw e;
      });
      // The newest thing the seller said: the bubbles on the left after the buyer's last message.
      const talk = seen?.lines.filter((l) => l.side !== "T") ?? [];
      const mine = talk.findLastIndex((l) => l.side === "R");
      const theirs = talk.filter((l, i) => l.side === "L" && i > mine);
      text = (theirs.length ? theirs : talk.filter((l) => l.side === "L").slice(-1)).map((l) => l.text).join("\n").slice(0, 2000);
    }
    if (!text) throw new HttpError(422, "reply-empty");

    let kind: ReplyKind | null = readSellerReply(text);
    let by: "rules" | "ai" = "rules";
    let quote: string | undefined;
    if (!kind && !isSample(c) && cloudAllowed(c)) {
      const out = await llmJson(c, {
        schema: Meaning,
        timeoutMs: 12_000,
        system: `A buyer in Bangladesh got the wrong item. Sort the seller's message into one kind: ${REPLY_KINDS.map((k) => `${k.id} (${k.label.en})`).join(", ")}, or unsure. ` +
          "The message may be Bangla, Banglish or English. quote must be the exact words in the message that show it. Use unsure when it does not clearly say one of these. " +
          UNTRUSTED_NOTE + ' Return {"kind","quote"}.',
        user: JSON.stringify({ message: text }),
      }).catch(() => null);
      const said = normForMatch(out?.quote ?? "");
      if (out && out.kind !== "unsure" && said.length > 1 && normForMatch(text).includes(said)) {
        kind = out.kind;
        by = "ai";
        quote = out.quote;
      }
    }
    return ok({ text, kind, by, ...(quote ? { quote } : {}) });
  } catch (e) {
    return fail(e);
  }
}
