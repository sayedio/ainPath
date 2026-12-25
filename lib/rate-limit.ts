import { HttpError } from "./http-error";

/**
 * A limit per internet address against runaway use. A whole hall or office can share one address, so the
 * limits leave room for many people at once. Counts live in memory, each server instance has its own.
 */
const hits = new Map<string, number[]>();

export function rateLimit(req: Request, name: string, max: number, windowMs = 60_000) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (!ip) return; // direct local use
  const key = `${name}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) throw new HttpError(429, "too-many-requests");
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5_000) for (const [k, times] of hits) if (now - times[times.length - 1] > windowMs) hits.delete(k);
}
