# 01. Analysis: what AinPath is and what is wrong

Audited 25 Dec 2026 at commit `815fcef`.

**How this was checked.** The app was installed, built and run in a separate scratch copy, so the repo got no installs or code changes. I used the production build with local SQLite and installed Chrome, and probed the Groq key with fictional data only. The hosted database got one read-only count query, repeated three times.

**The most important fact: the finale appears to be tomorrow, 26 Dec, 7:00 AM.** Sources: `docs/plan/submission.md:3` and a third-party event listing, whose header shows 25 Dec but whose body says 26 Dec. The official event page returned no readable content. Please confirm the date and your slot.

## 1. The serious weakness first

**The app is pitched as AI, but the demo contains no AI unless it is configured differently.**

- Without a key, all four AI stages report `fallback / model-disabled`, and the memo prints "rules (AI unavailable)" four times.
- The `.env.local` you sent has a Groq key but no `AINPATH_DEMO_CLOUD`. Sample cases need it (`lib/llm.ts:12-13`), so they would still use rules only.
- With it switched on, the research stage failed in all 3 runs. The second run also hit the rate limit.

**The rules only understand documents written in the demo's own format.** Realistic evidence without `Item ordered:` or `Buyer:` labels gave no item, seller or date. A judge who uploads their own screenshot will see an almost empty case.

The idea itself is good. "One reply changes your whole case" is specific, easy to understand and already works in code.

## 2. Project understanding

| | |
|---|---|
| Problem | A buyer gets the wrong item, the return is rejected, and a 30-day legal limit is running |
| User | Bangladeshi online buyers. Secondary: legal-aid volunteers |
| Core flow | Story → Documents → Confirm facts → Both sides → Next steps → Export (plus Reviewer memo) |
| Stack | Next.js 16.4, React 19, Tailwind 4, Base UI/shadcn, Motion, Neon Postgres or SQLite, Groq or Ollama, tesseract.js, unpdf, PDFKit |
| Storage | One JSON record per case, with a revision check against lost updates. Files are base64 in the database |
| AI pipeline | Intake → research → sceptical review → quote check (code) → independent second check. Every stage has a rules fallback |

**Strong parts to keep:** the deadline engine that refuses unconfirmed dates, exact-quote verification, the change comparison between runs, consent checked again before each cloud call, identifier masking, real deletion, and optimistic locking.

## 3. Checks run

| Check | Result |
|---|---|
| Unit tests | 25 of 25 pass |
| Lint, type check, production build | Pass |
| End-to-end tests | 3 of 3 pass in installed Chrome, using a temporary config |
| `npm run smoke` | Failed in my setup: port 3000 is hardcoded (`scripts/smoke.mjs:1`) and I ran on another port. Not an app fault |
| Horizontal overflow at 375 / 768 / 1440 | None on 11 screens |
| Console errors | None during the screen walk |
| `npm audit` | 1 critical, 4 moderate. The critical one is Windows-only. The `shadcn` CLI is listed as a runtime dependency |

The local server process was killed twice (exit 137) while idle. OCR had completed normally before that. I did not find the cause, so rehearse on the demo laptop for at least 30 minutes.

## 4. Feature status

| Feature | Status | Evidence |
|---|---|---|
| Sample case, facts, roadmap, chat swap | **Working** | Re-analysis after a swap took 13 ms without AI |
| Deadline clocks | **Working** | 14 days and 30 days computed separately |
| Editing the delivery date | **Broken** | Problem C1 |
| Bangla PDF | **Broken** | Problem C2 |
| Text screenshots (OCR) | **Partial** | Problem C3 |
| Reading real receipts | **Partial** | Problem C4 |
| AI research stage | **Broken in testing** | `http-400`, `json_validate_failed`, 3 of 3 runs |
| AI review and second check | **Working, limited** | Pass on a fresh rate limit, `http-429` on the next run |
| Privacy drawer (export data, withdraw consent) | **Missing from UI** | `components/privacy-drawer.tsx` is imported nowhere, but the README describes it |
| PDF viewer without internet | **Broken** | Worker loads from a CDN (`evidence-viewer.tsx:37`) |
| "24-case evaluation" | **Overstated** | Only 8 of 24 cases are scored, and the test writes the facts itself |
| Local Ollama mode | **Not verified** | Ollama was not tested |
| Live hosted deployment | **Not verified** | No URL in the repo |

## 5. Problems

Fix times are my own working time including tests, not a person's.

### Critical

