"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";
import { BusyInline, BusyOverlay } from "@/components/busy-overlay";
import { createCase } from "@/lib/client";
import { PaymentChoice } from "@/components/payment-choice";
import { ResumeCase } from "@/components/resume-case";
import type { Channel, PaymentChannel } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

function DemoInner() {
  const { t, T, lang } = useI18n();
  const D = t.demo;
  const router = useRouter();
  const params = useSearchParams();
  const own = params.get("own") === "1";

  const [channel, setChannel] = useState<"daraz" | "facebook">("daraz");
  const [variant, setVariant] = useState<"address" | "substitution">("address");
  const [payment, setPayment] = useState<PaymentChannel>("CASH_ON_DELIVERY");
  // An own case starts with nothing chosen: a wrong default would give wrong advice.
  const [ownChannel, setOwnChannel] = useState<Channel | null>(null);
  const [ownPayment, setOwnPayment] = useState<PaymentChannel | null>(null);
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    try {
      const c = own
        ? await createCase({ lang, channel: ownChannel ?? "other", paymentChannel: ownPayment ?? "UNKNOWN" })
        : await createCase({ lang, fixture: channel, variant, paymentChannel: payment });
      router.push(`/case/${c.id}/story`);
    } catch (e) {
      const msg = e instanceof Error && e.message && e.message !== "server-error" ? e.message : t.common.error;
      toast.error(msg);
      setBusy(false);
    }
  }

  const card =
    "w-full min-h-11 rounded-xl border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-8 sm:px-8 sm:py-10">
      <p className="text-sm font-medium text-primary">{own ? t.nav.start : t.nav.demo}</p>
      <h1 className="mt-2 font-serif text-2xl leading-snug sm:text-3xl">{own ? T("Start your own case", "আপনার নিজের কেস শুরু করুন") : D.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
        {own
          ? T("Keep your order, the chat and any rejection message ready. Your phone's screenshots are enough. AinPath sends nothing to anyone.", "অর্ডার, চ্যাট আর বাতিলের বার্তা হাতের কাছে রাখুন। ফোনের স্ক্রিনশট হলেই চলবে। আইনপথ কারও কাছে কিছু পাঠায় না।")
          : D.lead}
      </p>

      {!own ? (
        <div className="mt-6 space-y-5">
          <fieldset>
            <legend className="text-sm font-medium text-foreground">{D.channel}</legend>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(
                [
                  ["daraz", D.daraz, D.darazD],
                  ["facebook", D.fb, D.fbD],
                ] as const
              ).map(([id, title, desc]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setChannel(id);
                    // Match what the sample papers say about payment.
                    setPayment(id === "facebook" ? "MFS_BKASH" : "CASH_ON_DELIVERY");
                  }}
                  className={cn(
                    card,
                    channel === id
                      ? "border-primary bg-primary/8"
                      : "border-border bg-card hover:border-foreground/20"
                  )}
                >
                  <p className="font-medium text-foreground">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{desc}</p>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium text-foreground">{D.chat}</legend>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(
                [
                  ["address", D.chatA],
                  ["substitution", D.chatB],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setVariant(id)}
                  className={cn(
                    card,
                    variant === id
                      ? "border-primary bg-primary/8"
                      : "border-border bg-card hover:border-foreground/20"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <PaymentChoice value={payment} onChange={setPayment} />

          <div className="flex flex-wrap items-center gap-3 border-t border-border/60 pt-5">
            <Button size="lg" className="h-11 px-5" disabled={busy} onClick={() => void start()}>
              {busy ? <BusyInline label={D.creating} /> : D.go}
            </Button>
            <Button
              variant="ghost"
              className="h-11"
              disabled={busy}
              nativeButton={false}
              render={<Link href="/demo?own=1" />}
            >
              {D.own}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          <ResumeCase forget />
          <fieldset>
            <legend className="text-sm font-medium text-foreground">{t.story.channel}</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {(
                [
                  ["daraz", t.story.daraz],
                  ["facebook", t.story.facebook],
                  ["other", t.story.other],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={ownChannel === id}
                  onClick={() => setOwnChannel(id)}
                  className={cn(card, ownChannel === id ? "border-primary bg-primary/8 font-medium" : "border-border bg-card hover:border-foreground/20")}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <PaymentChoice unknown value={ownPayment} onChange={setOwnPayment} />
          <div>
            <Button size="lg" className="h-11 px-5" disabled={busy || !ownChannel || !ownPayment} onClick={() => void start()}>
              {busy ? <BusyInline label={D.creating} /> : t.nav.start}
            </Button>
            {(!ownChannel || !ownPayment) && (
              <p className="mt-2 text-sm text-muted-foreground">{T("Choose both answers above to start.", "শুরু করতে ওপরের দুটি উত্তর বেছে নিন।")}</p>
            )}
          </div>
          <div>
            <Button
              variant="link"
              className="px-0"
              disabled={busy}
              nativeButton={false}
              render={<Link href="/demo" />}
            >
              ← {D.title}
            </Button>
          </div>
        </div>
      )}

      <BusyOverlay open={busy} title={D.creating} detail={D.creatingD} />
    </div>
  );
}

export default function DemoPage() {
  return (
    <div className="flex min-h-full flex-col overflow-x-hidden">
      <SiteHeader />
      <main className="min-w-0 flex-1">
        <Suspense
          fallback={
            <div className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground">
              <span className="inline-block size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              Loading / খুলছে
            </div>
          }
        >
          <DemoInner />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
