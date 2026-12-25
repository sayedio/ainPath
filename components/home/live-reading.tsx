"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useInView, useReducedMotion } from "motion/react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { FallingStamp } from "@/components/desk/falling-stamp";
import { PictureStage } from "@/components/desk/picture-stage";
import { Button } from "@/components/ui/button";
import { formatDateDisplay } from "@/lib/bn-format";
import type { HomeQuestion, HomeSample } from "@/lib/home-sample";
import { useI18n } from "@/lib/i18n/context";
import type { Bi } from "@/lib/types";
import { cn } from "@/lib/utils";
import { claimVerdict } from "@/lib/verdict";

/** The AI's recorded reading of a chat picture, played line by line. Changing the question changes the advice. */
export function LiveReading({ sample }: { sample: HomeSample }) {
  const { T, bi, lang, fmt } = useI18n();
  const still = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, { once: true, amount: 0.3 });
  const [which, setWhich] = useState<HomeQuestion>("address");
  const [shown, setShown] = useState(0);
  const [was, setWas] = useState<Bi>();
  const now = sample.chats[which];
  const total = now.lines.length;
  const done = shown >= total;
  const verdict = claimVerdict(now.context);

  useEffect(() => {
    if (!near || done) return;
    const timer = setTimeout(() => setShown((n) => (still ? total : n + 1)), still ? 0 : shown ? 240 : 400);
    return () => clearTimeout(timer);
  }, [near, done, shown, still, total]);

  const ask = (next: HomeQuestion) => {
    if (next !== which) setWas(now.action);
    setWhich(next);
    setShown(0);
  };
  const question = (q: HomeQuestion) => sample.chats[q].chat.turns[sample.chats[q].chat.ask!].text;

  return (
    <section id="live" aria-labelledby="live-title" className="scroll-mt-16 border-b border-border/50 bg-card/40">
      <div ref={box} className="mx-auto grid max-w-6xl gap-x-16 gap-y-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:px-10">
        <div className="max-lg:order-2">
          <PictureStage
            key={now.url} url={now.url} alt={T("A chat screenshot, made up for this example", "চ্যাটের স্ক্রিনশট, উদাহরণের জন্য বানানো")}
            lines={now.lines.slice(0, shown)} reading={!done} thread={done ? now.thread : null} later={!near}
            className="h-[26rem] sm:h-[34rem]"
          />
          <p className="mt-3 text-sm text-muted-foreground">
            {fmt(T("A made-up chat. The AI’s reading is real, recorded on {d}.", "চ্যাটটা বানানো। এআইয়ের পড়াটা আসল, {d} তারিখে রেকর্ড করা।"), { d: formatDateDisplay(sample.recorded, lang) })}
          </p>
        </div>

        <div className="max-lg:contents">
          <div className="max-lg:order-1">
            <h2 id="live-title" className="text-3xl leading-tight sm:text-[2.6rem] sm:leading-[1.25]">{T("They say you agreed. Did you?", "ওরা বলছে, আপনি রাজি ছিলেন। সত্যি কি?")}</h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted-foreground">
              {T("AI reads the chat picture and finds what your “yes” was answering. Change their question and see.", "এআই চ্যাটের ছবি পড়ে খুঁজে বের করে, আপনার “হ্যাঁ” ঠিক কীসের উত্তর ছিল। ওদের প্রশ্নটা বদলে দেখুন।")}
            </p>
            <div role="group" aria-label={T("What did the seller ask?", "বিক্রেতা কী জিজ্ঞেস করেছিল?")} className="mt-7 grid gap-2.5">
              {(["address", "substitution"] as const).map((q) => (
                <button
                  key={q} type="button" aria-pressed={which === q} onClick={() => ask(q)}
                  className={cn(
                    "flex min-h-14 items-center gap-4 rounded-xl border-2 px-4 py-3 text-left leading-snug transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:px-5",
                    which === q ? "border-reader bg-reader/10" : "border-border hover:border-foreground/30",
                  )}
                >
                  <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", which === q ? "border-reader" : "border-foreground/30")}>
                    {which === q && <span className="size-2.5 rounded-full bg-reader" />}
                  </span>
                  {question(q)}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-[19rem] max-lg:order-3 lg:mt-9" aria-live="polite">
            {!done ? (
              <div>
                <p className="font-medium text-primary">{T("Reading the picture", "ছবিটা পড়ছে")}</p>
                <motion.p key={shown} className="mt-2 text-lg leading-relaxed text-muted-foreground" initial={still ? false : { opacity: 0.2 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
                  {now.lines[Math.max(0, shown - 1)].text}
                </motion.p>
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border pb-5">
                  <p><span className="block text-sm text-muted-foreground">{T("Seller’s claim", "বিক্রেতার দাবি")}</span><span className="font-serif text-xl">{T("“The customer agreed”", "“ক্রেতা রাজি ছিলেন”")}</span></p>
                  <FallingStamp key={which} word={bi(verdict.word)} tone={verdict.tone} delay={0.7} />
                </div>
                <p className="mt-5 leading-relaxed">{bi(verdict.why)}</p>
                <p className="mt-6 text-sm font-medium text-primary">{T("So do this now", "তাই এখন এটা করুন")}</p>
                {was && was[lang] !== now.action[lang] && <p className="mt-1.5 font-serif text-lg leading-snug text-muted-foreground line-through decoration-risk decoration-2">{bi(was)}</p>}
                <motion.p key={now.action[lang]} className="mt-1.5 font-serif text-2xl leading-snug" initial={still ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, delay: still ? 0 : 0.95 }}>{bi(now.action)}</motion.p>
                <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <Button size="lg" className="h-12 px-6 text-base" nativeButton={false} render={<Link href="/demo?own=1" />}>{T("Try it with my chat", "আমার চ্যাট দিয়ে দেখি")}<ArrowRight aria-hidden /></Button>
                  <Button type="button" variant="ghost" className="h-12 px-4" onClick={() => setShown(0)}><RotateCcw aria-hidden />{T("Play again", "আবার দেখুন")}</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
