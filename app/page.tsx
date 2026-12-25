"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Camera, MessageCircle, Signpost } from "lucide-react";
import { Hero } from "@/components/hero";
import { OutputPreviews } from "@/components/output-previews";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Stamp } from "@/components/stamp";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";

const wrap = "mx-auto max-w-6xl px-5 sm:px-8 lg:px-10";
const h2 = "max-w-3xl font-serif text-3xl leading-snug tracking-tight text-balance sm:text-4xl";

export default function HomePage() {
  const { T, fmt } = useI18n();
  const still = useReducedMotion();
  const steps = [
    { icon: MessageCircle, t: T("Tell what happened", "ঘটনা বলুন"), d: T("Answer easy questions, one at a time. You can skip what you do not know.", "একটা একটা করে সহজ প্রশ্নের উত্তর দিন। না জানলে বাদ দিন।") },
    { icon: Camera, t: T("Add proof", "প্রমাণ দিন"), d: T("Screenshots of the order, the chat and the payment from your phone.", "ফোন থেকে অর্ডার, চ্যাট আর টাকা দেওয়ার স্ক্রিনশট।") },
    { icon: Signpost, t: T("Get your way forward", "সমাধানের পথ নিন"), d: T("What to do first, what to send, and what to do if it does not work.", "আগে কী করবেন, কী পাঠাবেন, আর কাজ না হলে কী করবেন।") },
  ];
  const messy = [
    { t: T("“You said yes!”", "“আপনি তো হ্যাঁ বলেছেন!”"), c: "-rotate-3" },
    { t: T("Return rejected", "রিটার্ন বাতিল"), c: "ml-10 rotate-2" },
    { t: T("Which screenshot do I need?", "কোন স্ক্রিনশট লাগবে?"), c: "-ml-1 rotate-1" },
    { t: T("Where do I complain?", "কোথায় অভিযোগ করব?"), c: "ml-14 -rotate-2" },
  ];
  const clear = [
    T("One thing to do today", "আজ করার মতো একটা কাজ"),
    T("Your proof in order, and what is missing", "প্রমাণ সাজানো, কী বাকি তা-ও জানা"),
    T("A message and a complaint, ready to send", "পাঠানোর মতো বার্তা ও অভিযোগ"),
    T("The next place to go if it fails", "কাজ না হলে এরপর কোথায় যাবেন"),
  ];
  const trust = [
    { t: T("Where the information comes from", "তথ্য কোথা থেকে আসে"), d: T("From your own screenshots, the consumer law of 2009 and published return rules. Each source is listed.", "আপনার স্ক্রিনশট, ২০০৯ সালের ভোক্তা আইন আর প্রকাশিত রিটার্নের নিয়ম থেকে। প্রতিটি উৎস লেখা আছে।"), href: "/about", l: T("See the sources", "উৎসগুলো দেখুন") },
    { t: T("What happens to your data", "আপনার তথ্যের কী হয়"), d: T("You choose how long we keep it: 1, 7 or 30 days. You can delete it any time. We send nothing to the seller or anyone else for you.", "কত দিন রাখব আপনি ঠিক করবেন: ১, ৭ বা ৩০ দিন। যখন খুশি মুছতে পারবেন। আপনার হয়ে বিক্রেতা বা কাউকে কিছু পাঠাই না।") },
    { t: T("What we are not", "আমরা যা নই"), d: T("This is information, not a lawyer's advice. We never promise that you will win. If the seller may be right, we say so.", "এটি তথ্য, আইনজীবীর পরামর্শ নয়। জেতার কথা দিই না। বিক্রেতা ঠিক হতে পারে মনে হলে সেটাও বলি।") },
  ];

  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader home />
      <main className="flex-1">
        <Hero />

        <section id="how" className="scroll-mt-16 border-b border-border/50 bg-card/50">
          <div className={`${wrap} py-14 sm:py-20`}>
            <h2 className={h2}>{fmt(T("In {n} steps", "{n} ধাপে"), { n: 3 })}</h2>
            <ol className="relative mt-10 grid gap-9 md:grid-cols-3 md:gap-8">
              {/* The line is drawn as you reach it: one step leads to the next. */}
              <motion.span aria-hidden className="absolute top-7 bottom-10 left-7 w-0.5 origin-top bg-primary/50 md:hidden" initial={still ? false : { scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.9, ease: "easeInOut" }} />
              <motion.span aria-hidden className="absolute top-7 right-1/3 left-7 hidden h-0.5 origin-left bg-primary/50 md:block" initial={still ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 0.9, ease: "easeInOut" }} />
              {steps.map((s) => (
                <li key={s.t} className="relative flex gap-5 md:block">
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-background text-primary"><s.icon aria-hidden className="size-6" /></span>
                  <div className="md:mt-5 md:pr-6">
                    <h3 className="text-xl">{s.t}</h3>
                    <p className="mt-2 text-base leading-relaxed text-muted-foreground">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="get" className="scroll-mt-16 border-b border-border/50">
          <div className={`${wrap} py-14 sm:py-20`}>
            <div className="mb-10 flex flex-wrap items-center gap-x-4 gap-y-3">
              <h2 className={h2}>{T("What you get", "আপনি যা পাবেন")}</h2>
              <Stamp>{T("Example", "উদাহরণ")}</Stamp>
            </div>
            <OutputPreviews />
          </div>
        </section>

        <section className="border-b border-border/50 bg-card/50">
          <div className={`${wrap} grid gap-12 py-14 sm:py-20 md:grid-cols-2 md:gap-0`}>
            <div className="md:pr-14">
              <h2 className="font-serif text-2xl text-muted-foreground">{T("Before", "আগে")}</h2>
              <ul className="mt-6 grid justify-items-start gap-3">
                {messy.map((m) => <li key={m.t} className={`rounded-lg border border-border bg-muted px-4 py-2.5 text-base text-muted-foreground ${m.c}`}>{m.t}</li>)}
              </ul>
            </div>
            <div className="md:border-l md:border-border md:pl-14">
              <h2 className="font-serif text-2xl text-primary">{T("After", "পরে")}</h2>
              <ol className="mt-6 grid gap-4">
                {clear.map((x, i) => (
                  <li key={x} className="flex items-baseline gap-4 text-lg"><span className="font-serif text-primary">{fmt("{n}", { n: i + 1 })}</span>{x}</li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="border-b border-border/50">
          <div className={`${wrap} py-14 sm:py-20`}>
            <h2 className={h2}>{T("Why you can trust this", "কেন ভরসা করবেন")}</h2>
            <dl className="mt-8 max-w-4xl divide-y divide-border">
              {trust.map((x) => (
                <div key={x.t} className="grid gap-2 py-6 md:grid-cols-[17rem_1fr] md:gap-12">
                  <dt className="text-lg font-medium">{x.t}</dt>
                  <dd className="text-base leading-relaxed text-muted-foreground">
                    {x.d}
                    {x.href && <Link href={x.href} className="mt-1 flex min-h-11 w-fit items-center font-medium text-primary underline-offset-4 hover:underline">{x.l}</Link>}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="bg-primary text-primary-foreground">
          <div className={`${wrap} flex flex-col items-start justify-between gap-7 py-14 sm:flex-row sm:items-center sm:py-16`}>
            <h2 className={h2}>{T("Ready to see what to do?", "কী করবেন, এখনই দেখে নিন")}</h2>
            <Button nativeButton={false} render={<Link href="/demo?own=1" />} variant="secondary" size="lg" className="h-14 shrink-0 bg-background px-7 text-lg text-foreground hover:bg-background/90 max-sm:w-full sm:h-14">
              {T("Tell my problem", "আমার সমস্যা বলুন")}
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
