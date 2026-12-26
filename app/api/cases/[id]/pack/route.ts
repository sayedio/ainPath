import { fail, fileHeader, noStore, type Ctx } from "@/lib/api";
import { requireCase, requireConsent } from "@/lib/cases";
import { buildChatPdf } from "@/lib/chat-pdf";
import { currentLetter } from "@/lib/complaint";
import { getFile } from "@/lib/db";
import { plainLetter } from "@/lib/letter-text";
import { zip } from "@/lib/zip";
import type { Lang } from "@/lib/types";

export const runtime = "nodejs";

/** Everything for the complaint in one download: the words, the case as a PDF, and the buyer's own files. */
export async function GET(req: Request, { params }: Ctx) {
  try {
    const c = await requireCase((await params).id);
    requireConsent(c);
    const asked = new URL(req.url).searchParams.get("lang");
    const lang: Lang = asked === "en" || asked === "bn" ? asked : c.lang;
    const files = [
      // The mark at the start lets Notepad on Windows show Bangla.
      { name: "1-complaint.txt", data: Buffer.from("\ufeff" + plainLetter(currentLetter(c, lang, "dncrp")).replace(/\r?\n/g, "\r\n"), "utf8") as Uint8Array },
      { name: "2-case.pdf", data: await buildChatPdf(c, lang, false) as Uint8Array },
    ];
    for (const [i, e] of c.evidence.entries()) {
      const file = await getFile(c.id, e.id);
      if (file) files.push({ name: `proof/${i + 1}-${e.filename.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").replace(/^\.+/, "")}`, data: new Uint8Array(file.data) });
    }
    return new Response(new Uint8Array(zip(files)), {
      headers: { "content-type": "application/zip", "content-disposition": fileHeader("attachment", `ainpath-${c.caseCode ?? c.id}.zip`), "x-content-type-options": "nosniff", ...noStore },
    });
  } catch (e) {
    return fail(e);
  }
}
