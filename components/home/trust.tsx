"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { toBnDigits } from "@/lib/bn-format";
import { useI18n } from "@/lib/i18n/context";

export interface Measured { right: number; messages: number; screenshots: number }

/** Who does what, in one sentence, and how far each part can be trusted. */
export function Trust({ measured }: { measured: Measured }) {
  const { T, lang, fmt } = useI18n();
  const n = (x: number) => (lang === "bn" ? toBnDigits(x) : x);
  const parts = [
    [T("AI reads.", "এআই পড়ে।"), fmt(T(
      "In our first test, on {s} made-up chat pictures, it got {r} of {m} messages right, with the right speaker. It can be wrong, so it always shows you what it read.",
      "প্রথম পরীক্ষায় {s}টি বানানো চ্যাটের ছবির {m}টি বার্তার {r}টি ঠিক পড়েছে, কে বলেছে সেটাসহ। ভুল হতে পারে, তাই যা পড়েছে সব সময় আপনাকে দেখায়।"
    ), { s: n(measured.screenshots), r: n(measured.right), m: n(measured.messages) })],
    [T("Rules decide.", "ঠিক করে নিয়ম।"), T(
      "The next step and the last day come from the law and the shop’s own rules, not from the AI. Each one shows its source and the day we checked it.",
      "পরের ধাপ আর শেষ দিন আসে আইন আর দোকানের নিয়ম থেকে, এআই থেকে নয়। প্রতিটির সূত্র আর কবে দেখেছি, লেখা থাকে।"
    )],
    [T("You send.", "পাঠান আপনি।"), T(
      "AinPath sends nothing to anyone. Your case deletes itself after a few days, or at once if you say so.",
      "আইনপথ কাউকে কিছু পাঠায় না। কয়েক দিন পর কেস নিজে থেকেই মুছে যায়, চাইলে সঙ্গে সঙ্গেও মুছতে পারেন।"
    )],
  ];
  return (
    <section aria-label={T("Can I trust it?", "ভরসা করা যায়?")} className="bg-card/40">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
        <dl className="divide-y divide-border">
          {parts.map(([who, what]) => (
            <div key={who} className="grid gap-x-16 gap-y-2 py-7 first:pt-0 sm:py-9 lg:grid-cols-[1fr_1.7fr] lg:items-baseline">
              <dt className="font-serif text-3xl leading-tight sm:text-[2.6rem]">{who}</dt>
              <dd className="max-w-2xl text-lg leading-relaxed text-muted-foreground">{what}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-t border-border pt-7">
          <p className="max-w-2xl text-muted-foreground">{T("This is information, not a lawyer’s advice. We are not connected to any shop or government office.", "এটি তথ্য, আইনজীবীর পরামর্শ নয়। কোনো দোকান বা সরকারি দপ্তরের সঙ্গে আমাদের সম্পর্ক নেই।")}</p>
          <Link href="/about" className="inline-flex min-h-11 items-center gap-2 rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{T("See every source", "সব সূত্র দেখুন")}<ArrowRight aria-hidden className="size-4" /></Link>
        </div>
      </div>
    </section>
  );
}
