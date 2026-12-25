# 05. Pitch and demo

## 1. Score now and after

**The weights are not officially confirmed.** They come from your `submission.md`, and a participating team's public post lists the same ones. The scores are my own judgement.

| Criterion | Weight | Now | After | What changes it |
|---|---|---|---|---|
| Innovation | 20 | 13 | 17 | The reply screen becomes the centre |
| Technical execution | 20 | 10 | 16 | AI works live, broken date and PDF fixed, real evaluation |
| Business and global | 20 | 8 | 11 | Honest model and pilot plan. No user evidence yet |
| Impact and responsible AI | 20 | 12 | 16 | A usable complaint, true privacy text |
| Scalability and NRB | 10 | 4 | 5 | Little can change tonight |
| Presentation | 10 | 5 | 8 | New hero, one clear story |
| **Total** | **100** | **52** | **73** | |

**Weakest area: business.** Code will not fix it tonight. One real conversation with a consumer-rights group or law clinic, honestly reported, would help more than another feature.

## 2. Pitch

**One sentence:** "AinPath reads the chat, order and rejection behind a wrong delivery, and shows a Bangladeshi buyer where to complain, by when, and with what proof."

**Story:** Nusrat (fictional) orders Model A. Model B arrives. The return is rejected: "Customer approved a substitute." Her chat does contain a "yes". But the seller had asked for her address. She has 30 days under section 60, and 12 have already gone.

## 3. Demo script (3 minutes)

The 3-minute length comes from your old plan. Please confirm it.

| Time | Screen | Say |
|---|---|---|
| 0:00–0:20 | Hero | "She said yes. The seller says that means she accepted the wrong product. What was she saying yes to?" |
| 0:20–0:45 | Upload the chat screenshot | "This is a normal Bangla Messenger screenshot. AinPath rebuilds who said what." |
| 0:45–1:10 | Confirm | "It asks her to confirm the facts. No confirmed date, no deadline. It refuses to guess." |
| 1:10–1:50 | **Reply screen** | "Her yes answered an address question." Pause. Switch the question. "If it had answered the substitute offer, the advice changes, and it tells her not to claim she never agreed." |
| 1:50–2:15 | Next steps | "Two separate clocks: 14 days for the marketplace, 30 days under the law." |
| 2:15–2:35 | Complaint and PDF | "A Bangla complaint with her evidence quoted. She submits it herself." |
| 2:35–3:00 | Evaluation slide | Show the measured numbers, one failure and the next step. |

## 4. Demo data

- Use the TechNest BD samples and the new synthetic screenshots. Show "কাল্পনিক নমুনা" on every sample screen.
- The dates are relative to the day the case is created, so create the demo case on the morning itself.
- Do not use real people's chats, even with permission.
- **Statistics:** I did not check the complaint figures in `submission.md`. Open each source before using a number, and put the source and date on the slide.

## 5. Backup plan

| Failure | Response |
|---|---|
| No internet | Laptop with SQLite, saved AI results labelled as saved, local PDF and OCR files |
| AI limit or error | Same saved result. Say "this is a saved run from last night" |
| App crashes | Restart command ready in an open terminal, with a second prepared case in another tab |
| Laptop fails | Second laptop with the same tagged version |
| Projector or time trouble | 60-second offline video, then the printed Bangla complaint |

Never create the only demo case live on stage.

## 6. Ten hard questions

1. **Why not just use ChatGPT?** It can read a chat. It does not keep a confirmed case record, refuse a deadline without a confirmed date, or check every quote against the source in code. We compare against a baseline in our evaluation.
2. **How accurate is it?** Give the numbers from P1-7 with the sample size. If they are modest, say so. Never say "24 cases, 100%".
3. **Is this legal advice?** No. It organises evidence and drafts a complaint for the user to review and send. A lawyer has not yet approved the content, unless that changes tonight.
4. **What if the AI is wrong?** The user confirms every fact, and rules calculate dates and routes. A misread chat can still mislead, so the original stays one tap away.
5. **Where does the data go?** Hosted version: a database in the United States, and Groq when the user agrees. Laptop version: stored locally. Text identifiers are masked. Images cannot be, so we ask first.
6. **Which law supports this?** Section 45 for goods not supplied as promised, and section 60 for the 30-day limit. We checked both against the official Bangla Act. Some guideline clauses are still marked for review.
7. **When do the 30 days start?** The Act says from when the cause arose. We assume delivery, say so on screen, and choose the earlier date to be safe.
8. **Is the law changing?** A draft amendment covering digital commerce was published on 30 Sep 2026. We found no sign that it has been enacted. Our legal texts are dated and stored separately, so they can be updated.
9. **Who pays?** Free for buyers. Our proposal is paid case preparation tools for legal-aid groups and marketplaces' dispute teams. This is untested.
10. **Does it help sellers cheat, or buyers lie?** It shows both sides. If the chat supports the seller, it tells the buyer not to deny it.

## 7. Slides

1. "হ্যাঁ." and the chat bubble
2. The buyer's problem and the 30-day limit
3. Live demo
4. How it works: AI reads, the person confirms, rules decide, code checks quotes
5. Measured results, including a failure
6. Difference from chatbots and template sites
7. Pilot plan and who pays, marked as a proposal
8. Limits, data and AI tools used
9. Team and what we ask for

**Disclose AI use** on slide 8: models, coding assistants and synthetic data. Your old plan says the event requires this. I could not confirm the current rule.
