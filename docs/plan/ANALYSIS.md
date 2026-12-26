# ANALYSIS: AinPath, 25 Dec 2026

Checked at commit `6a52396`, branch `winning-plan`. No application code was changed for this report.
It replaces `01-analysis.md`, which described the older commit `815fcef`.

## 0. State of the repo and the design

- **Uncommitted work:** none when this phase started.
- **Original design:** an earlier session did replace it. **It is already restored** in `43611e1`. The replacement is kept on branch `backup/waybill-redesign`, and the untouched original is tag `demo-safe-0`.
- **Changed since the original:** bug fixes, plus the two screens you approved: Next steps (`f929af9`) and Both sides (`6a52396`).
- **To undo one screen:** `git checkout demo-safe-0 -- "app/case/[id]/roadmap/page.tsx"` (or another path). This keeps everything else.

### Assumptions for the blank fields

| Field | Assumed |
|---|---|
| Project | AinPath: helps a Bangladeshi buyer who got the wrong item work out what to do next, with proof |
| Finale | 26 Dec 2026, 7:00 AM (`submission.md`, and an event listing that contradicts itself). **Not confirmed** |
| Judging criteria | Innovation, technical depth, impact, UI/UX, feasibility, presentation |
| Demo | Live, about 3 minutes |
| UI references | None given |

## 1. The most serious weakness

**The sample case is strong, but a real person's own case is weak.** The demo path is polished. When I used the site as a new user with my own story, I hit four faults in a row (B1 to B4 below). A judge who says "let me try mine" will find them.

The core idea holds up: "the same *yes* means two different things depending on the question it answered" is specific and works in code.

## 2. How this was tested

| Check | Result |
|---|---|
| Sample case, all screens, 375 / 768 / 1440, Bangla; 375 English | No horizontal overflow, no page errors |
| Own case at 375 in Bangla with empty, 5,000-character, Banglish, `.exe`, empty image, offline and unknown-link input | Results in section 4 |
| Slow phone, simulated: 400 kbps, 400 ms delay, CPU 4x slower | Headline after 4.2 s, page fully loaded after 20 s (one run) |
| Unit and browser tests | 40/40 and 5/5 on this commit in the previous session. Not repeated, because no code changed |
| AI | Turned off for this walk to save the daily free limit. Earlier measured results are in section 6 |

**Not tested:** real phones, screen-reader software, the hosted version, microphone input, Ollama.
**Server stops:** my local server was stopped twice (exit 137) after about two minutes when started from my tool. It ran normally inside a test script. I believe my tool stopped it, but this is **not verified**, so leave `npm run demo` running for 30 minutes in your own terminal.

## 3. Feature status

| Feature | Page / file | Status | Problem | User effect |
|---|---|---|---|---|
| Sample case start to finish | `app/demo/page.tsx` | Working | Payment defaults to wallet although the order is cash on delivery | The story contradicts itself |
| Own case start | `app/demo/page.tsx:37` | **Partial** | Always "marketplace" and always "platform wallet" | Wrong advice for a Facebook buyer |
| Tell your story | `story/page.tsx` | **Partial** | Text is saved only by "Read my story", not by Continue | Typed story is lost |
| Upload and read files | `documents/page.tsx` | Working | Long raw text, unreadable Bangla lines in the sample PDF | Looks broken |
| Screenshot reading by AI | `lib/vision.ts` | Working with key and internet | Free daily limit | Falls back to local text reading |
| Confirm facts | `confirm/page.tsx` | Working | Shows codes such as `platform_return_rejected` | Buyer does not understand what to confirm |
| Both sides + what your "yes" answered | `compare/page.tsx` | Working | None serious | Strongest screen |
| Next steps + days left | `roadmap/page.tsx` | Working | Phone hotline presented as a way to file (see L1) | May think a call is enough |
| PDF, HTML and Markdown export | `export/page.tsx` | Working | Complaint cannot be read or edited on the page | Must download to see it |
| Reviewer memo | `memo/page.tsx` | Working | Internal words such as "Pass 2" | Fine for a lawyer, confusing for a buyer |
| Delete the case | `export/page.tsx:257` | Working | Only on the last screen | Hard to find |
| Return to my case later | `lib/last-case.ts` | **Missing from UI** | "Save" goes home and nothing links back | Case is lost unless the link was kept |
| Calendar reminder, 90-day tracker | `lib/calendar.ts`, `lib/engines/deadline.ts` | **Logic only** | No screen uses them | Not available |
| Editable complaint letter | `lib/complaint.ts` | **Logic only** | No screen uses it | Not available |
| Privacy panel | `components/privacy-drawer.tsx` | **Not connected** | Imported nowhere | Cannot change consent later |
| AI answers in the sample | `fixtures/saved-ai.json` | Real, recorded | Labelled with their recording date | Honest |

