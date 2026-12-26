# 02. UI/UX audit and redesign

Screens were captured at 375, 768 and 1440 px in English, and at 375 px in Bangla. No UI references were supplied, so both directions come from the subject.

## 1. Overall verdict

The current UI is tidy but generic: near-black background, mint accent, serif headings, and the same rounded card everywhere. The hero is a stock gavel and scales. **Swap the logo and it could be any law firm.** The hero shows no parcel, no chat and no product.

Four structural faults:

1. **Everything has equal weight.** On the roadmap, the first real action starts about 930 px down, below three clocks and a "What if" box.
2. **Pages are very long.** Documents is about 4,900 px on desktop and shows every text file twice. Memo is about 6,000 px on mobile.
3. **System language leaks out.** `address_confirmation`, `DARAZ_RETURN_14D`, evidence IDs and hashes are visible to ordinary buyers.
4. **The best idea is hidden.** The chat comparison is a small outlined button called "Try the other chat".

## 2. Two directions

### A. চালান / Waybill (recommended)

The interface takes its form from the courier label on the parcel: white label stock, thick black rules, ruled fields, large condensed numbers and a tracking line. The case is a parcel with a route. Chat bubbles and highlighted evidence sit on top of it.

- **Why it fits:** every user has held this object. "Tracking" already means "where is it, and what happens next", which is what the roadmap does.
- **Logo test:** a waybill with a disputed chat reply and a legal countdown belongs only to this product.
- **Practical:** a light, high-contrast design reads better on a projector.
- **Risk:** it can look cold. Plain spoken Bangla and the chat bubbles keep it human.

### B. লাল ফিতা / Case file

A government office file: buff folder, red tape, stamps, handwritten margin notes and tabs.

- **For:** strong local character and natural "approved" stamps.
- **Against:** it reminds people of the bureaucracy they fear, paper textures are now a common template look, and it needs more illustration work.

**Recommendation: A.** It explains the product, suits the existing roadmap and needs no artwork.

## 3. Design system (Waybill)

### Colour

Contrast was calculated for each pair.

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `ground` | `#E6ECE8` | Page background | |
| `label` | `#FFFFFF` | Working surface | |
| `ink` | `#14211C` | Text and thick rules | 16.6 on label, 13.9 on ground |
| `muted` | `#52625A` | Secondary text | 6.5 on label, 5.4 on ground |
| `green` | `#0B5D43` | Main action, confirmed | 7.9 on label |
| `red` | `#B3261E` | Conflict, expired, delete | 6.5 on label |
| `amber` | `#8A5200` | Needs checking | 6.4 on label |
| `blue` | `#1757C2` | The buyer's chat bubble only | 6.6 on label |
| `marker` | `#FFD84D` | Highlighted evidence only | Ink on marker 12.0 |

One theme only. Dark mode is removed for the event, which halves the visual checking.

### Type

**Anek Bangla** (Google Fonts) for headings, numbers and labels: one family with Bangla and Latin, and an adjustable width that suits waybill labels. **Hind Siliguri**, already loaded, for body text. Remove Fraunces, Source Sans, Noto Serif Bengali and JetBrains Mono. No new package is needed.

| Role | Desktop / mobile | Weight | Line height |
|---|---|---|---|
| Hero | 64 / 38 px | 700, condensed | 1.15 (Bangla 1.3) |
| Page title | 36 / 28 | 700 | 1.25 |
| Big number (days left) | 72 / 56 | 700, condensed | 1.0 |
| Section | 22 / 20 | 600 | 1.35 |
| Body | 17 / 16 | 400 | 1.6 (Bangla 1.75) |
| Field label | 14 / 14 | 600 | 1.4 |

Nothing under 14 px. Bangla mode uses Bangla digits and dates such as ১৩ ডিসেম্বর ২০২৬.

### Shape, icons and states

- **Spacing:** 4, 8, 12, 16, 24, 32, 48, 72 px.
- **Radius:** 0 on labels, 4 px on controls, 18 px on chat bubbles only.
- **Rules:** 3 px ink around a main label, 1 px between fields. Fields share borders and are not separate cards.
- **Elevation:** none, except one shadow for sheets and dialogs.
- **Icons:** Lucide, already installed, 20 px, always with a text label.
- **Buttons:** 48 px high. Hover darkens, pressed moves 1 px, focus has a 3 px blue outline, busy keeps its width and names the task, disabled says why.
- **Status:** icon and word together, never colour alone. Three words only: নিশ্চিত, যাচাই দরকার, মিলছে না.

## 4. Screen-by-screen plan

