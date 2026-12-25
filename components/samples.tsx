"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { BusySpinner } from "@/components/busy-overlay";
import { rememberCase } from "@/hooks/use-case";
import { createCase, isCrowded } from "@/lib/client";
import { replaySample } from "@/lib/desk-store";
import { useI18n } from "@/lib/i18n/context";
import { setLastCase } from "@/lib/last-case";
import { cn } from "@/lib/utils";

/** Two made-up cases. One tap opens one, and the recorded AI readings play from the first picture. */
export function Samples() {
  const { T, lang } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function open(fixture: "daraz" | "facebook") {
    if (busy) return;
    setBusy(fixture);
    try {
      const c = await createCase({ lang, fixture, variant: "address" });
      rememberCase(c);
      setLastCase(c.id);
      replaySample(c);
      router.push(`/case/${c.id}/desk`);
    } catch (e) {
      toast.error(isCrowded(e)
        ? T("Many people are starting at once. Wait a moment and tap again.", "এখন অনেকে একসঙ্গে শুরু করছেন। একটু পরে আবার চাপুন।")
        : T("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"));
      setBusy(null);
    }
  }

  const cards = [
    {
      id: "daraz" as const,
      shop: T("Daraz", "দারাজ"),
      title: T("They rejected the return", "ফেরত চেয়েছি, বাতিল করেছে"),
      text: T("A black headphone was ordered, a blue one came. The seller says the buyer agreed to it.", "কালো হেডফোন চেয়েছিলেন, নীল এসেছে। বিক্রেতা বলছে, ক্রেতা নাকি রাজি ছিলেন।"),
      pictures: ["order", "parcel", `chat-address-${lang}`],
    },
    {
      id: "facebook" as const,
      shop: T("Facebook page", "ফেসবুক পেজ"),
      title: T("I already paid by bKash", "বিকাশে টাকা দিয়ে ফেলেছি"),
      text: T("The same wrong item, but the money is gone and there is no return button.", "একই ভুল পণ্য। কিন্তু টাকা চলে গেছে, আর ফেরত চাওয়ার কোনো বাটন নেই।"),
      pictures: ["page-order", "parcel", `chat-address-${lang}`],
    },
  ];

  return (
    <div>
      <h1 className="text-3xl leading-tight text-balance sm:text-4xl">{T("See an example", "একটি উদাহরণ দেখুন")}</h1>
      <p className="mt-3 max-w-xl text-lg leading-relaxed text-muted-foreground">
        {T("Both are made up. Tap one and watch the AI read the pictures.", "দুটোই বানানো ঘটনা। একটিতে চাপ দিন, এআই কীভাবে ছবি পড়ে দেখুন।")}
      </p>
      <ul className="mt-8 grid gap-5 md:grid-cols-2 md:gap-7">
        {cards.map((card) => (
          <li key={card.id}>
            <button
              type="button"
              onClick={() => void open(card.id)}
              aria-busy={busy === card.id}
              className={cn(
                "group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-left transition-[border-color,opacity] duration-200 hover:border-primary/60 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none",
                busy && busy !== card.id && "opacity-50",
              )}
            >
              <span aria-hidden className="relative block h-52 w-full overflow-hidden border-b border-border bg-muted/60 sm:h-60">
                {card.pictures.map((name, i) => (
                  <Image
                    key={name}
                    src={`/samples/${name}.png`}
                    alt=""
                    width={390}
                    height={640}
                    sizes="180px"
                    className={cn(
                      "absolute top-8 w-[38%] rounded-md border border-black/10 shadow-md transition-transform duration-300 ease-out",
                      i === 0 && "left-[6%] -rotate-3 group-hover:-translate-x-1.5",
                      i === 1 && "left-[31%] z-10 rotate-1 group-hover:-translate-y-2",
                      i === 2 && "left-[57%] z-20 rotate-[4deg] group-hover:translate-x-1.5",
                    )}
                  />
                ))}
              </span>
              <span className="flex flex-1 flex-col p-5 sm:p-6">
                <span className="text-sm font-medium text-primary">{card.shop}</span>
                <span className="mt-1 font-serif text-2xl leading-snug">{card.title}</span>
                <span className="mt-2 leading-relaxed text-muted-foreground">{card.text}</span>
                <span className="mt-auto flex items-center gap-2 pt-5 font-semibold">
                  {busy === card.id ? <><BusySpinner className="size-4" />{T("Opening", "খুলছে")}</> : <>{T("Open this one", "এটি দেখুন")}<ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-1" /></>}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-9 border-t border-border pt-5 text-muted-foreground">
        {T("Did this happen to you?", "আপনার সঙ্গে এমন হয়েছে?")}{" "}
        <Link href="/demo?own=1" className="inline-flex min-h-11 items-center rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
          {T("Show us your own", "নিজের ঘটনা দেখান")}
        </Link>
      </p>
    </div>
  );
}
