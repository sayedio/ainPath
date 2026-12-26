/**
 * A stand-in for the AI service, for the browser tests only. For our own sample pictures it repeats the
 * answers the real model gave when they were recorded, so the tests never use up the real quota.
 * Test pictures say by their width what should go wrong: 301 busy once, 302 limit used up, 303 broken.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";

const saved = JSON.parse(fs.readFileSync(new URL("../fixtures/saved-ai.json", import.meta.url), "utf8"));
const seen = new Set();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

http.createServer(async (req, res) => {
  const parts = [];
  for await (const part of req) parts.push(part);
  const json = (status, data, headers = {}) => {
    res.writeHead(status, { "content-type": "application/json", ...headers });
    res.end(JSON.stringify(data));
  };
  if (req.url?.endsWith("/audio/transcriptions")) return json(200, { text: "I ordered a black headphone. A blue one came." });
  if (req.url?.endsWith(":generateContent")) {
    // The case chat. It hears a refusal or a silence by fixed words, and fails when the message says so.
    const { untrusted_shop_text: shop, untrusted_message: own } = JSON.parse(JSON.parse(Buffer.concat(parts).toString("utf8")).contents[0].parts[0].text);
    const said = shop ?? own;
    if (/break down/.test(said)) return json(503, { error: { message: "high demand" } });
    await wait(300);
    const answer = {
      on_topic: !/cricket/i.test(said), store_words: shop ?? "",
      shop_answer: /no refund/i.test(said) ? "refuse" : "none", payment_answer: "none", really_solved: false,
      news_quote: /no refund/i.test(said) ? "no refund" : "",
      answer: "This is about your case.", reply_meaning: shop ? "They will not return the money." : "",
      matches_evidence: shop ? "no" : "not_asked", match_reason: shop ? "Your chat only confirmed an address." : "",
      next_step: "Complain to the consumer directorate.", attach_ids: [], missing_proof: [], clock: "CRPA_S60_30D", draft: "", source_ids: ["DCOG-3.4.2"], changes: [],
    };
    return json(200, { candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] });
  }
  if (!req.url?.endsWith("/chat/completions")) return json(200, { ready: true });

  const ask = JSON.parse(Buffer.concat(parts).toString("utf8"));
  const picture = Array.isArray(ask.messages[0].content) && ask.messages[0].content[1]?.image_url?.url;
  if (!picture) {
    // The reply reader gets an answer. Everything else fails, so the fixed rules have to manage alone.
    if (!/Sort the seller's message/.test(ask.messages[0].content)) return json(503, { error: { message: "no answer" } });
    const { message } = JSON.parse(ask.messages[1].content);
    return json(200, { choices: [{ message: { content: JSON.stringify({ kind: "exchange", quote: message.split(/\s+/).slice(0, 3).join(" ") }) } }] });
  }

  const file = Buffer.from(picture.slice(picture.indexOf(",") + 1), "base64");
  const id = crypto.createHash("sha256").update(file).digest("hex");
  const width = file.readUInt32BE(16);
  if (width === 302) return json(429, { error: { message: "daily limit" } }, { "retry-after": "900" });
  if (width === 303) return json(500, { error: { message: "broken" } });
  if (width === 301 && !seen.has(id)) {
    seen.add(id);
    return json(429, { error: { message: "minute limit" } }, { "retry-after": "2" });
  }
  const text = saved["image:" + id]?.content ??
    "chat\nNAME [100,40,400,80] Test Shop\nL [40,200,600,260] Please confirm your address: House 1, Road 2.\nR [500,300,950,360] Yes, that is fine\n";
  res.writeHead(200, { "content-type": "text/event-stream" });
  for (const piece of text.match(/[\s\S]{1,24}/g)) {
    res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: piece } }] })}\n\n`);
    await wait(4);
  }
  res.end("data: [DONE]\n\n");
}).listen(Number(process.argv[2]), () => console.log("AI stand-in ready"));
