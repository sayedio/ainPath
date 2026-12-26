# 03. Features and AI

## 1. Competitors

Based on their public pages on 25 Dec 2026.

| Product | What it offers | What I did not see offered |
|---|---|---|
| AdalotBD | Guided help with a checklist and deadlines, cited AI answers, document templates, consumer-rights guides | Upload or reading of the buyer's own evidence |
| FindmyAdvocate | Lawyer directory, AI advice page, booking | Evidence reading, consumer complaints |
| DNCRP complaint site | Free filing, tracking number | Help preparing a case |
| A general chatbot | Fluent answers, can read screenshots | Refusing unconfirmed deadlines, checked quotes, a repeatable route |

**Correct your old claim:** `submission.md` calls AdalotBD "static". Its page advertises guided flows with deadlines, so do not say that to judges.

**Where AinPath can honestly stand out:** it reads *your* evidence, works out which question your reply answered, and shows how the route changes if that reading is wrong.

## 2. Signature feature: "কীসের উত্তরে 'হ্যাঁ'?" (What did you say yes to?)

Upload a Messenger or WhatsApp screenshot. AinPath rebuilds the conversation, finds your reply, links it to the message it answered, and builds the route from that. Switch the question and the route visibly changes.

**Why it wins**

- A judge understands it in ten seconds, and most have lived it.
- It is hard to do with a form or template.
- The route change already works in the rules engine, so the risk is in the reading and the presentation.

| Other candidate | Why not |
|---|---|
| Voice story in Bangla | Common in entries, and a noisy hall is the worst place to show it |
| Legal question chatbot | Competitors already have it, and wrong answers are dangerous |
| Terms-of-sale risk checker | Useful to lawyers, but no buyer cares about it first |
| Automatic filing | Legally risky, and the portal needs a personal login |

### Measured evidence

One fictional Bangla Messenger-style image with five messages:

| | Tesseract (today) | Vision model `qwen/qwen3.8-27b` on your Groq key |
|---|---|---|
| Messages found | 3 of 5 | 5 of 5, identical in 2 of 2 completed runs |
| Buyer's replies found | **0 of 2** | **2 of 2** |
| Who is speaking | No | Yes (left/right) |
| Time | 0.6–2 s in most runs, up to 6.3 s | 0.8–1.1 s |
| Limit | Runs locally | Third call within a minute was refused |

This is one clean image, so it shows promise and is **not an accuracy figure**.

## 3. AI plan

| | A. Read the screenshot | B. Read messy text | C. Independent check |
|---|---|---|---|
| Problem | OCR loses bubbles and speakers | Rules need fixed labels | A quote can be real but not support the claim |
| Input → output | Image → `{side, text}` messages | Story and documents → facts with exact quotes | Claim, quote and law → pass or flag |
| In the UI | Reply screen, Documents | Confirm rows | Memo, "যাচাই দরকার" |
| Approach | Vision LLM, then **code** links the reply to the previous message from the other side | LLM with strict schema, then exact-quote check | Existing second-pass LLM |
| Why it beats the simpler way | 5/5 against 3/5 in the test above | 4 correct facts against 0 on a Banglish case, when the call succeeded | Rules cannot judge meaning |
| Model | `qwen/qwen3.8-27b` | `openai/gpt-oss-120b`, already used | Same |
| Data | 12 synthetic screenshots we make | 12 synthetic Bangla, English and Banglish cases | 6 correct and 6 deliberately wrong pairs |
| Measure and baseline | Messages and sides correct, against Tesseract | Facts correct and invented facts, against rules | Wrong pairs caught, against no check |
| Latency | About 1 s | About 1–2 s | About 1.1 s |
| When it fails | Tesseract plus "আপনার উত্তর কোনটি?" | Rules, with rows left empty to fill | Marked "যাচাই দরকার" |
| Before the deadline? | Yes | Yes, mostly repair | Already built |

**Cost:** I did not check Groq's prices. One screenshot used about 2,000 tokens. Use that and the current price list, and do not quote the old "$0.01 per case".

**Privacy:** today only text is masked. An image cannot be masked before the vision model sees it. The consent screen must say plainly that the screenshot itself goes to Groq, and offer a local option.

**Do not use AI for** dates, deadlines, choosing the route or picking the legal section. The rules are right to own those.

### Repairs needed first

1. **Research stage:** replace free JSON output with a strict schema. It failed with `json_validate_failed` in 3 of 3 runs.
2. **Retry on 400 and 429** once, respecting the wait time. Today `withRetry` gives up on both (`findings.ts:203`).
3. **Saved results for samples:** store one real AI run per sample. Show "আগে সংরক্ষিত AI ফল" with its date. Never present it as live.
4. **Rate limit:** ask for a paid Groq tier or prepare a second approved key. This is your decision.

## 4. Features to build

Time is my own working time including tests.

| Feature | User problem and how it works | Criterion | Impact | Time | Risk | Depends on |
|---|---|---|---|---|---|---|
| Reply screen with vision reading | Section 2 | Innovation, Technical | 5 | 45 min | Medium: rate limit | Groq key |
| Correct Bangla PDF and on-page complaint | The user needs something to submit. Includes the chat quote and rejection reason | Impact | 5 | 20 min | Low | None |
| Next action and days left | "What do I do today?" One label at the top of the route | Impact, Presentation | 4 | In redesign | Low | None |
| Evaluation page with real numbers | Judges ask "how accurate?" Show counts, baseline and failures | Technical, Responsible AI | 4 | 20 min | Medium: results may be modest | AI repairs |
| Reminder file (.ics) for both deadlines | People forget the 30 days. Works offline | Impact | 3 | 8 min | Low | C1 fix |
| Privacy drawer connected | Lets users export data and withdraw consent, as the README says | Responsible AI | 3 | 6 min | Low | None |

## 5. Cut or hide

| Item | Why |
|---|---|
| Card, gateway and "Bangla QR" periods | Marked `VERIFY` in our own data. A judge may know better |
| Section 53, PDPA and guideline items in the public source list | Not used for the user's route or not verified |
| "Three risks in the seller's terms" from the main flow | Lawyer content that distracts from the buyer. Keep it in the memo |
| Docs page (about 5,000 px), Markdown export, dark mode | Extra surface to check, no demo value |
| "Regional cloud" and "Mumbai" claims in the old pitch | Your database is in the United States |
| The "24 scored cases" claim | Only 8 are scored |
