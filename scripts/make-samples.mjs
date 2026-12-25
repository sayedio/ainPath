// Draws the fictional phone screenshots and the parcel photo used by the two sample cases.
// Needs installed Chrome. Run: node scripts/make-samples.mjs
// After changing a picture, record the AI's reading again: node scripts/record-ai.mjs
import fs from "node:fs";
import { chromium } from "@playwright/test";

const out = "public/samples";
fs.mkdirSync(out, { recursive: true });
const font = (file, weight, family) =>
  `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/ttf;base64,${fs.readFileSync(`public/fonts/${file}`).toString("base64")})}`;
const css = [
  font("NotoSans-Regular.ttf", 400, "Lat"), font("NotoSans-SemiBold.ttf", 600, "Lat"),
  font("NotoSansBengali-Regular.ttf", 400, "Ben"), font("NotoSansBengali-SemiBold.ttf", 600, "Ben"),
  "*{box-sizing:border-box;margin:0}body{font-family:Lat,Ben,sans-serif;color:#15181d;-webkit-font-smoothing:antialiased}",
  ".tag{font-size:11px;letter-spacing:.06em;color:#8a8f98}",
].join("");

const headphone = (main, edge, pad, size) => `<svg viewBox="0 0 200 180" width="${size}" height="${size * 0.9}" xmlns="http://www.w3.org/2000/svg">
  <path d="M38 112V92a62 62 0 0 1 124 0v20" fill="none" stroke="${main}" stroke-width="15" stroke-linecap="round"/>
  <path d="M47 86a53 53 0 0 1 106 0" fill="none" stroke="${edge}" stroke-width="4" stroke-linecap="round" opacity=".7"/>
  <rect x="50" y="100" width="15" height="56" rx="7.5" fill="${pad}"/><rect x="135" y="100" width="15" height="56" rx="7.5" fill="${pad}"/>
  <rect x="16" y="94" width="42" height="68" rx="19" fill="${main}"/><rect x="142" y="94" width="42" height="68" rx="19" fill="${main}"/>
  <rect x="24" y="106" width="6" height="42" rx="3" fill="${edge}" opacity=".6"/><rect x="170" y="106" width="6" height="42" rx="3" fill="${edge}" opacity=".6"/></svg>`;
const black = (size) => headphone("#24272c", "#6d737d", "#0f1114", size);
const blue = (size) => headphone("#2f74d0", "#a9cdf7", "#1b4a8c", size);

const status = `<div style="display:flex;justify-content:space-between;padding:10px 20px 4px;font-size:13px;font-weight:600"><span>9:41</span><span style="display:flex;gap:5px;align-items:center"><i style="width:16px;height:9px;border:1.5px solid #15181d;border-radius:3px;display:block"></i></span></div>`;