## 4. Problems

Minutes are my own working time including a test, not a person's.

### Must fix before the demo

| # | Severity | Problem | Evidence | Fix | Min |
|---|---|---|---|---|---|
| B1 | **Critical** | Own case is always created as a marketplace order. I wrote "facebook page" and it still advised the marketplace return route first | `app/demo/page.tsx:37`, confirmed in the browser | Leave the shop type unselected on Story and require a choice; suggest "Facebook shop" when the story says so | 5 |
| B2 | **Critical** | The typed story disappears if the user leaves without tapping "Read my story" | `story/page.tsx:43` is the only save; `:139` Continue does not save. Confirmed by leaving and returning: box empty | Save when leaving the box and on Continue | 3 |
| B3 | **High** | Own case always gets "platform wallet" payment and can never change it | `app/demo/page.tsx:25,37`; no case screen sets `paymentChannel` | Ask payment on Story using the existing choice buttons | 4 |
| B4 | **High** | "Save" returns to the home page with no way back to the case | `case-shell.tsx:60`; `lib/last-case.ts` is used nowhere | Show "Continue my case" on the home and start pages | 4 |
| B5 | **High** | Says cases stay "only on this computer". False on a hosted server, and with your `.env.local` data goes to the online database | `dict.ts:21,457,531,967` | Neutral, true wording | 2 |
| B6 | **High** | Sample payment (wallet) conflicts with its cash-on-delivery order | `app/demo/page.tsx:25` | Default to cash on delivery | 1 |
| B7 | **High** | PDF preview loads part of its code from the internet, so it breaks offline | `evidence-viewer.tsx:37` | Serve it from the app | 4 |

### Should fix

| # | Severity | Problem | Evidence | Fix | Min |
|---|---|---|---|---|---|
| M1 | Medium | "Read with an AI model (Groq)" shows even when no live AI is used | `story/page.tsx:95` | Say what actually read this case | 2 |
| M2 | Medium | A Banglish story gave no facts without AI, and nothing on the page said so | Browser test; `intake.ts` `storyFallback` | Message: "We could not pick out facts. You can fill them in at step 3." | 2 |
| M3 | Medium | Confirm has two main buttons, "Run analysis" and "Continue" | `confirm/page.tsx:374,379` | One main button that runs the analysis and moves on | 3 |
| M4 | Medium | "Born-digital · 99%" is typed into the code, beside a real 80% | `evidence-viewer.tsx:69` | Remove the fake number | 1 |
| M5 | Medium | 10 inputs on Confirm have no label for screen readers | Measured | Connect the question to its input | 1 |
| M6 | Medium | Tap targets under 44 px: 51 of 54 on Confirm, 37 of 39 on Documents, 19 of 22 on Export | Measured at 375 px | See UI-UPGRADE | 6 |
| M7 | Medium | Changing file type, removing a file or changing the shop type has no error handling | `documents/page.tsx:81,98`, `story/page.tsx:35` | Error message, keep the old value | 3 |
| M8 | Medium | Saving a second fact while the first saves is silently ignored | `confirm/page.tsx:225,240` | Queue it | 4 |
| M9 | Medium | Page not found is the framework's default English text | `/xyz` | Bangla page with a way home | 2 |
| M10 | Low | Sections on the home page start invisible and appear on scroll | `reveal.tsx:20` | See UI-UPGRADE | 3 |
| M11 | Low | README describes parts of the removed redesign | `README.md` | Correct it | 3 |

