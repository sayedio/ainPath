"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { toBnDigits } from "@/lib/bn-format";
import { useI18n } from "@/lib/i18n/context";

/** Three steps on one line. The line is drawn as the reader moves down it. */
export function ThreeSteps() {
  const { T, lang } = useI18n();
  const still = useReducedMotion();
  const list = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: list, offset: ["start 0.75", "end 0.6"] });
  const drawn = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const steps = [
    [T("Give the pictures", "ছবি দিন"), T("Order, parcel, chat. Whatever is in your phone. No picture? Say it in your own words.", "অর্ডার, পার্সেল, চ্যাট: ফোনে যা আছে। ছবি না থাকলে নিজের মুখে বলুন।")],
    [T("See if we understood", "ঠিক বুঝেছি কি না দেখুন"), T("Every line the AI read is marked on your picture. Something wrong? Tap it and correct it.", "এআই যা পড়েছে, আপনার ছবির গায়েই দাগ দেওয়া থাকে। ভুল হলে চাপ দিয়ে ঠিক করুন।")],
    [T("Copy and send", "কপি করে পাঠান"), T("One thing to do now, with the words already written. You send it yourself.", "এখন করার মতো একটা কাজ, লেখাটাও তৈরি। পাঠাবেন আপনি নিজে।")],
  ];
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-16 border-b border-border/50">
      <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1fr_1.7fr] lg:px-10">
        <h2 id="how-title" className="text-3xl leading-tight sm:text-[2.6rem] sm:leading-[1.25] lg:sticky lg:top-28 lg:self-start">{T("Three steps. No account.", "তিনটা ধাপ। কোনো অ্যাকাউন্ট লাগে না।")}</h2>
        <ol ref={list} className="relative">
          <span aria-hidden className="absolute top-3 bottom-10 left-[1.1875rem] w-0.5 bg-border" />
          <motion.span aria-hidden className="absolute top-3 bottom-10 left-[1.1875rem] w-0.5 origin-top bg-reader" style={{ scaleY: still ? 1 : drawn }} />
          {steps.map(([title, text], i) => (
            <li key={i} className="relative grid grid-cols-[2.5rem_1fr] last:before:absolute last:before:top-10 last:before:bottom-0 last:before:left-0 last:before:w-10 last:before:bg-background gap-x-5 pb-12 last:pb-0 sm:gap-x-8 sm:pb-16">
              <span aria-hidden className="z-10 grid size-10 place-items-center rounded-full bg-reader font-serif text-lg text-white ring-8 ring-background">{lang === "bn" ? toBnDigits(i + 1) : i + 1}</span>
              <div>
                <h3 className="text-2xl leading-snug sm:text-3xl">{title}</h3>
                <p className="mt-2 max-w-xl text-lg leading-relaxed text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
