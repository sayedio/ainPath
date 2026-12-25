"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { BusyOverlay } from "@/components/busy-overlay";
import { Options, QuestionStage, QuestionTitle } from "@/components/question-stage";
import { QuestionTop } from "@/components/question-top";
import { ResumeCase } from "@/components/resume-case";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { createCase } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import type { Channel, PaymentChannel } from "@/lib/types";

/** Questions 1 and 2 of an own case. The case is made only after both, so a visit leaves nothing behind. */
function OwnStart() {
  const { T, t, lang } = useI18n();
  const router = useRouter();
  const [q, setQ] = useState(1);
  const [back, setBack] = useState(false);
  const [channel, setChannel] = useState<Channel | null>(null);
  const [payment, setPayment] = useState<PaymentChannel | null>(null);
  const [busy, setBusy] = useState(false);

  async function start(paymentChannel: PaymentChannel) {
    setPayment(paymentChannel);
    setBusy(true);
    try {
      const c = await createCase({ lang, channel: channel!, paymentChannel });
      router.push(`/case/${c.id}/story`);
    } catch {
      toast.error(t.common.error);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-6 sm:px-8 sm:py-10">
      <QuestionTop n={q} onBack={q === 1 ? () => router.push("/") : () => { setBack(true); setQ(1); }} />
      <QuestionStage id={q} back={back}>
        {q === 1 ? (
          <>
            <QuestionTitle>{T("Where did you buy it?", "কোথা থেকে কিনেছেন?")}</QuestionTitle>
            <Options
              value={channel}
              onPick={(c) => { setChannel(c); setBack(false); setQ(2); }}
              options={[
                { value: "daraz", label: T("Daraz", "দারাজ"), hint: T("From the Daraz app or website", "দারাজের অ্যাপ বা ওয়েবসাইট থেকে") },
                { value: "facebook", label: T("A Facebook page", "ফেসবুক পেজ"), hint: T("Ordered by message or comment", "মেসেজ বা কমেন্ট করে অর্ডার") },
                { value: "other", label: T("Somewhere else", "অন্য কোথাও"), hint: T("We can only tell you where to ask for help", "এখানে শুধু কোথায় সাহায্য পাবেন, সেটুকু বলতে পারি") },
              ]}
            />
            <ResumeCase forget className="mt-8" />
          </>
        ) : (
          <>
            <QuestionTitle hint={T("This tells us what proof of payment to look for.", "টাকা দেওয়ার কোন প্রমাণ লাগবে, এটা থেকে বুঝব।")}>{T("How did you pay?", "টাকা কীভাবে দিয়েছেন?")}</QuestionTitle>
            <Options
              columns
              busy={busy}
              value={payment}
              onPick={(p) => void start(p)}
              options={[
                { value: "CASH_ON_DELIVERY", label: T("Cash, when it arrived", "পণ্য হাতে পেয়ে নগদ টাকা") },
                { value: "MFS_BKASH", label: T("bKash", "বিকাশ") },
                { value: "MFS_NAGAD", label: T("Nagad app", "নগদ অ্যাপ") },
                { value: "MFS_ROCKET", label: T("Rocket", "রকেট") },
                { value: "CARD_DEBIT_CREDIT", label: T("Bank card", "ব্যাংকের কার্ড") },
                { value: "UNKNOWN", label: T("I don't know", "জানি না") },
              ]}
            />
          </>
        )}
      </QuestionStage>
      <BusyOverlay open={busy} title={T("Opening your case…", "আপনার কেস খুলছি…")} />
    </main>
  );
}

function Example() {
  const { T, t, lang } = useI18n();
  const router = useRouter();
  const [picked, setPicked] = useState<"daraz" | "facebook" | null>(null);

  async function open(fixture: "daraz" | "facebook") {
    setPicked(fixture);
    try {
      const c = await createCase({ lang, fixture, variant: "address", paymentChannel: fixture === "facebook" ? "MFS_BKASH" : "CASH_ON_DELIVERY" });
      router.push(`/case/${c.id}/confirm`);
    } catch {
      toast.error(t.common.error);
      setPicked(null);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12 sm:px-8 sm:py-16">
      <QuestionTitle hint={T("Both stories are made up. The answers and screenshots are already filled in, so you can go straight to the result.", "দুটি ঘটনাই বানানো। উত্তর আর প্রমাণ আগে থেকেই দেওয়া আছে, তাই সরাসরি ফল দেখতে পারবেন।")}>
        {T("Which example do you want to see?", "কোন উদাহরণটি দেখবেন?")}
      </QuestionTitle>
      <Options
        busy={!!picked}
        value={picked}
        onPick={(f) => void open(f)}
        options={[
          { value: "daraz", label: T("Daraz: return rejected", "দারাজ: রিটার্ন বাতিল"), hint: T("Wrong model arrived. The seller says the buyer agreed.", "ভুল মডেল এসেছে। বিক্রেতা বলছে, ক্রেতা রাজি ছিলেন।") },
          { value: "facebook", label: T("Facebook page: no receipt", "ফেসবুক পেজ: রসিদ নেই"), hint: T("Paid by bKash, wrong model arrived, no proof of payment saved.", "বিকাশে টাকা দিয়েছেন, ভুল মডেল এসেছে, টাকার প্রমাণ রাখা হয়নি।") },
        ]}
      />
      <Link href="/demo?own=1" className="mt-8 inline-flex min-h-11 items-center rounded-sm text-base font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        {T("Tell my own problem instead", "আমি নিজের সমস্যা বলতে চাই")}
      </Link>
      <BusyOverlay open={!!picked} title={T("Opening the example…", "উদাহরণ খুলছি…")} />
    </main>
  );
}

function DemoInner() {
  const own = useSearchParams().get("own") === "1";
  return own ? <OwnStart /> : <Example />;
}

export default function DemoPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader home />
      <Suspense fallback={<main className="flex-1" />}>
        <DemoInner />
      </Suspense>
      <SiteFooter />
    </div>
  );
}