const chat = (bubbles) => `<body style="width:390px;height:640px;background:#fff;display:flex;flex-direction:column">${status}
  <header style="display:flex;align-items:center;gap:11px;padding:8px 16px 12px;border-bottom:1px solid #e7e9ec">
    <span style="width:38px;height:38px;border-radius:50%;background:#2c3e50;color:#fff;display:grid;place-items:center;font-weight:600">T</span>
    <span><b style="font-size:17px;font-weight:600;display:block;line-height:1.2">TechNest BD</b><span class="tag">FICTIONAL SAMPLE</span></span></header>
  <main style="flex:1;display:flex;flex-direction:column;gap:11px;padding:16px 14px">
    <p style="text-align:center;font-size:12px;color:#8a8f98;margin-bottom:2px">5 Dec 2026, 6:02 PM</p>
    ${bubbles.map(([side, text]) => `<div style="display:flex;justify-content:${side === "R" ? "flex-end" : "flex-start"}"><p style="max-width:78%;padding:10px 14px;font-size:17px;line-height:1.45;border-radius:20px;${side === "R" ? "border-bottom-right-radius:6px;background:#0a6cff;color:#fff" : "border-bottom-left-radius:6px;background:#eceef1"}">${text}</p></div>`).join("")}
  </main>
  <footer style="padding:10px 14px 16px;border-top:1px solid #e7e9ec"><div style="height:38px;border-radius:19px;background:#f0f2f5"></div></footer></body>`;

const row = (a, b) => `<div style="display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-top:1px solid #eceef1;font-size:15px"><span style="color:#666c76">${a}</span><span style="font-weight:600;text-align:right">${b}</span></div>`;
const page = (title, body, height = 640) => `<body style="width:390px;height:${height}px;background:#f3f4f6">${status}
  <header style="padding:8px 18px 14px;font-size:19px;font-weight:600">${title}</header>
  <main style="margin:0 12px;background:#fff;border-radius:14px;padding:18px">${body}</main>
  <p class="tag" style="text-align:center;padding:16px">FICTIONAL SAMPLE</p></body>`;
const product = (art, name, colour, price) => `<div style="display:flex;gap:14px;align-items:center;padding-bottom:16px"><span style="width:104px;height:104px;border-radius:12px;background:#f3f4f6;display:grid;place-items:center">${art}</span>
  <span><b style="font-size:17px;font-weight:600;line-height:1.35;display:block">${name}</b><span style="font-size:15px;color:#666c76;display:block;margin-top:4px">${colour}</span><b style="font-size:17px;font-weight:600;display:block;margin-top:8px">${price}</b></span></div>`;

const order = page("Order details", `${product(black(84), "Aster X1 Pro Headphone", "Colour: Black", "BDT 4,500")}
  ${row("Order number", "DZ-TEST-48151")}${row("Order date", "5 Dec 2026")}${row("Sold by", "TechNest BD")}${row("Quantity", "1")}${row("Payment", "Cash on delivery")}${row("Status", "Delivered")}`);

const pageOrder = page("Order from Facebook page", `${product(black(84), "Aster X1 Pro Headphone", "Colour: Black", "BDT 4,500")}
  ${row("Order date", "5 Dec 2026")}${row("Sold by", "TechNest BD")}${row("Quantity", "1")}${row("Payment", "Sent by bKash")}${row("Status", "Order taken")}`);

const rejected = page("Return request", `<p style="font-size:14px;color:#666c76">Request number RR-TEST-2291</p>
  <p style="margin-top:12px;display:inline-block;padding:7px 14px;border-radius:8px;background:#fde8e6;color:#b3261e;font-weight:600;font-size:17px">Rejected</p>
  <p style="margin:16px 0 18px;font-size:18px;line-height:1.5">Reason: Customer approved a substitute item.</p>
  ${row("Item", "Aster X1 Pro Headphone")}${row("Asked on", "15 Dec 2026")}${row("Rejected on", "18 Dec 2026")}
  <p style="padding-top:14px;border-top:1px solid #eceef1;font-size:15px;line-height:1.5;color:#666c76">Please contact the seller for further questions.</p>`, 560);

const bars = Array.from({ length: 34 }, (_, i) => `<rect x="${i * 5.2}" width="${[1.6, 2.8, 1.6, 3.6, 2.2][(i * 7) % 5]}" height="34" fill="#15181d"/>`).join("");
// As tall as a phone screen: the vision model places boxes best on pictures of that shape.
const parcel = `<body style="width:600px;height:1000px;background:radial-gradient(circle at 50% 30%,#d3bfa3,#a98d6b);position:relative;overflow:hidden">
  <svg viewBox="0 -100 600 1000" width="600" height="1000" style="position:absolute;inset:0" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="300" cy="742" rx="262" ry="34" fill="#5c4630" opacity=".35"/>
    <path d="M70 366 6 300l176-50 72 70z" fill="#d6ad78"/><path d="M530 366l64-66-176-50-72 70z" fill="#cda26c"/>
    <path d="M70 366h460v50H70z" fill="#6f5233"/><path d="M96 366h408l-34-46H130z" fill="#8a6a45"/>
    <g transform="translate(140 112)">${blue(320)}</g>
    <path d="M70 388h460v336a10 10 0 0 1-10 10H80a10 10 0 0 1-10-10z" fill="#c69a64"/>
    <path d="M268 388h64v346h-64z" fill="#b98a52" opacity=".55"/><path d="M70 388h460" stroke="#a87c49" stroke-width="3"/>
  </svg>
  <div style="position:absolute;left:104px;top:552px;width:392px;background:#fff;border-radius:6px;padding:20px 22px;box-shadow:0 3px 8px #0003;transform:rotate(-1.2deg)">
    <p style="font-size:15px;color:#555;letter-spacing:.04em">COURIER DELIVERY SLIP</p>
    <p style="font-size:26px;font-weight:600;margin-top:7px;line-height:1.3">Aster X1 Lite Headphone</p>
    <p style="font-size:21px;margin-top:4px">Colour: Blue</p>
    <p style="font-size:21px;margin-top:4px">Delivered: 14 Dec 2026</p>
    <svg width="178" height="34" style="margin-top:12px;display:block">${bars}</svg></div>
  <p class="tag" style="position:absolute;right:14px;bottom:10px;color:#fff">FICTIONAL SAMPLE</p></body>`;

const taken = { bn: "আপনার Aster X1 Pro (কালো) অর্ডারটি পেয়েছি।", en: "We got your order: Aster X1 Pro, black." };
const address = { bn: "ডেলিভারির ঠিকানা কনফার্ম করুন: বাসা ১২, রোড ৫, মিরপুর ১০।", en: "Please confirm your delivery address: House 12, Road 5, Mirpur 10." };
const offer = { bn: "দুঃখিত, কালো X1 Pro স্টকে নেই। বদলে নীল X1 Lite পাঠাই?", en: "Sorry, the black X1 Pro is out of stock. Can we send the blue X1 Lite instead?" };
const yes = { bn: "হ্যাঁ, ঠিক আছে", en: "Yes, that is fine" };
const thanks = { bn: "ধন্যবাদ। দুই দিনের মধ্যে পাঠাব।", en: "Thank you. We will send it within 2 days." };

const pictures = { order, "page-order": pageOrder, rejected, parcel };
for (const l of ["bn", "en"]) {
  pictures[`chat-address-${l}`] = chat([["L", taken[l]], ["L", address[l]], ["R", yes[l]], ["L", thanks[l]]]);
  pictures[`chat-offer-${l}`] = chat([["L", taken[l]], ["L", offer[l]], ["R", yes[l]], ["L", thanks[l]]]);
}

const only = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome" });
for (const [name, body] of Object.entries(pictures)) {
  if (only.length && !only.includes(name)) continue;
  const [, w, h] = body.match(/width:(\d+)px;height:(\d+)px/).map(Number);
  // 1280 pixels tall at most, the size the app sends to the model.
  const tab = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Math.min(2, 1280 / h) });
  await tab.setContent(`<html><head><style>${css}</style></head>${body}</html>`);
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: `${out}/${name}.png` });
  await tab.close();
}
await browser.close();
console.log(fs.readdirSync(out).map((f) => `${f} ${Math.round(fs.statSync(`${out}/${f}`).size / 1024)}KB`).join("\n"));
