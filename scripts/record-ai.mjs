// Records real model answers for the fictional samples into fixtures/saved-ai.json, so they can be
// shown without internet or quota. Answers already recorded are not asked for again.
// 1. AINPATH_RECORD_AI=1 AINPATH_DEMO_CLOUD=1 AINPATH_SQLITE_PATH=/tmp/record.sqlite npx next dev -p 3458
// 2. node scripts/record-ai.mjs http://localhost:3458
import fs from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const send = async (path, body, method = "POST") => {
  const res = await fetch(base + path, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  if (!res.ok) throw new Error(`${path} ${res.status} ${await res.text()}`);
  return res;
};
const pause = (s) => new Promise((r) => setTimeout(r, s * 1000));
let missing = 0;

for (const fixture of ["daraz", "facebook"]) for (const variant of ["address", "substitution"]) for (const lang of ["bn", "en"]) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const c = await (await send("/api/cases", { fixture, variant, lang })).json();
    await send(`/api/cases/${c.id}`, { facts: c.facts.filter((f) => f.value).map((f) => ({ key: f.key, status: "confirmed" })) }, "PATCH");
    const events = (await (await send(`/api/cases/${c.id}/analyze`)).text()).trim().split("\n").map((l) => JSON.parse(l));
    const runs = events.at(-1).case?.analysis?.runs ?? [];
    const failed = runs.filter((r) => ["intake", "research", "review", "verify_p2"].includes(r.agent) && (r.status === "fallback" || ["rules", "skipped"].includes(r.model)));
    console.log(fixture, variant, lang, `try ${attempt}`, runs.map((r) => `${r.agent}:${r.model}${r.savedAt ? "(saved)" : ""}${r.note ? ` ${r.note}` : ""}`).join(" | "));
    await fetch(`${base}/api/cases/${c.id}`, { method: "DELETE" });
    if (!failed.length) break;
    if (attempt === 3) missing++;
    await pause(35);
  }
}

const own = await (await send("/api/cases", { channel: "facebook" })).json();
await send(`/api/cases/${own.id}/consent`, { processingMode: "CLOUD_REGIONAL", retentionDays: 1, sensitiveDataAck: true });
const form = new FormData();
form.append("file", new File([fs.readFileSync("public/samples/chat-messenger.png")], "chat-messenger.png", { type: "image/png" }));
const up = await (await fetch(`${base}/api/cases/${own.id}/documents`, { method: "POST", body: form })).json();
console.log("screenshot", up.case?.evidence?.[0]?.extraction, up.case?.evidence?.[0]?.pages?.[0]?.text);
await fetch(`${base}/api/cases/${own.id}`, { method: "DELETE" });
console.log(missing ? `${missing} sample(s) still use rules for some steps` : "all samples recorded");
