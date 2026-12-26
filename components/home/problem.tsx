"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { Package } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

/** How common it is: six of every ten complaints. The figure is the consumer directorate's own, as reported by the linked page (read on 26 Dec 2026). */
function SixInTen() {
  const { T } = useI18n();
  const still = useReducedMotion();
  return (
    <div className="mt-14 grid gap-x-16 gap-y-5 border-y border-border/60 py-8 sm:mt-20 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:py-10">
      <motion.div aria-hidden className="grid max-w-xl grid-cols-10 gap-1.5 sm:gap-3" initial={still ? false : "off"} whileInView="on" viewport={{ once: true, amount: 0.9 }}>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className="relative">
            <Package strokeWidth={1.25} className="size-full text-muted-foreground/45" />
            {i < 6 && (
              <motion.span className="absolute inset-0" variants={{ off: { opacity: 0, y: -8 }, on: { opacity: 1, y: 0 } }} transition={{ duration: 0.28, delay: 0.1 + i * 0.09, ease: "easeOut" }}>
                <Package strokeWidth={1.6} className="size-full fill-background text-primary" />
              </motion.span>
            )}
          </span>
        ))}
      </motion.div>
      <div>
        <p className="font-serif text-xl leading-snug sm:text-2xl sm:leading-snug">
          {T("Of every 10 complaints at the consumer directorate, 6 are about online shopping.", "ভোক্তা অধিদপ্তরে আসা প্রতি ১০টা অভিযোগের ৬টাই অনলাইন কেনাকাটা নিয়ে।")}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {T("52,459 complaints in the last fiscal year, about 61% of them about online shopping.", "গত অর্থবছরে মোট ৫২,৪৫৯টি অভিযোগ, প্রায় ৬১ শতাংশ অনলাইন কেনাকাটার।")}{" "}
          <a href="https://www.itvbd.com/economy/276865/" target="_blank" rel="noreferrer" className="inline-block rounded-sm py-1 underline underline-offset-4 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            {T("Source: Independent Television, 22 Oct 2026", "সূত্র: ইনডিপেনডেন্ট টেলিভিশন, ২২ অক্টোবর ২০২৬")}
          </a>
        </p>
      </div>
    </div>
  );
}

/** The problem in three pictures on one thread: what was ordered, what came, and what they said. */
export function Problem() {
  const { T } = useI18n();
  const still = useReducedMotion();
  const beats = [
    { src: "/samples/order.png", at: "object-[50%_17%] sm:object-top lg:object-[50%_12%]", alt: T("Order page: Aster X1 Pro Headphone, Black", "অর্ডারের পেজ: Aster X1 Pro Headphone, Black"), text: T("You ordered the black one.", "কালোটা অর্ডার করলেন।"), tilt: "sm:-rotate-2" },
    { src: "/samples/parcel.png", at: "object-[50%_52%]", alt: T("Photo of the parcel: a blue headphone", "পার্সেলের ছবি: নীল হেডফোন"), text: T("The blue one came.", "এলো নীলটা।"), tilt: "sm:rotate-1 sm:mt-10" },
    { src: "/samples/rejected.png", at: "object-[50%_35%] sm:object-top lg:object-[50%_16%]", alt: T("Return page: rejected, reason given as customer approved a substitute", "রিটার্নের পেজ: বাতিল, কারণ লেখা ক্রেতা অন্য পণ্যে রাজি ছিলেন"), text: T("You asked for a return. They said no.", "ফেরত চাইলেন। ওরা বলল, না।"), tilt: "sm:rotate-2 sm:mt-3" },
  ];
  return (
    <section id="problem" className="border-b border-border/50">
      <div className="mx-auto max-w-6xl px-5 pt-14 pb-16 sm:px-8 sm:pt-20 sm:pb-24 lg:px-10">
        <div className="relative">
          {/* The thread the pictures hang on: down the side on a phone, across the top on a wide screen */}
          <span aria-hidden className="absolute inset-y-6 left-[7px] w-0.5 origin-top bg-reader sm:hidden" />
          <motion.div aria-hidden className="absolute inset-x-0 -top-3 hidden h-14 sm:block" initial={still ? false : "off"} whileInView="on" viewport={{ once: true, amount: 0.8 }}>
            {/* The clip sits on the drawing, not on what is watched: a fully clipped element never counts as in view. */}
            <motion.svg
              className="size-full" viewBox="0 0 100 20" preserveAspectRatio="none" fill="none"
              variants={{ off: { clipPath: "inset(-4px 100% -4px 0px)" }, on: { clipPath: "inset(-4px 0% -4px 0px)" } }} transition={{ duration: 0.9, ease: "easeInOut" }}
            >
              <path d="M0 3 C 10 9, 14 10, 17 7 S 38 24, 50 19 S 72 6, 83 10 S 96 5, 100 2" stroke="var(--reader)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </motion.svg>
          </motion.div>
          <ol className="grid gap-7 sm:grid-cols-3 sm:gap-8 sm:pt-7 lg:gap-14">
            {beats.map((b, i) => (
              <motion.li
                key={b.src}
                className="relative grid grid-cols-[1rem_7.5rem_1fr] items-center gap-x-4 sm:block"
                initial={still ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.4, delay: 0.25 + i * 0.22, ease: "easeOut" }}
              >
                <span aria-hidden className={cn("relative z-10 size-4 rounded-full border-[3px] border-background bg-reader sm:absolute sm:left-1/2 sm:-translate-x-1/2", i === 1 ? "sm:top-7" : i === 2 ? "sm:top-0.5" : "sm:-top-2")} />
                <span className={cn("relative block h-36 overflow-hidden rounded-md border border-black/15 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.2),0_24px_36px_-22px_rgb(0_0_0/0.55)] sm:h-72", b.tilt)}>
                  <Image src={b.src} alt={b.alt} fill sizes="(max-width: 640px) 120px, 340px" className={cn("object-cover", b.at)} />
                </span>
                <p className="font-serif text-xl leading-snug sm:mt-6 sm:text-center sm:text-2xl">{b.text}</p>
              </motion.li>
            ))}
          </ol>
        </div>

        <SixInTen />

        <div className="mt-12 grid gap-x-16 gap-y-6 sm:mt-16 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <h2 className="grid gap-1 text-[2rem] leading-tight sm:text-5xl sm:leading-[1.2]">
            <span>{T("Who do you tell?", "এখন কাকে বলবেন?")}</span>
            <span>{T("What do you write?", "কী লিখবেন?")}</span>
            <span>{T("How many days are left?", "হাতে কত দিন?")}</span>
          </h2>
          <p className="max-w-lg text-lg leading-relaxed text-muted-foreground lg:pb-2">
            {T(
              "The answers are spread over your order, your chat, the shop’s rules and the law. AinPath reads your pictures and answers all three.",
              "উত্তরগুলো ছড়িয়ে আছে অর্ডারে, চ্যাটে, দোকানের নিয়মে আর আইনে। আইনপথ আপনার ছবিগুলো পড়ে তিনটারই উত্তর দেয়।"
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