| # | Problem and effect | Evidence | Fix | Time |
|---|---|---|---|---|
| C1 | **One backspace in the delivery date destroys the case.** The field autosaves after 0.4 s. The invalid date is saved, then every load returns 500 and the user sees "We could not find this case" | `confirm/page.tsx:112`, `api/cases/[id]/route.ts:21,85,106`, `lib/rules.ts:109` | Date picker, validate before saving, ignore invalid dates in the rules | 6 min |
| C2 | **The Bangla PDF prints every English letter as an empty box**: product, seller, web links, quotes and file names. This is the document the user is meant to submit | `lib/pdf-report.ts:46-49` uses a Bangla-only font | Split text by script and use the Latin font already in the repo | 10 min |
| C3 | **OCR loses the buyer's own replies.** On a fictional Messenger-style screenshot it dropped both replies in blue bubbles, including "না ভাই, ২৫ ওয়াটই লাগবে", and still reported 94% confidence. Inverting colours did not help | `lib/extract.ts:91-107` | Read screenshots with a vision model (file 03). Warn when only one side is found | 20 min |
| C4 | **Realistic text gives no useful facts without AI, and unreliable facts with it.** Of 3 AI attempts, 1 found four correct facts and 2 found none | `lib/pipeline/intake.ts:80-84` | Strict output schema, one retry, date normalising | 12 min |
| C5 | **AI is off in the demo, and the free limit runs out after 1–2 runs** | `lib/llm.ts:12`, observed `http-429` | Set the flag, save real AI results for the samples, label them clearly | 12 min |

### High

| # | Problem and effect | Evidence | Fix | Time |
|---|---|---|---|---|
| H1 | **A refusal is read as consent.** "ok, but I do not want Model B, cancel it" becomes "approved substitute", which hurts the buyer | `intake.ts:26,39-46` | Detect negation, return "unclear" | 4 min |
| H2 | **Chats only work if the buyer is literally named "Buyer"** | `intake.ts:25` | Use left/right side, or ask "which one is you?" | 6 min |
| H3 | **False privacy statements.** The app says cases stay "only on this computer". With your settings they go to a US database (us-east-2), and `vercel.json` sets a US region | `dict.ts:21,457,531,967`, `about/page.tsx:93` | Show text that matches the actual storage | 4 min |
| H4 | **Dates like "16 Dec 2026" are always discarded** because the quote must contain `2026-12-16` | `intake.ts:191` | Parse the quoted date, then compare | 5 min |
| H5 | **Users see internal codes**: `platform_return_rejected`, `CRPA_S60_30D`, `VERIFY`, "Pass 2" | `confirm/page.tsx:143`, `export/page.tsx:120`, `uncertainty-banner.tsx` | Choice buttons and plain labels | In the redesign |
| H6 | **Payment steps always say "Confirmed by your records"** even when nothing was confirmed | `route-payment.ts:20,36,53,70,87,107` | Base the label on facts | 3 min |
| H7 | **The sample contradicts itself.** The default payment is "Platform wallet", but the order says "Cash on delivery" | `demo/page.tsx:25`, `fixtures.ts:63` | Take payment from the sample | 2 min |
| H8 | **The sample PDF's Bangla lines show "[unreadable line — please correct]"** on all four pages, beside a hardcoded "99%" badge | `extract.ts:80-84`, `evidence-viewer.tsx:67` | Rebuild the PDF or read those pages by vision, and show the real confidence | 8 min |
| H9 | **No limit on requests.** 30 case creations at once all succeeded. Anyone could use up the AI quota | `api/cases/route.ts:27` | Simple per-IP limit | 6 min |

### Medium and Low

| # | Severity | Problem | Evidence |
|---|---|---|---|
| M1 | Medium | The PDF complaint omits the chat quote and rejection reason, unlike the HTML version | `pdf-report.ts:523`, `export.ts:150-168` |
| M2 | Medium | The Daraz help link redirects to a general help centre | `lib/rules.ts`, `daraz.com.bd/helpcenter/return-policy/` |
| M3 | Medium | OCR downloads language files from the internet unless configured | `extract.ts:93-94` |
| M4 | Medium | 10 inputs on the Confirm screen have no label for screen readers. Many buttons are under 40 px high | Measured at all widths |
| M5 | Medium | About calls s.44, 45 and 60 "paraphrase" while the corpus calls them official text | `about/page.tsx:9-27` |
| M6 | Medium | No security headers | Response headers |
| M7 | Medium | Saving another fact while one is saving is silently ignored | `confirm/page.tsx:238` |
| L1 | Low | `other` cases still get Daraz questions on Confirm | `confirm/page.tsx:213` |

**Security summary.** No secret values were found in the files I read, and `.env.local` was never committed. I did not scan the full git history. Access to a case depends on its unguessable 128-bit link, which is acceptable for a demo. The database URL and AI key were sent over WhatsApp, so replace both after the event.

## 6. Legal facts checked today

Checked against the official Bangla Act on bdlaws.minlaw.gov.bd:

- **Confirmed:** s.60 (30 days), s.61 (90 days), s.45 (up to 1 year and/or Tk 50,000), s.66 (civil claim up to 5 times the loss), s.76 (25% of the recovered fine to the complainant), s.82(2) (Bangla text prevails).
- **Confirmed:** Daraz's own page gives 14 days from delivery and lists a wrong product as a valid reason.
- **New and useful:** the Commerce Ministry published a **draft** amendment on 30 Sep 2026 covering digital commerce, refunds and replacement. I found no sign it is enacted, so call it a draft.
- **Still not verified:** all Digital Commerce Guideline clause numbers, the Personal Data Protection Act details, and card and MFS dispute periods.
