# UI-UPGRADE: same design, more polished

Your logo, green, dark and light themes, fonts, page order and navigation all stay. No new UI library.

"Before" images (375, 768, 1440): `/private/tmp/claude-501/s/831315281677/scratchpad/plan-before/`. This is a temporary folder, so copy anything you want to keep.

## 1. What is already good

The case screens share one layout. The path line, the stamps and the days-left cards are the product's own character. I sampled text contrast on nine screens and found nothing under 4.5:1. Text over the hero photo cannot be measured that way, and is weak by eye.

## 2. Shared values

These tidy what exists. Most screens improve from this one step.

| Item | Now | Change to |
|---|---|---|
| Spacing | Mixed 6, 10, 14, 16, 20 px | 4, 8, 12, 16, 24, 32, 48 px |
| Card padding | 16 px and 20 px | 16 px on mobile, 24 px from 640 px |
| Corner radius | 8, 11, 13 and 17 px mixed | Controls 10 px, cards 14 px |
| Help text | 12 px (`text-xs`) | 14 px, line height 1.6 |
| Smallest labels | 10.4 px | 13 px |
| Body text | 14 to 16 px | 16 px, Bangla line height 1.7 |
| Buttons | 24, 28, 32 and 36 px high | Touch 44 px, desktop 40 px |
| Inputs | 32 px high | 48 px high, 16 px text, visible label |
| Main colour | Any confirmed button is solid green | Solid green only for the one main action; a selected choice uses a green outline and tint |
| Numbers | "278 / ৪০০০", "ধাপ 1 / 6", ISO dates | Bangla digits in Bangla, dates as "১৩ ডিসেম্বর ২০২৬" |
| Font weight on the wire | One font file is 187 KB on the home page | Load only the weights used |

**Motion:** button and choice feedback 150 ms; step change 300 ms; path line and chat line 400 ms, transform and opacity only; everything off under `prefers-reduced-motion`. The same fade on every home section is removed. Three moments keep motion: the hero, the "same word, different path" switch, and the path line.

## 3. Screen by screen

Priority: 1 = judges see it or it blocks users, 2 = visible polish, 3 = if time remains.

| Screen | Element | What feels weak | Why it hurts | Exact fix | P | Min |
|---|---|---|---|---|---|---|
| Home | Hero text on mobile | Text crosses the scales photo; the last line is unreadable | First impression, cannot read the promise | Below 640 px: overlay at 88% behind text, photo kept visible in the top third; trust line in full text colour | 1 | 3 |
| Home | Hero content | Photo could belong to any law firm | Product not understood in 5 seconds | Same photo and concept; add one small real card at the right (below the buttons on mobile): question, "yes", "২ দিন বাকি", labelled "নমুনা" | 1 | 5 |
| Home | Sections | Invisible until scrolled, 7,300 px long on mobile | Blank areas when scrolling fast | Content visible from the start; section padding 80 px to 56 px on mobile | 1 | 2 |
| Home | Live switch | The best idea sits fourth | May never be reached | Keep its place (moving it needs your approval); link to it from the hero card | 2 | 1 |
| Start | Payment choices | 28 px high, 12 px text | Mis-taps | 44 px high, 14 px text, two columns on mobile | 1 | 1 |
| Start | Own case page | One sentence and a button | Does not say what is needed | Three short lines: what to have ready, how long, nothing is sent | 2 | 2 |
| All case pages | Step bar on mobile | Current step cut off at the right on steps 5 and 6 | User loses their place | Scroll the current step into view, 44 px high | 1 | 2 |
| All case pages | Header buttons | 24 px high; "Save" really means leave | Mis-taps, fear of loss | 40 px; "সংরক্ষণ ও বেরোন" | 1 | 2 |
| Story | Draft facts | Shows `substitute_approved`, `yes`, `2026-12-13` | Looks like a program error | Use the plain labels that already exist in `lib/labels.ts` | 1 | 2 |
| Story | Two buttons | "Read my story" 32 px, then "Continue" far below | Which one first? | "Continue" also saves and reads; "Read my story" becomes 44 px secondary | 1 | 2 |
| Documents | Extracted text | Every page open, with unreadable-line warnings | Very long, looks broken | Collapsed: "পড়া লেখা দেখুন"; open only if something needs fixing | 1 | 3 |
| Documents | File row | Hash, KB, two percentages | Technical noise | Name, type and one state: "পড়া হয়েছে" or "দেখে নিন"; details inside the collapsed area | 1 | 3 |
| Documents | Upload box | "Choose files" 32 px | Main action is small | 44 px solid button; "ক্যামেরা বা গ্যালারি থেকে নিন" on touch devices | 1 | 1 |
| Confirm | Values | Codes in free-text boxes | User cannot confirm what they cannot read | Choice list for coded facts, date picker for dates, text only for names | 1 | 5 |
| Confirm | Badge | "Decides your route" repeated six times under the same heading | Noise | Remove from cards; the section heading already says it | 1 | 1 |
| Confirm | Cards | Ten equal cards, about 3,000 px on mobile | Tiring | A confirmed card folds to one line with "বদলান"; unconfirmed ones stay open; count "১০টির ৭টি নিশ্চিত" | 1 | 4 |
| Confirm | "Evidence: E1fb6…" | Internal id | Meaningless | File name | 1 | 1 |
| Both sides | - | Approved | - | Only the shared values | 3 | 0 |
| Next steps | - | Approved | - | Only the shared values, plus L1 wording if approved | 3 | 0 |
| Export | Order | Summary and approval come before any result | Goal is hidden | Letter preview first inside the existing layout, then approval, then downloads | 1 | 3 |
| Export | Summary | Codes, "Daraz" in Latin, ids | Same as Confirm | Plain labels, remove ids | 1 | 1 |
| Export | Approval | Unclear what "approve" does | Fear of sending | Text under the button: "এতে কোথাও কিছু জমা পড়ে না" | 1 | 1 |
| Export | Delete | Uses the browser's own pop-up | Looks unfinished | Existing dialog component, says it cannot be undone | 2 | 2 |
| Memo | Links, "Pass 2" | Small links, internal words | Lawyer view looks raw | 40 px links; "দ্বিতীয় যাচাই" | 3 | 2 |
| Loading | One generic skeleton | Shape does not match, so the page jumps | Feels slow | Skeleton per screen: cards for Confirm, clocks and line for Next steps, two cards for Both sides | 2 | 4 |
| Errors | "Something went wrong" | No reason, no next move | User gives up | "ইন্টারনেট নেই। লেখা রাখা আছে, আবার চেষ্টা করুন" with a retry button | 1 | 3 |
| 404 | Default English | Dead end | - | Bangla text and a home button | 2 | 2 |

