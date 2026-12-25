// Compares the AI with the simpler method on fictional, hand-labelled cases:
//   screenshots: vision model vs Tesseract OCR     text: language model + rules vs rules alone
// Needs a running app with GROQ_API_KEY and local storage:
//   AINPATH_SAVED_AI=0 AINPATH_SQLITE_PATH=/tmp/eval.sqlite npx next dev -p 3458
//   node scripts/eval.mjs http://localhost:3458 screens      (or "screens 1", "screens 2": one half at a time)
//   node scripts/eval.mjs http://localhost:3458 vision 1  (only the AI side, after its instructions changed)
//   node scripts/eval.mjs http://localhost:3458 texts
// Writes eval/results.json. Small and synthetic: a sanity check, not proof of real-world accuracy.
import fs from "node:fs";

const base = process.argv[2];
if (!base) {
  console.error("This test spends real AI quota and creates cases. Give it the address of its own server, for example:\n  node scripts/eval.mjs http://localhost:3458 texts");
  process.exit(1);
}
const part = process.argv[3];
const half = Number(process.argv[4]) || 0;
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const norm = (s) => s.normalize("NFC").replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[\s.,?!।:"']+/g, "").toLowerCase();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(path, init = {}) {
  const res = await fetch(base + path, init.body && !(init.body instanceof FormData)
    ? { ...init, headers: { "content-type": "application/json" }, body: JSON.stringify(init.body) } : init);
  if (res.status === 429) {
    await pause(15_000);
    return api(path, init);
  }
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res.json();
}

async function withCase(cloud, story, files) {
  const { id } = await api("/api/cases", { method: "POST", body: { channel: "facebook", story } });
  await api(`/api/cases/${id}/consent`, { method: "POST", body: { processingMode: cloud ? "CLOUD_REGIONAL" : "LOCAL_OFFLINE", retentionDays: 1, sensitiveDataAck: true } });
  let view;
  for (const f of files) {
    const form = new FormData();
    form.append("file", f.file);
    form.append("kind", f.kind);
    view = (await api(`/api/cases/${id}/documents`, { method: "POST", body: form })).case;
  }
  if (!files.length) view = await api(`/api/cases/${id}/intake`, { method: "POST" });
  await fetch(`${base}/api/cases/${id}`, { method: "DELETE" });
  return view;
}

async function screens(cloud) {
  const rows = [];
  const all = read("eval/screens.json");
  for (const c of half ? all.slice((half - 1) * 6, half * 6) : all) {
    const started = Date.now();
    const file = new File([fs.readFileSync(`eval/screens/${c.id}.png`)], `${c.id}.png`, { type: "image/png" });
    const view = await withCase(cloud, "", [{ kind: "chat", file }]);
    const ev = view.evidence[0];
    const lines = ev.pages.flatMap((p) => p.text.split("\n"));
    const whole = norm(lines.join(""));
    rows.push({
      id: c.id,
      reader: ev.extraction,
      messages: c.messages.length,
      textFound: c.messages.filter(([, t]) => whole.includes(norm(t))).length,
      sideRight: c.messages.filter(([s, t]) => lines.some((l) => norm(l) === norm((s === "R" ? "Buyer:" : "Seller:") + t))).length,
      contextRight: (view.facts.find((f) => f.key === "chat_context")?.value || "none") === c.context,
    });
    if (cloud) await pause(Math.max(0, started + 17_000 - Date.now())); // free tier: 8,000 tokens a minute
  }
  return rows;
}

async function texts(cloud) {
  const rows = [];
  for (const c of read("eval/texts.json")) {
    const started = Date.now();
    const files = c.files.map(([kind, text]) => ({ kind, file: new File([text], `${kind}.txt`, { type: "text/plain" }) }));
    const view = await withCase(cloud, c.story, files);
    const row = { id: c.id, model: view.llm.model, right: 0, wrong: [], empty: [] };
    for (const [key, want] of Object.entries(c.want)) {
      const got = view.facts.find((f) => f.key === key)?.value ?? "";
      const a = norm(got), b = norm(want);
      if (a === b || (a.length > 3 && b.length > 3 && !/_date$/.test(key) && (a.includes(b) || b.includes(a)))) row.right++;
      else if (!got) row.empty.push(key);
      else row.wrong.push(`${key}=${got}`);
    }
    rows.push(row);
    if (cloud) await pause(Math.max(0, started + 6_500 - Date.now()));
  }
  return rows;
}

const old = fs.existsSync("eval/results.json") ? read("eval/results.json") : {};
const get = async (name, wanted, work) => {
  if (part && part !== wanted && part !== name) return old[name] ?? [];
  const rows = await work();
  return half === 2 ? [...(old[name] ?? []), ...rows] : rows;
};
const [vision, ocr, ai, rules] = await Promise.all([
  get("vision", "screens", () => screens(true)), get("ocr", "screens", () => screens(false)),
  get("ai", "texts", () => texts(true)), get("rules", "texts", () => texts(false)),
]);
const sum = (rows, f) => rows.reduce((n, r) => n + f(r), 0);
const total = read("eval/texts.json").reduce((n, c) => n + Object.keys(c.want).length, 0);
const screenScore = (rows) => ({
  textFound: sum(rows, (r) => r.textFound), textAndSide: sum(rows, (r) => r.sideRight),
  messages: sum(rows, (r) => r.messages), replyContext: rows.filter((r) => r.contextRight).length, screenshots: rows.length,
  readByModel: rows.filter((r) => r.reader === "vision").length,
});
const textScore = (rows) => ({ right: sum(rows, (r) => r.right), wrong: sum(rows, (r) => r.wrong.length), empty: sum(rows, (r) => r.empty.length), facts: total });
const summary = { date: new Date().toISOString().slice(0, 10), vision: screenScore(vision), ocr: screenScore(ocr), ai: textScore(ai), rules: textScore(rules) };
fs.writeFileSync("eval/results.json", JSON.stringify({ summary, vision, ocr, ai, rules }, null, 1) + "\n");
console.log(JSON.stringify(summary, null, 1));
for (const [name, rows] of [["ai", ai], ["rules", rules]]) for (const r of rows) if (r.wrong.length || r.empty.length) console.log(name, r.id, "wrong:", r.wrong.join("; ") || "-", "empty:", r.empty.join(",") || "-");
for (const [name, rows] of [["vision", vision], ["ocr", ocr]]) for (const r of rows) if (!r.contextRight) console.log(name, r.id, r.reader, `${r.sideRight}/${r.messages}`, "context wrong");
