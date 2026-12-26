# AinPath (আইনপথ)

You ordered one thing. Something else showed up. The return got rejected. The chat says one story, the order says another, and the clock on filing a complaint is already running.

It is common. Bangladesh's consumer directorate received 52,459 complaints in the last fiscal year, and about 61% were about online shopping ([Independent Television, 22 Oct 2026](https://www.itvbd.com/economy/276865/)).

AinPath is a Bangla/English web app for that mess. You say what happened and add the screenshots you already have. AI reads them in front of you and marks every line on your own picture. Then fixed rules work out what your "yes" was really answering, what to do first, and how many days are left. You leave with one next step and a letter ready to copy.

It does not send anything for you. It is not a lawyer.

## Try it in two minutes

You need Node.js 22.13 or newer.

```bash
npm ci
npm run build
npm run demo      # keeps everything in ./demo.sqlite on this computer
```

Open [localhost:3000](http://localhost:3000).

1. On the home page, press **একটি উদাহরণ দেখুন** (See an example) and open the Daraz sample. It is made up, and it needs no internet and no AI key: the AI's real answers to these pictures were recorded, and the app shows the date they were recorded on.
2. **কী হয়েছে** (What happened): see what the AI read, marked on each picture. Tap any line to correct it.
3. **কী করবেন** (What to do): one action first, then why, with the chat line that proves it. Press **প্রশ্ন বদলে দেখুন** and the same "yes" answers another question. The verdict and the advice change with it, and if the seller may be right, it says so.
4. **ওরা উত্তর দিয়েছে?** (They replied?): type `ferot nibo na`. It explains the message and writes an answer.
5. **চিঠি ও কাগজ** (Letters and papers): read, change and copy the letters, or make the PDF.
6. **এআই দিয়ে সমাধান** (Solve with AI): the big button on every page of the case, on the home page and in the menu. It shows one step at a time, with the words to send. Tell it what happened then: paste their answer and the AI says what it means, or tap "They did not answer". The path changes only after you say yes. If nobody fixes it, the last page has every paper in one ZIP, the official complaint website and what to press there. You submit it yourself. Only reading a reply and answering a question need `GEMINI_API_KEY` and internet.

With `GROQ_API_KEY` set, start your own case with your own screenshots or your voice.

## What the AI does, and what it does not

| Job | Who | How a mistake is caught |
| --- | --- | --- |
| Reading screenshots | AI (`qwen3.8-27b`) | Every line is marked on your picture and can be corrected |
| Writing down your voice | AI (`whisper-large-v3`) | You see the text before it is used |
| Finding names, dates, the shop | Rules, then AI (`gpt-oss-120b`) | The AI must quote your exact words, or its answer is dropped |
| Risks in the shop's terms | Rules, then AI | The quote must be on the page and the law must be in our list. A second check starts from zero |
| The seller's new message | Rules, then AI | It shows the words it went by |
| Reading their answer in "Solve with AI" | AI (Google Gemini) | It must quote your words before it suggests a change, and you confirm it. An answer with a law section, date, hotline or link we did not give it is thrown away |
| What your "yes" answered | Rules | If the chat is unclear, it asks you |
| Next step, last day, letters | Rules and fixed templates | Days are only counted from a date you confirmed |

The page **ডকস** (`/docs`) shows one case going through all of this.

## How well it reads

First test, 25 December 2026, on 12 made-up chat pictures and 12 made-up stories:

| | With AI | Without AI |
| --- | --- | --- |
| Chat messages, with the right speaker | 39 of 44 | 0 of 44 |
| What the "yes" was answering | 11 of 12 | 2 of 12 |
| Facts found in a written story | 32 of 35 | 24 of 35 |

It put in no wrong facts; what it missed stayed empty. This is a small test on clean, synthetic data. The reading instructions have changed since and were not measured again. The cases are in `eval/`.

## AI disclosure

- The app sends pictures, text and voice to Groq only after the user agrees. Phone numbers, emails and transaction ids in text are masked first. Inside a picture they cannot be.
- "Solve with AI" uses Google Gemini and asks for its own permission first. It sends the story, facts, file text, letters and chat messages, never the pictures.
- Recorded answers (`fixtures/saved-ai.json`) are used only for the two samples and are always labelled with their date.
- All sample shops, people and orders are fictional. The product pictures are drawings made by `scripts/make-screens.mjs` and `scripts/make-samples.mjs`.
- Parts of this code were written with an AI coding assistant (Claude Code) and checked with the tests below.

## Settings

Copy `.env.example` to `.env.local`. Nothing is required for a laptop demo.

| Setting | What it does |
| --- | --- |
| `AINPATH_SQLITE_PATH` | Keep cases in this file. `npm run demo` sets it for you |
| `DATABASE_URL` or `DATABASE_URL_POOLED` | Keep cases in Neon Postgres. Tables are created on first use |
| `GROQ_API_KEY` | Turns on live AI |
| `GROQ_MODEL`, `GROQ_VISION_MODEL` | Other models for text and pictures |
| `GEMINI_API_KEY` | Turns on the AI in "Solve with AI" |
| `GEMINI_MODEL` | Another Gemini model for "Solve with AI". Default: `gemini-3.5-flash-lite` |
| `AINPATH_LOCAL_MODEL` | Use an Ollama model on this computer for text (port 11434) |
| `AINPATH_SAVED_AI=0` | Do not use the recorded answers for the samples |
| `TESSERACT_LANG_PATH` | Folder with `ben.traineddata.gz` and `eng.traineddata.gz`, to read pictures without internet |
| `MAX_UPLOAD_MB`, `MAX_PDF_PAGES`, `MAX_FILES` | Defaults: 8 MB, 12 pages, 10 files a case |
| `CRON_SECRET` | Turns on `GET /api/maintenance/retention`, which clears expired cases (`Authorization: Bearer <secret>`) |

Groq's free plan reads only about three pictures an hour once the daily allowance is used up. When that happens the app says so, keeps the picture, and lets you type what it says.

## Checks

```bash
npm test          # rules, dates, routes, reading, law texts
npm run build
npm run e2e       # needs the build and Google Chrome; uses its own database and a stand-in for the AI
npm run lint
```

`scripts/eval.mjs` repeats the reading test. It uses real AI quota, so it only runs when you give it the address of a server.

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Motion, Groq, Tesseract, pdf.js, PDFKit, Neon Postgres or SQLite. The laws and rules are kept in `corpus/` with their links and the day they were checked. They are not fetched live.

## What it cannot do

- It knows one problem: a wrong item from an online order. The full path is there for Daraz and for Facebook pages.
- No lawyer has reviewed it. Most of the laws are in our own words and marked so. Compare them with the original.
- It cannot promise that the money comes back.
- There are no accounts. Anyone with the link of a case can open it, until it is deleted or runs out after 1, 7 or 30 days.

No partnership with any marketplace or authority is claimed.
