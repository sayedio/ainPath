// Draws the fictional chat screenshots used by the evaluation and the "try a sample" button.
// Needs installed Chrome. Run: node scripts/make-screens.mjs
import fs from "node:fs";
import { chromium } from "@playwright/test";

const cases = JSON.parse(fs.readFileSync("eval/screens.json", "utf8"));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
fs.mkdirSync("eval/screens", { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 390, height: 640 }, deviceScaleFactor: 1.5 });
for (const c of cases) {
  const wa = c.app === "whatsapp";
  const bubble = ([side, text]) => `<div style="display:flex;justify-content:${side === "R" ? "flex-end" : "flex-start"}">
    <p style="margin:0;max-width:72%;padding:9px 13px;font-size:16px;line-height:1.45;border-radius:${wa ? "8px" : "18px"};
    background:${side === "R" ? (wa ? "#d9fdd3" : "#0a7cff") : wa ? "#fff" : "#e9e9eb"};color:${side === "R" && !wa ? "#fff" : "#111"}">${esc(text)}</p></div>`;
  await page.setContent(`<body style="margin:0;height:100vh;background:${wa ? "#efeae2" : "#fff"};font-family:'Helvetica Neue','Bangla Sangam MN',sans-serif">
    <header style="padding:14px 16px;font-weight:600;font-size:17px;background:${wa ? "#075e54" : "#fff"};color:${wa ? "#fff" : "#111"};border-bottom:1px solid #ddd">${esc(c.shop)}</header>
    <main style="display:grid;gap:10px;padding:16px 12px">${c.messages.map(bubble).join("")}</main></body>`);
  await page.screenshot({ path: `eval/screens/${c.id}.png` });
}
await browser.close();
fs.mkdirSync("public/samples", { recursive: true });
fs.copyFileSync("eval/screens/messenger-refused-bn.png", "public/samples/chat-messenger.png");
console.log(cases.length, "screenshots");