### Security and data

- `.env.local` is ignored by git. The database address and AI key were sent over WhatsApp, so **replace both after the event**.
- A case opens with an unguessable link and no password. Acceptable for a demo; needs login or a PIN before real use.
- The request limit is counted per server process, so it is weak on a multi-server host.
- Uploaded files are stored inside the database. Fine at demo size.

## 5. Three people

**Student, comfortable with apps**
- *Before:* the seller rejected a return; asks in a Facebook group and gets ten different answers.
- *During:* fast through the sample. Stops at Confirm: "What is `substitute_approved`?" Wants to read the letter and cannot without approving and downloading it.
- *After:* must still copy each detail into the DNCRP portal by hand.

**Shopkeeper outside Dhaka, low-cost phone, slow internet**
- *Before:* paid by bKash to a Facebook page, then was blocked. Asks a nephew.
- *During:* waits about 4 seconds for the headline. Types a story, taps Continue and loses it (B2). Gets marketplace advice for a Facebook shop (B1). Buttons 28 px high are hard to hit.
- *After:* does not know that a phone call may not be enough and that a written complaint is needed.

**Older person who reads slowly and fears mistakes**
- *Before:* accepts the loss, or gives the papers to a relative.
- *During:* ten similar cards on Confirm is tiring. Unsure whether "Approve" sends something to the government. Small grey 12 px help text.
- *After:* needs a human. The site names the consumer hotline but not the free government legal-aid line.

## 6. AI quality, measured earlier today

12 made-up screenshots and 12 made-up texts, so **this is a small synthetic test, not real-world accuracy**.

| Task | With AI | Without AI |
|---|---|---|
| Chat messages with the right speaker | 39 of 44 | 0 of 44 |
| What the reply answered | 11 of 12 | 2 of 12 |
| Facts from messy text | 32 of 35 | 24 of 35 |

## 7. Legal and process check, 25 Dec 2026

| # | Item | Finding | Action |
|---|---|---|---|
| L1 | Hotline 16121 | A news guide says it gives **first advice only** and a written complaint is still needed ([bdnews24, updated 26 Aug 2026](https://bangla.bdnews24.com/lifestyle/Jenerakun/f86403ee2647)). Our step says "Call 16121 **or** register" (`lib/rules.ts:270`), although our own source note says "advice only" | Needs your approval, see UI-UPGRADE section 6 |
| L2 | 30-day limit | Same guide agrees, citing section 60 | Keep |
| L3 | Who can file | Same guide: only the affected consumer; receipt required; needs parents' names and profession | Our form lacks parents' names and profession (`lib/types.ts:279`) |
| L4 | Portal | [dncrp.com](https://dncrp.com/): free, tracking number, 60 working days, evidence can be attached. Login is by phone and password | Our "OTP" wording was not confirmed on that page |
| L5 | Legal-aid line | Changed from 16430 to **16699** ([BSS, 28 Feb 2026](https://www.bssnews.net/others/364515)). Official site did not open for me | If added, use 16699 and call it once first |
| L6 | Daraz return | 14 days from delivery; wrong item is a valid reason ([Daraz](https://www.daraz.com.bd/wow/i/bd/help-pages/return-policy/)) | Keep |
| L7 | bKash 16247, Nagad 16167, Bangladesh Bank 16236 | **Not verified** from an official page today | Call or check before the demo |

A person with legal training has not reviewed any of this.