| Screen | Wrong now | New layout | Main action | Remove |
|---|---|---|---|---|
| **Landing** | Stock photo, brand name repeated, 5,300 px, seven similar sections | Section 5 below | নমুনা কেস দেখুন | Gavel, six-step grid, trust grid, green banner, About and Docs from the main nav |
| **Sample picker** | Three questions before anything happens. Payment conflicts with the sample | Two parcels to choose: Daraz or Facebook, each showing its evidence | এই কেসটি খুলুন | Chat and payment questions |
| **Story** | "No AI key set" shown to users. Draft facts repeat the Confirm screen | One large text area, channel as two choices, example sentence in Banglish | পড়ে দেখুন | Draft facts list, model message |
| **Documents** | 4,900 px, text shown twice, hashes, false 99% badge | Evidence strip on the left, one open document on the right. Mobile: list, then full-screen document | প্রমাণ যোগ করুন | Hashes, duplicate text, always-open text boxes |
| **Confirm** | Ten identical cards with 30 buttons. Codes typed by hand | One waybill of ruled rows. Only unclear facts are open, with choices or a date picker. Source shown beside each fact | সব ঠিক আছে, পথ দেখান | Free text for fixed choices, "Unreadable" button, evidence IDs |
| **Both sides** | Two cards, with the key message buried in a bullet | **The reply screen**, section 6 below | পরের ধাপ দেখুন | "Three risks" list, which moves to the memo |
| **Next steps** | Action hidden below the clocks. Two identical export buttons | Top label: next action and days left. Then a tracking line, with only the current stop open | আবেদন তৈরি করুন | Not-applicable clock, clock codes, second button, repeated deadline notes |
| **Export** | Raw codes, eight download buttons, browser confirm box | The complaint itself, readable and editable on the page, with a short pre-send checklist | PDF ডাউনলোড | Markdown and HTML cards. Keep one "copy text" action |
| **Memo** | Long, repeated notices, "Open the original" twice per finding | A "For lawyers" link. Clause on the left, law on the right | None, reading page | Source list for unused laws, model timings (behind "How this was checked") |

**Navigation:** four stages instead of seven tabs: ঘটনা, প্রমাণ, আপনার পথ, আবেদন. On mobile: "ধাপ ২/৪" with a back button.

**States for every screen**

- **Loading:** ruled empty rows in the final layout.
- **Empty:** say what to add and offer the sample.
- **Error:** say what failed and that the data is safe, with a retry. Never say "case not found" for a server error.
- **Success:** the changed row is marked. No generic "Saved" message.

## 5. Landing page and hero

**First view:** on the left, the headline **"আপনি 'হ্যাঁ' বলেছিলেন। কিন্তু কীসের উত্তরে?"** with the line "ভুল পণ্য এসেছে, রিটার্ন বাতিল? চ্যাট আর অর্ডার দিন। কোথায়, কবে, কী লিখে অভিযোগ করবেন, দেখিয়ে দেব।" and one button.

On the right, the real product component: a parcel label (ordered Model A, received Model B), the chat, and the resulting next step. The visitor can switch the seller's question and see the route change. It uses the real rules with sample data and carries a "কাল্পনিক নমুনা" label.

**Below it, only three sections:**

1. Before and after: a messy screenshot beside the finished complaint page.
2. Where the answer comes from: one real clause and one real section of law, linked.
3. Limits: not a lawyer, never submits for you, where the data is stored.

Target length is under 2,600 px on desktop.

## 6. The reply screen (signature)

- **Centre:** the chat, drawn as real bubbles, with the original screenshot one tap away.
- **Focus:** the buyer's "হ্যাঁ" is highlighted, with a line to the message it answered.
- **Beside it:** the seller's claim, and "মিলছে" or "মিলছে না".
- **Below:** the switch "যদি প্রশ্নটা অন্য হতো?". The next-step label updates and shows the old line struck through.

## 7. Motion

Uses `motion`, already installed. Only transform, opacity and SVG path length are animated.

| Animation | Trigger | Purpose | Duration | Easing |
|---|---|---|---|---|
| Reply link draws from "হ্যাঁ" to its question | Reply screen opens, or question switched | Shows what was answered | 450 ms | `cubic-bezier(.22,1,.36,1)` |
| Route re-sorts: old stop struck, new stop slides in | Question switched | Shows cause and effect | 350 ms, 60 ms between stops | Same |
| Marker sweep over the quoted words | Source opened | Guides the eye to the evidence | 300 ms | `ease-out` |
| Fact moves from document to its waybill row | Reading finishes | Shows where each fact came from | 400 ms, at most 6 items | Same as first |
| Days-left number counts down | First view of Next steps | Draws attention to the deadline | 500 ms, once | `ease-out` |
| Press feedback | Tap | Confirms input | 90 ms | `ease-out` |

- **Remove** `Reveal` fade-ups from the landing page. Content stays invisible until scrolled to, including when reduced motion is on.
- **Reduced motion:** show the final state at once. CSS rules alone do not stop JavaScript animation, so wrap the app in `MotionConfig reducedMotion="user"`.
- **Test:** no visible stutter with Chrome's 4× CPU slowdown.

## 8. Acceptance test for each screen

1. The main action is visible at 375 × 812 without scrolling (except long document views).
2. No internal code or English status word appears in Bangla mode.
3. Remove the logo: a stranger can still say it is about a wrong parcel.
4. Every control has a label and is at least 44 px high.
