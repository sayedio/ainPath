import { HttpError } from "./http-error";

export const noStore = { "cache-control": "private, no-store", "referrer-policy": "no-referrer" };
export const ok = (data: unknown, init = 200) => Response.json(data, { status: init, headers: noStore });

export function fail(e: unknown) {
  if (e instanceof HttpError) return ok({ error: e.message }, e.status);
  if (e instanceof SyntaxError) return ok({ error: "bad-request" }, 400); // the body was not JSON
  console.error("[api] request failed", e instanceof Error ? e.name : "unknown");
  return ok({ error: "server-error" }, 500);
}

/** The form a page sent, or a clear refusal when it was something else. */
export const formOf = (req: Request) => req.formData().catch(() => { throw new HttpError(400, "bad-request"); });

/** Makes a file name safe for a header. Bangla letters need the second, encoded form. */
export const fileHeader = (how: "inline" | "attachment", name: string) =>
  `${how}; filename="${name.replace(/[^\x20-\x7e]|["\\]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`;

export type Ctx = { params: Promise<{ id: string }> };
