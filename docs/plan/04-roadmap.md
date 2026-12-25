# 04. Execution plan

## Assumptions

- The finale is 26 Dec, 7:00 AM, and code changes are allowed until then. **Confirm both.**
- I write the code after each approval. The team tests, checks the law and rehearses.
- Coding times are my own, including tests and screenshots. People's tasks are in human hours.
- Team names in git are Sayed, Mahbub, Anushka and Sadik. I do not know your skills, so owners below are suggestions by role.

## Time budget

| | Coding (me) | People |
|---|---|---|
| P0 | 1 h | 1 h |
| P1 | 2 h 10 min | 2 h 30 min |
| Reviews between phases | | 45 min |
| 20% buffer | 40 min | 50 min |
| **Total** | **about 3 h 50 min** | **about 5 h, shared by the team** |

People's work can run while I code, so this fits this evening if approval comes by about 19:30. **Your review speed is the real limit, not coding.**

## Timeline

| Time | Work |
|---|---|
| 19:30 | Approval and answers. Tag the current commit as `demo-safe-0` |
| 19:30–20:45 | Phase 1 (P0), then your check |
| 20:45–22:00 | Phase 2: reply screen and AI |
| 22:00–23:30 | Phase 3: redesign, landing, evaluation |
| **23:30** | **Feature freeze.** Only fixes for demo-breaking bugs |
| 23:30–00:30 | Two full rehearsals, backup video, offline test |
| 00:30 | Tag `demo-final`. Sleep |
| 06:00 | Start the app on the demo laptop and run the checklist once |

If approval comes after 21:00, do Phase 1 and the reply screen, restyle only Landing, Confirm and Next steps, and drop the rest.

## P0: the demo fails without these

| ID | Task | Files | Accept when | Test | Time | Needs | Owner |
|---|---|---|---|---|---|---|---|
| P0-1 | Invalid dates cannot break a case. Date picker, server check, safe rules | `confirm/page.tsx`, `api/cases/[id]/route.ts`, `rules.ts`, `case-loading.tsx` | Clearing or half-typing a date never returns 500, and already broken cases open | New unit test plus the browser backspace test | 6 min | | Me |
| P0-2 | Bangla PDF shows Latin text. Add chat quote and rejection reason | `lib/pdf-report.ts` | No empty boxes in any of the 7 pages | Render the PDF and look at every page | 12 min | | Me |
| P0-3 | AI repair: strict schema, retry, dates, negation, any buyer name | `llm.ts`, `pipeline/*.ts` | "ok, but I do not want Model B" is not consent. "16 Dec 2026" is read | Unit tests plus 3 live runs, spaced for the limit | 20 min | Groq key | Me |
| P0-4 | Demo AI on, with saved real results for samples | `cases.ts`, `fixtures.ts`, `.env.local` | Samples work with Wi-Fi off, and saved results are labelled | Run with the network blocked | 12 min | P0-3 | Me |
| P0-5 | Full offline support: PDF worker and OCR language files stored locally | `evidence-viewer.tsx`, `public/`, `.env.local` | PDF and image open with the network blocked | Same offline run | 6 min | Approval to download the language files | Me |
| P0-6 | True privacy text, payment labels and sample payment | `dict.ts`, `about/page.tsx`, `route-payment.ts`, `demo/page.tsx` | Text matches the storage in use | Check both storage modes | 6 min | | Me |
| P0-7 | Confirm date, slot, rules, pitch length and whether code changes are allowed | | Written answer | | 0.5 h | | Team lead |
| P0-8 | Prepare the demo laptop: Node 22.13+, charger, HDMI, 30-minute run | | App stays up for 30 minutes | Leave it running | 0.5 h | P0-5 | Demo lead |

## P1: the winning edge

| ID | Task | Files | Accept when | Test | Time | Needs | Owner |
|---|---|---|---|---|---|---|---|
| P1-1 | Read screenshots with vision, with consent text and fallback | New `lib/vision.ts`, `extract.ts`, consent modal | Both buyer replies found in the test image. Falls back when offline | Test image plus a forced failure | 20 min | P0-3 | Me |
| P1-2 | Reply screen with live route change | `compare/page.tsx`, new chat component | Switching the question changes the route in under 1 s | Browser test at 3 widths | 25 min | P1-1 | Me |
| P1-3 | Design tokens, fonts, controls, 4-stage navigation | `globals.css`, `layout.tsx`, `ui/*`, `case-shell.tsx` | No old card style or removed fonts remain | Screenshots at 3 widths, both languages | 15 min | Direction approved | Me |
| P1-4 | Restyle Confirm, Next steps, Export | Three pages, `roadmap/*` | File 02, section 8 | Same | 25 min | P1-3 | Me |
| P1-5 | Landing page and hero | `page.tsx`, `hero.tsx` | Under 2,600 px, with the real component | Same | 15 min | P1-2 | Me |
| P1-6 | Restyle Story, Documents, sample picker, Memo | Four pages | File 02, section 8 | Same | 15 min | P1-3 | Me |
| P1-7 | Real evaluation: 12 screenshots and 12 text cases, with baseline | `eval/`, `scripts/eval.mjs` | Prints correct, wrong and missed counts | Run it. Reported as measured, good or bad | 15 min | P0-3, higher rate limit | Me, cases checked by the content lead |
| P1-8 | Legal check of every sentence shown in the demo | | Signed list | | 1 h | | Content lead |
| P1-9 | Slides and script | | Fits the slot | Stopwatch | 1 h | Real evaluation numbers | Presenter |
| P1-10 | Backup video and two rehearsals | | Video plays offline | | 0.5 h | Freeze | All |

## P2: only if time remains

| ID | Task | Time |
|---|---|---|
| P2-1 | Deadline reminder file (.ics) | 8 min |
| P2-2 | Connect the privacy drawer | 6 min |
| P2-3 | Request limits and security headers. **Moves to P0 if a public link is shared with judges** | 8 min |
| P2-4 | Test the hosted version from a phone | 10 min |

## What I cut to fit

Voice input, more shops, automatic filing, a volunteer dashboard, dark mode, semantic search, user accounts, and the case file direction.

## Rules for each phase

1. Work on a branch, never directly on `main`.
2. Run unit tests, lint, build and end-to-end tests. Then walk the flow at 375 and 1440 px in both languages.
3. Show you the changes and wait.
4. Tag the phase, so the last good version can be restored at once.


## Status, 25 December 2026

Built: P0, P1 and most of P2, on branch `winning-plan`.

Not built, or needs a person:
- Offline reading of new screenshots. The Bangla and English language files are not downloaded.
- Lawyer review of the authority text.
- Slides, rehearsal and a backup video.
- A rate limit shared between hosted servers. The current one counts per server process.

Measured on made-up data (`eval/results.json`): the AI model read 11 of 12 screenshots, the other fell back to OCR. Messages with the right speaker 39/44 (OCR alone 0/44, though it found the text of 32). What the reply answered 11/12 against 2/12. Facts from text 32/35 against 24/35, none filled in wrongly by either.
