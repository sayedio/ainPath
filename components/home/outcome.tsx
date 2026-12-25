"use client";

import { LetterBody } from "@/components/letter-body";
import { DayStrip } from "@/components/result/day-strip";
import type { HomeSample } from "@/lib/home-sample";
import { useI18n } from "@/lib/i18n/context";
import { readSellerReply, replyAdvice } from "@/lib/seller-reply";
import { formatDateDisplay } from "@/lib/bn-format";

const THEIRS = "vai ferot nibo na";

/** What the buyer walks away with. Every piece is the app's own output for the example case. */
export function Outcome({ sample }: { sample: HomeSample }) {
  const { T, bi, lang, fmt } = useI18n();
  const kind = readSellerReply(THEIRS);
  const advice = kind && replyAdvice(kind, "address_confirmation");
  const label = "text-sm font-medium text-primary";
  return (
    <section aria-labelledby="outcome" className="border-b border-border/50">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
        <h2 id="outcome" className="max-w-3xl text-3xl leading-tight sm:text-[2.6rem] sm:leading-[1.25]">{T("What you leave with", "শেষে যা হাতে পাবেন")}</h2>
        <p className="mt-3 text-muted-foreground">
          {fmt(T("This is what AinPath wrote for the example above. In it, today is {d}.", "ওপরের উদাহরণের জন্য আইনপথ এগুলোই লিখেছে। সেখানে আজকের দিন {d}।"), { d: formatDateDisplay(sample.today, lang) })}
        </p>
        <div className="mt-10 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <figure>
            <figcaption className={label}>{T("The letter, ready to send", "পাঠানোর মতো চিঠি")}</figcaption>
            <div className="relative mt-4 h-[30rem] overflow-hidden rounded-t-md bg-[#fbfaf6] px-6 pt-8 text-[#1d2430] shadow-[0_18px_40px_-24px_rgb(0_0_0/0.6)] sm:h-[38rem] sm:px-12 sm:pt-12">
              <div className="grid gap-3.5 leading-relaxed"><LetterBody text={sample.letter} /></div>
              <div aria-hidden className="absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-[#fbfaf6] to-transparent" />
            </div>
          </figure>
          <div className="grid content-start gap-10">
            <div>
              <p className={label}>{T("The days you have left", "হাতে যত দিন আছে")}</p>
              <div className="mt-4"><DayStrip clock={sample.clock} large /></div>
            </div>
            {advice && (
              <div className="border-t border-border pt-9">
                <p className={label}>{T("What to answer when they write back", "ওরা উত্তর দিলে কী লিখবেন")}</p>
                <div className="mt-4 grid gap-3">
                  <p className="max-w-[80%] justify-self-start rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3" lang="bn-Latn">{THEIRS}</p>
                  <p className="max-w-[92%] justify-self-end rounded-2xl rounded-br-sm bg-reader px-4 py-3 leading-relaxed text-white">{bi(advice.answer)}</p>
                </div>
              </div>
            )}
            <div className="border-t border-border pt-9">
              <p className={label}>{T("The whole way, step by step", "পুরো পথ, ধাপে ধাপে")}</p>
              <ol className="mt-4">
                {sample.steps.map((s, i) => (
                  <li key={i} className="relative grid grid-cols-[1.25rem_1fr] gap-x-4 pb-5 last:pb-0">
                    {i < sample.steps.length - 1 && <span aria-hidden className="absolute top-4 bottom-0 left-[9px] w-0.5 metro-line" />}
                    <span aria-hidden className="relative z-10 mt-1 size-5 rounded-full border-2 border-primary bg-background" />
                    <span className="text-lg leading-snug">{bi(s)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