"Export" first in the table keeps the same sections. Showing the letter adds content inside the existing downloads area, so I ask for approval in question 4 of my reply.

## 4. The ten most visible improvements

1. Readable hero on mobile
2. A real, labelled product card in the hero
3. Plain Bangla in place of every code
4. Confirmed facts fold to one line
5. 44 px buttons and 48 px inputs everywhere
6. Step bar always shows the current step
7. Clean file cards with text folded away
8. Complaint letter visible on the page
9. Loading shapes that match each screen
10. Errors that say what happened and keep the text

## 5. Order of work

1. Shared values and **one screen: Confirm facts**. It has the most problems and is on the demo path. Then stop and show before and after.
2. Home and hero
3. Story and Documents
4. Export with the letter
5. Loading, errors, 404

Total about 60 minutes of my work, plus your review after the first screen.

**Finished means:** looks right at 375, 768 and 1440 in both languages, all loading, empty, error and success states work, the tests pass, and it is committed.

## 6. Text edits that touch law, price or safety (need your approval)

| Where | Now | Proposed | Why |
|---|---|---|---|
| `lib/rules.ts:271` | "১৬১২১-এ ফোন করুন অথবা … পোর্টালে নিবন্ধন করুন" | "ডিএনসিআরপি পোর্টালে লিখিত অভিযোগ দিন। পরামর্শের জন্য ১৬১২১-এ ফোন করতে পারেন।" | News guide says a call alone is not a complaint |
| `dict.ts:552` (home) | "হটলাইন ১৬১২১ বা অনলাইন পোর্টাল" | "অনলাইন পোর্টালে লিখিত অভিযোগ; পরামর্শে ১৬১২১" | Same |
| `dict.ts:531` | "আপনার কেস শুধু এই কম্পিউটারেই থাকে।" | "এই লিংক যার কাছে আছে সে কেসটি দেখতে পারে। যেকোনো সময় মুছতে পারবেন।" | Current text is false when hosted |
| `dict.ts:967` | "কেস এই কম্পিউটারের স্থানীয় ডাটাবেসে থাকে" | "কেস আইনপথের সার্ভারে থাকে, আপনার বেছে নেওয়া সময় পর্যন্ত।" | Same |
| `dict.ts:706` | "তথ্য একটি এআই মডেল (Groq) দিয়ে পড়া হয়।" | Three versions: live AI, recorded AI with date, or rules only | Must match what really happened |
