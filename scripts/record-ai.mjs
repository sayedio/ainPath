// Records real model answers for the fictional samples into fixtures/saved-ai.json, so they can be
// shown without internet or quota. Answers already recorded are not asked for again.
// Pictures take the longest: the free AI plan reads about three a minute.
// 1. AINPATH_RECORD_AI=1 AINPATH_DEMO_CLOUD=1 AINPATH_SQLITE_PATH=/tmp/record.sqlite npx next dev -p 3458
// 2. node scripts/record-ai.mjs http://localhost:3458
const base = process.argv[2] ?? "http://localhost:3000";
const send = async (path, body, method = "POST") => {
  const res = await fetch(base + path, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  if (!res.ok) throw new Error(`${path} ${res.status} ${await res.text()}`);
  return res;
};
const pause = (s) => new Promise((r) => setTimeout(r, s * 1000));
let missing = 0;
/** What the desk confirms when the buyer says "that's right" (components/desk/desk.tsx). The model is told what is confirmed, so this must match. */
const SEEN = ["item_ordered", "item_received", "seller", "order_date", "delivery_date", "rejection_reason", "prior_action", "chat_context"];

for (const fixture of ["daraz", "facebook"]) for (const variant of ["address", "substitution"]) for (const lang of ["bn", "en"]) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const c = await (await send("/api/cases", { fixture, variant, lang })).json();
    await send(`/api/cases/${c.id}`, { facts: c.facts.filter((f) => f.value && f.status === "candidate" && SEEN.includes(f.key)).map((f) => ({ key: f.key, status: "confirmed" })) }, "PATCH");
    const events = (await (await send(`/api/cases/${c.id}/analyze`)).text()).trim().split("\n").map((l) => JSON.parse(l));
    const runs = events.at(-1).case?.analysis?.runs ?? [];
    const failed = runs.filter((r) => ["intake", "research", "review", "verify_p2"].includes(r.agent) && (r.status === "fallback" || ["rules", "skipped"].includes(r.model)));
    console.log(fixture, variant, lang, `try ${attempt}`, runs.map((r) => `${r.agent}:${r.model}${r.savedAt ? "(saved)" : ""}${r.note ? ` ${r.note}` : ""}`).join(" | "));
    await fetch(`${base}/api/cases/${c.id}`, { method: "DELETE" });
    const unread = c.evidence.filter((e) => e.mime.startsWith("image/") && e.extraction !== "vision");
    if (unread.length) console.log("  not read:", unread.map((e) => e.filename).join(", "));
    if (!failed.length && !unread.length) break;
    if (attempt === 3) missing++;
    await pause(35);
  }
}

console.log(missing ? `${missing} sample(s) still use rules for some steps` : "all samples recorded");
