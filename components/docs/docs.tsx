"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { ArrowRight, Scale, ScanText, UserRound } from "lucide-react";
import { PictureStage } from "@/components/desk/picture-stage";
import { FallingStamp } from "@/components/desk/falling-stamp";
import { LetterBody } from "@/components/letter-body";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { formatDateDisplay, toBnDigits } from "@/lib/bn-format";
import type { HomeSample } from "@/lib/home-sample";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import { claimVerdict } from "@/lib/verdict";

type Doer = "ai" | "rule" | "you";
type Measured = {
  date: string;
  vision: { textAndSide: number; messages: number; replyContext: number; screenshots: number };
  ocr: { textAndSide: number; replyContext: number };
  ai: { right: number; wrong: number; empty: number; facts: number };
  rules: { right: number };
};

const ICON = { ai: ScanText, rule: Scale, you: UserRound };

/** How the app works inside, shown on the made-up case with the AI's recorded answers. For judges and the curious. */
export function Docs({ sample, measured }: { sample: { bn: HomeSample; en: HomeSample } | null; measured: Measured }) {
  const { T, lang } = useI18n();
  const parts = [
    ...(sample ? [["path", T("From a picture to a letter", "একটা ছবি থেকে একটা চিঠি")]] : []),
    ["who", T("Who does what", "কে কোন কাজ করে")],
    ["measured", T("How well it reads", "কতটা ঠিক পড়ে")],
    ["wrong", T("When something goes wrong", "কিছু ভুল হলে")],
    ["data", T("Your data", "আপনার তথ্য")],
    ["limits", T("What it cannot do", "যা পারে না")],
    ["built", T("What it is built with", "যা দিয়ে বানানো")],
  ];
  const title = (id: string) => <h2 id={`${id}-t`} className="text-3xl leading-snug sm:text-4xl">{parts.find(([p]) => p === id)![1]}</h2>;
  const section = "scroll-mt-4 border-t border-border pt-10";

  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-x-16 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[13rem_minmax(0,1fr)] lg:px-10">
        <header className="pb-12 lg:col-start-2">
          <h1 className="text-4xl leading-tight sm:text-5xl sm:leading-[1.2]">{T("How it works inside", "ভেতরে কীভাবে কাজ করে")}</h1>
          <p className="mt-4 max-w-2xl text-xl leading-relaxed text-muted-foreground">
            {T("AI reads. Fixed rules decide. The buyer corrects and sends. So a wrong guess by the AI is seen before it can do harm.",
              "এআই পড়ে। ঠিক করে নির্দিষ্ট নিয়ম। শুধরে দেন আর পাঠান ক্রেতা নিজে। তাই এআই ভুল করলে ক্ষতি হওয়ার আগেই সেটা চোখে পড়ে।")}
          </p>
        </header>
        <nav aria-label={T("On this page", "এই পাতায়")} className="max-lg:hidden lg:col-start-1 lg:row-start-2">
          <ul className="sticky top-24 grid border-l border-border">
            {parts.map(([id, name]) => (
              <li key={id}><a href={`#${id}`} className="block rounded-r-sm py-2 pl-4 leading-snug text-muted-foreground transition-colors duration-200 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{name}</a></li>
            ))}
          </ul>
        </nav>

        <div className="grid min-w-0 gap-16 lg:col-start-2 lg:row-start-2">
          {sample && <section id="path" aria-labelledby="path-t" className={section}>{title("path")}<OneCase sample={sample[lang]} /></section>}
          <section id="who" aria-labelledby="who-t" className={section}>{title("who")}<WhoDoesWhat /></section>
          <section id="measured" aria-labelledby="measured-t" className={section}>{title("measured")}<HowWell m={measured} /></section>
          <section id="wrong" aria-labelledby="wrong-t" className={section}>{title("wrong")}<WhenWrong /></section>
          <section id="data" aria-labelledby="data-t" className={section}>{title("data")}<YourData /></section>
          <section id="limits" aria-labelledby="limits-t" className={section}>{title("limits")}<Limits /></section>
          <section id="built" aria-labelledby="built-t" className={section}>{title("built")}<BuiltWith /></section>
          <div className="flex flex-wrap gap-3 border-t border-border pt-10">
            <Button size="lg" className="h-12 px-6 text-base" nativeButton={false} render={<Link href="/demo" />}>{T("See an example", "একটি উদাহরণ দেখুন")}<ArrowRight aria-hidden /></Button>
            <Button size="lg" variant="outline" className="h-12 px-6 text-base" nativeButton={false} render={<Link href="/about" />}>{T("Laws and rules we use", "যেসব আইন ও নিয়ম ব্যবহার করি")}</Button>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function useDoer() {
  const { T } = useI18n();
  return { ai: T("AI", "এআই"), rule: T("Fixed rule", "নির্দিষ্ট নিয়ম"), you: T("You", "আপনি") };
}

/** One real run on one line: who acts at each stop, and what comes out of it. */
function OneCase({ sample }: { sample: HomeSample }) {
  const { T, bi, fmt, lang } = useI18n();
  const doer = useDoer();
  const { chats: { address: chat }, clock, letter } = sample;
  const { turns, ask, reply } = chat.chat;
  const verdict = claimVerdict(chat.context);
  const day = (d: string) => formatDateDisplay(d, lang);
  // The part of the letter that tells what happened, with the chat quoted in it.
  const happened = "## " + letter.split("\n## ")[2].trim();
  const window = clock.triggerDate && clock.dueDate ? Math.round((Date.parse(clock.dueDate) - Date.parse(clock.triggerDate)) / 86_400_000) : 0;
  const side = { L: T("Left", "বাঁয়ে"), R: T("Right", "ডানে"), T: T("Other", "অন্য") };
  const stops: { by: Doer; title: string; body: React.ReactNode }[] = [
    { by: "you", title: T("Give the chat picture", "চ্যাটের ছবি দেন"), body: <p>{T("Nothing is read before you allow it.", "আপনি অনুমতি দেওয়ার আগে কিছু পড়া হয় না।")}</p> },
    { by: "ai", title: T("Writes down every line, and where it is", "প্রতিটি লাইন লেখে, আর ছবির কোথায় আছে"), body: (
      <>
        <ul className="divide-y divide-border rounded-lg border border-border text-sm">
          {chat.lines.map((l, i) => (
            <li key={i} className="grid grid-cols-[3rem_1fr] gap-x-3 px-4 py-2.5 leading-relaxed sm:grid-cols-[3rem_1fr_auto]">
              <span className="text-muted-foreground">{side[l.side]}</span>
              <span>{l.text}</span>
              {l.box && <span className="pt-0.5 font-mono text-xs text-muted-foreground max-sm:hidden">x {Math.round(l.box[0] * 100)}% &nbsp;y {Math.round(l.box[1] * 100)}%</span>}
            </li>
          ))}
        </ul>
        <p className="mt-3">{T("It also notes the place on the picture. That is why each line can be marked, and corrected with one tap.", "ছবির কোথায় আছে, সেটাও লেখে। এই জন্যই প্রতিটি লাইনে দাগ দেওয়া যায়, আর এক চাপে ঠিক করা যায়।")}</p>
      </>
    ) },
    { by: "rule", title: T("Finds what the “yes” was answering", "“হ্যাঁ” কীসের উত্তর, খুঁজে বের করে"), body: (
      <p>{fmt(T("“{a}” came right after “{q}” So it was about the address.", "“{a}” এসেছে ঠিক এই কথার পরে: “{q}” তাই এটা ঠিকানার উত্তর।"), { a: turns[reply!].text, q: turns[ask!].text })}</p>
    ) },
    { by: "rule", title: T("Compares it with the seller’s claim", "বিক্রেতার দাবির সঙ্গে মেলায়"), body: (
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="font-serif text-xl text-foreground">{T("“The customer agreed”", "“ক্রেতা রাজি ছিলেন”")}</p>
        <SeenStamp word={bi(verdict.word)} tone={verdict.tone} />
      </div>
    ) },
    { by: "rule", title: T("Picks the next step and counts the days", "পরের ধাপ ঠিক করে, দিন গোনে"), body: (
      <>
        <p className="font-serif text-xl leading-snug text-foreground">{bi(chat.action)}</p>
        {window > 0 && <p className="mt-2">{fmt(T("Arrived on {from}. {n} days to return it. Last day: {to}.", "হাতে এসেছে {from}। ফেরতের সময় {n} দিন। শেষ দিন {to}।"), { from: day(clock.triggerDate!), n: window, to: day(clock.dueDate!) })}</p>}
      </>
    ) },
    { by: "you", title: T("Read the letter, change it, send it", "চিঠি পড়েন, বদলান, নিজে পাঠান"), body: (
      <div className="grid gap-3 rounded-lg border border-border bg-[#fdfcf8] px-5 py-4 text-sm leading-relaxed text-[#20242b]"><LetterBody text={happened} /></div>
    ) },
  ];
  return (
    <>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        {fmt(T("The case is made up. The AI’s answers are real, recorded on {d}. Everything else is worked out by the app right now.", "কেসটা বানানো। এআইয়ের উত্তরগুলো আসল, {d} তারিখে রেকর্ড করা। বাকি সব অ্যাপ এখনই হিসাব করেছে।"), { d: day(sample.recorded) })}
      </p>
      <div className="mt-9 grid gap-x-10 gap-y-10 md:grid-cols-[17rem_minmax(0,1fr)]">
        <div className="md:sticky md:top-24 md:self-start">
          <PictureStage url={chat.url} alt={T("The made-up chat, with the AI’s reading marked on it", "বানানো চ্যাট, তার গায়ে এআইয়ের পড়া দাগ দেওয়া")} lines={chat.lines} thread={chat.thread} className="h-[27rem]" />
        </div>
        <ol>
          {stops.map((s, i) => {
            const Icon = ICON[s.by];
            return (
              <li key={i} className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-5 pb-10 last:pb-0">
                {i < stops.length - 1 && <span aria-hidden className="absolute top-10 bottom-0 left-[1.1875rem] w-0.5 bg-border" />}
                <span aria-hidden className={cn("grid size-10 place-items-center rounded-full border-2", s.by === "ai" ? "border-reader bg-reader text-white" : s.by === "rule" ? "border-foreground/50" : "border-dashed border-foreground/40")}><Icon className="size-[1.125rem]" /></span>
                <div className="min-w-0">
                  <p className={cn("text-sm font-medium", s.by === "ai" ? "text-primary" : "text-muted-foreground")}>{doer[s.by]}</p>
                  <h3 className="mt-0.5 text-xl leading-snug">{s.title}</h3>
                  <div className="mt-3 leading-relaxed text-muted-foreground">{s.body}</div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}

/** Falls when it is looked at, and never makes the page wider while it does. */
function SeenStamp(props: React.ComponentProps<typeof FallingStamp>) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, amount: 1 });
  return <div ref={box} className="min-h-12 overflow-x-clip pr-2">{seen && <FallingStamp {...props} />}</div>;
}

function WhoDoesWhat() {
  const { T } = useI18n();
  const doer = useDoer();
  const jobs: [string, Doer[], string, string][] = [
    [T("Reading a picture", "ছবি পড়া"), ["ai"], "qwen3.8-27b", T("Every line is marked on your picture. You can correct each one.", "প্রতিটি লাইনে আপনার ছবির গায়ে দাগ থাকে। সব ঠিক করা যায়।")],
    [T("Writing down your voice", "মুখের কথা লেখা"), ["ai"], "whisper-large-v3", T("You see the text first and can change it.", "লেখাটা আগে আপনি দেখেন, বদলাতেও পারেন।")],
    [T("Finding names, dates and the shop", "নাম, তারিখ, দোকান খোঁজা"), ["rule", "ai"], "gpt-oss-120b", T("The AI must quote the exact words. If the quote is not in your text, the answer is thrown away.", "এআইকে হুবহু উদ্ধৃতি দিতে হয়। উদ্ধৃতিটা আপনার লেখায় না থাকলে উত্তরটা বাদ।")],
    [T("Risks in the shop’s terms", "দোকানের শর্তে ঝুঁকি"), ["rule", "ai"], "gpt-oss-120b", T("Two quotes must fit: one from the terms, one from the law. Then a second check starts from zero.", "দুটো উদ্ধৃতি মিলতে হয়: একটা শর্ত থেকে, একটা আইন থেকে। তারপর শুরু থেকে আরেকবার যাচাই।")],
    [T("What the seller’s new message means", "বিক্রেতার নতুন উত্তরের মানে"), ["rule", "ai"], "gpt-oss-120b", T("Rules try first. If the AI helps, it shows the words it went by.", "আগে নিয়ম চেষ্টা করে। এআই লাগলে সে কোন শব্দ দেখে বুঝেছে, সেটা দেখায়।")],
    [T("What your “yes” was answering", "“হ্যাঁ” কীসের উত্তর"), ["rule"], "", T("If the chat is not clear, you are asked.", "চ্যাট পরিষ্কার না হলে আপনাকে জিজ্ঞেস করে।")],
    [T("The next step and the last day", "পরের ধাপ আর শেষ দিন"), ["rule"], "", T("The source is beside it. Days are only counted from a date you agreed to.", "পাশে উৎস থাকে। আপনি ঠিক বলেছেন, শুধু এমন তারিখ থেকেই দিন গোনে।")],
    [T("Writing the letters", "চিঠি লেখা"), ["rule"], "", T("Only what you gave goes in. You read it before you send it.", "শুধু আপনার দেওয়া তথ্যই বসে। পাঠানোর আগে আপনি পড়েন।")],
  ];
  return (
    <ul className="mt-6 divide-y divide-border">
      {jobs.map(([job, by, model, check]) => (
        <li key={job} className="grid gap-x-10 gap-y-2 py-5 sm:grid-cols-[1fr_1.35fr]">
          <div>
            <h3 className="text-lg leading-snug">{job}</h3>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {by.map((k) => { const Icon = ICON[k]; return <span key={k} className={cn("inline-flex items-center gap-1.5", k === "ai" && "font-medium text-primary")}><Icon aria-hidden className="size-4" />{doer[k]}</span>; })}
              {model && <span className="font-mono text-xs">{model}</span>}
            </p>
          </div>
          <p className="leading-relaxed text-muted-foreground">{check}</p>
        </li>
      ))}
    </ul>
  );
}

/** Six counts from the first test. Two bars a row on one scale, the total stands in the row's name. */
function HowWell({ m }: { m: Measured }) {
  const { T, fmt, lang } = useI18n();
  const still = useReducedMotion();
  const n = (x: number) => (lang === "bn" ? toBnDigits(x) : String(x));
  const rows = [
    { name: T("Chat messages, with the right speaker", "চ্যাটের বার্তা, আর কে বলেছে"), of: m.vision.messages, ai: m.vision.textAndSide, without: m.ocr.textAndSide },
    { name: T("What the “yes” was answering", "“হ্যাঁ” কীসের উত্তর ছিল"), of: m.vision.screenshots, ai: m.vision.replyContext, without: m.ocr.replyContext },
    { name: T("Facts found in a written story", "লেখা থেকে তথ্য বের করা"), of: m.ai.facts, ai: m.ai.right, without: m.rules.right },
  ];
  const kinds = [[T("With AI", "এআই দিয়ে"), "bg-primary"], [T("Without AI", "এআই ছাড়া"), "bg-muted-foreground"]] as const;
  return (
    <>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        {fmt(T("Measured on {d}, on {s} made-up chat pictures and 12 made-up stories.", "{d} তারিখে মাপা, {s}টা বানানো চ্যাটের ছবি আর ১২টা বানানো লেখায়।"), { d: formatDateDisplay(m.date, lang), s: m.vision.screenshots })}
      </p>
      <figure className="mt-8">
        <figcaption className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {kinds.map(([name, fill]) => <span key={name} className="inline-flex items-center gap-2"><span aria-hidden className={cn("size-3 rounded-[3px]", fill)} />{name}</span>)}
        </figcaption>
        <ul className="mt-5 grid gap-7">
          {rows.map((r) => (
            <li key={r.name} className="grid gap-x-10 gap-y-3 sm:grid-cols-[1fr_1.35fr] sm:items-center">
              <p className="leading-snug">{r.name} <span className="block text-sm text-muted-foreground">{fmt(T("out of {n}", "মোট {n}টি"), { n: r.of })}</span></p>
              <div className="grid gap-0.5">
                {[r.ai, r.without].map((value, i) => (
                  <div key={i} role="img" aria-label={`${kinds[i][0]}: ${n(value)} / ${n(r.of)}`} className="grid grid-cols-[1fr_2rem] items-center gap-3">
                    <span className="block h-3.5 rounded-r-[4px] bg-muted">
                      <motion.span className={cn("block h-full origin-left rounded-r-[4px]", kinds[i][1])} style={{ width: `${(value / r.of) * 100}%` }} initial={still ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, amount: 1 }} transition={{ duration: 0.5, ease: "easeOut", delay: i * 0.12 }} />
                    </span>
                    <span className={cn("text-right", i ? "text-muted-foreground" : "font-semibold")}>{n(value)}</span>
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </figure>
      <p className="mt-8 max-w-2xl leading-relaxed">
        {fmt(T("In the stories it put in {w} wrong facts. What it did not find, it left empty, and the app asks you.", "লেখা থেকে ভুল তথ্য বসিয়েছে {w}টি। যেটা পায়নি, ফাঁকা রেখেছে, আর অ্যাপ সেটা আপনাকে জিজ্ঞেস করে।"), { w: m.ai.wrong })}
      </p>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
        {T("This is a small first test on clean, made-up pictures. The reading instructions have changed since then and were not measured again. Real phone pictures may do worse.",
          "এটা ছোট, প্রথম পরীক্ষা, আর ছবিগুলো পরিষ্কার ও বানানো। এরপর এআইকে দেওয়া পড়ার নির্দেশ বদলেছে, নতুন করে মাপা হয়নি। আসল ফোনের ছবিতে ফল এর চেয়ে খারাপ হতে পারে।")}
      </p>
    </>
  );
}

function Pairs({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="mt-6 divide-y divide-border">
      {rows.map(([a, b]) => (
        <div key={a} className="grid gap-x-10 gap-y-1 py-5 sm:grid-cols-[1fr_1.35fr]">
          <dt className="text-lg leading-snug">{a}</dt>
          <dd className="leading-relaxed text-muted-foreground">{b}</dd>
        </div>
      ))}
    </dl>
  );
}

function WhenWrong() {
  const { T } = useI18n();
  return <Pairs rows={[
    [T("The AI’s limit is used up, or there is no internet", "এআইয়ের সীমা শেষ, বা ইন্টারনেট নেই"), T("The picture is kept. A plain text reader tries. If that fails too, you type what it says.", "ছবিটা থেকে যায়। সাধারণ একটা পাঠক চেষ্টা করে। সেটাও না পারলে ছবিতে যা আছে, আপনি লিখে দেন।")],
    [T("The chat is not clear", "চ্যাট পরিষ্কার নয়"), T("It does not guess. It asks you what the “yes” was about.", "ধরে নেয় না। “হ্যাঁ” কীসের ছিল, আপনাকে জিজ্ঞেস করে।")],
    [T("Two papers show two dates", "দুই কাগজে দুই তারিখ"), T("You see both and pick one. No days are counted before that.", "দুটোই দেখায়, আপনি একটা বাছেন। তার আগে দিন গোনে না।")],
    [T("A picture tells the AI what to do", "ছবির ভেতরে এআইকে নির্দেশ দেওয়া"), T("A line that looks like an order to the AI is left out of the case. The AI is told to treat everything as evidence only.", "এআইকে দেওয়া নির্দেশের মতো লাইন কেস থেকে বাদ যায়। এআইকে বলা আছে, সব লেখাই শুধু প্রমাণ।")],
    [T("A quote is not in the law", "উদ্ধৃতি আইনে নেই"), T("The risk is not called proven. It says it needs a review.", "ঝুঁকিটাকে প্রমাণিত বলা হয় না। লেখা থাকে, যাচাই দরকার।")],
    [T("The seller may be right", "বিক্রেতাই ঠিক হতে পারে"), T("Then it says so, and the advice changes.", "সেটাও বলে, আর পরামর্শ বদলে যায়।")],
  ]} />;
}

function YourData() {
  const { T } = useI18n();
  return <Pairs rows={[
    [T("What “Solve with AI” sends", "“এআই দিয়ে সমাধান” কী পাঠায়"), T("Only after a second yes: your story, the facts, the text of your files, your letters and your messages go to Google Gemini, abroad. Pictures do not. Phone numbers and emails are hidden first.", "আরেকবার হ্যাঁ বললে তবেই: ঘটনা, তথ্য, ফাইলের লেখা, চিঠি আর আপনার বার্তা দেশের বাইরে গুগলের Gemini-তে যায়। ছবি যায় না। ফোন নম্বর আর ইমেইল আগে ঢেকে দিই।")],
    [T("What goes to the AI", "এআইয়ের কাছে কী যায়"), T("Only if you say yes: pictures, text and voice go to a company abroad, Groq, for reading. Phone numbers and emails in text are hidden first. Inside a picture we cannot hide them.", "শুধু আপনি হ্যাঁ বললে: পড়ার জন্য ছবি, লেখা আর কণ্ঠ বিদেশি কোম্পানি Groq-এ যায়। লেখার ফোন নম্বর আর ইমেইল আগে ঢেকে দেওয়া হয়। ছবির ভেতরেরটা ঢাকা যায় না।")],
    [T("Where the case is kept", "কেস কোথায় থাকে"), T("On AinPath’s server, for 1, 7 or 30 days. You choose. Then it is deleted.", "আইনপথের সার্ভারে, ১, ৭ বা ৩০ দিন। কত দিন, আপনি ঠিক করেন। তারপর মুছে যায়।")],
    [T("Who can see it", "কে দেখতে পারে"), T("Anyone who has the link of the case. There is no account, so keep the link to yourself.", "কেসের লিংক যার কাছে আছে। কোনো অ্যাকাউন্ট নেই, তাই লিংকটা নিজের কাছে রাখুন।")],
    [T("Deleting it", "মুছে ফেলা"), T("One button, at any time. The pictures go with it.", "এক বোতামে, যেকোনো সময়। ছবিগুলোও সঙ্গে মুছে যায়।")],
  ]} />;
}

function Limits() {
  const { T } = useI18n();
  return (
    <ul className="mt-6 max-w-2xl list-disc space-y-3 pl-5 text-lg leading-relaxed marker:text-warn">
      <li>{T("It only knows one problem: a wrong item from an online order. The full path is there for Daraz and for Facebook pages.", "শুধু একটা সমস্যা জানে: অনলাইনে অর্ডার করে ভুল পণ্য পাওয়া। পুরো পথ আছে দারাজ আর ফেসবুক পেজের জন্য।")}</li>
      <li>{T("It is not a lawyer, and no lawyer has reviewed it yet.", "এটা আইনজীবী নয়, আর কোনো আইনজীবী এখনো যাচাই করেননি।")}</li>
      <li>{T("It cannot promise that the money comes back.", "টাকা ফেরত আসবেই, এমন কথা দিতে পারে না।")}</li>
      <li>{T("It was not tested on blurry photos or handwriting.", "ঝাপসা ছবি বা হাতের লেখায় পরীক্ষা করা হয়নি।")}</li>
      <li>{T("Some laws are in our own words. The list of sources says which.", "কিছু আইন আমাদের ভাষায় লেখা। কোনগুলো, উৎসের তালিকায় বলা আছে।")}</li>
    </ul>
  );
}

function BuiltWith() {
  const { T } = useI18n();
  return <Pairs rows={[
    [T("App", "অ্যাপ"), "Next.js 16, React 19, TypeScript, Tailwind CSS, Motion"],
    [T("AI, through Groq", "এআই, Groq-এর মাধ্যমে"), T("qwen3.8-27b for pictures, gpt-oss-120b for text, whisper-large-v3 for voice", "ছবির জন্য qwen3.8-27b, লেখার জন্য gpt-oss-120b, কণ্ঠের জন্য whisper-large-v3")],
    [T("Solve with AI", "এআই দিয়ে সমাধান"), T("Google Gemini (gemini-3.5-flash-lite)", "গুগলের Gemini (gemini-3.5-flash-lite)")],
    [T("Reading without AI", "এআই ছাড়া পড়া"), "Tesseract, pdf.js"],
    [T("Storage", "ডেটা রাখা"), T("Postgres on the server, or one SQLite file on a laptop", "সার্ভারে Postgres, বা ল্যাপটপে একটা SQLite ফাইল")],
    [T("Printed report", "ছাপানোর রিপোর্ট"), "PDFKit"],
  ]} />;
}
