"use client";

import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { BusySpinner } from "@/components/busy-overlay";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

export type ConsentAnswer = { ai: boolean; days: 1 | 7 | 30 };

/** One plain choice before anything is read. Nothing is preselected: tapping a button is the answer. */
export function ConsentSheet({ open, ai, onAnswer, onClose }: {
  open: boolean;
  /** this server can read with AI */
  ai: boolean;
  onAnswer: (a: ConsentAnswer) => Promise<void>;
  onClose: () => void;
}) {
  const { T, fmt } = useI18n();
  const [days, setDays] = useState<1 | 7 | 30>(7);
  const [busy, setBusy] = useState<"ai" | "plain" | null>(null);
  const answer = async (withAi: boolean) => {
    if (busy) return;
    setBusy(withAi ? "ai" : "plain");
    await onAnswer({ ai: withAi, days }).finally(() => setBusy(null));
  };
  return (
    <Dialog.Root open={open} onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/55 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 max-h-[92svh] overflow-y-auto rounded-t-2xl border border-border bg-background p-5 pb-7 outline-none transition-transform duration-300 ease-out data-ending-style:translate-y-full data-starting-style:translate-y-full sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-full sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:p-7 sm:data-ending-style:-translate-y-[46%] sm:data-ending-style:opacity-0 sm:data-starting-style:-translate-y-[46%] sm:data-starting-style:opacity-0">
          <Dialog.Title className="font-serif text-2xl leading-snug">
            {ai ? T("May AI read this for you?", "এআই দিয়ে পড়ব?") : T("May we read this?", "এগুলো পড়তে পারি?")}
          </Dialog.Title>
          <Dialog.Description className="mt-2 leading-relaxed text-muted-foreground">
            {T(
              "AinPath reads what you give, to help you. It is not a lawyer, and it sends nothing to the seller or to any office.",
              "আপনাকে সাহায্য করতে আইনপথ আপনার দেওয়া জিনিস পড়ে। এটি আইনজীবী নয়, আর বিক্রেতা বা কোনো অফিসে কিছু পাঠায় না।",
            )}
          </Dialog.Description>
          <div className="mt-5 grid gap-3">
            {ai && (
              <button
                type="button"
                disabled={!!busy}
                onClick={() => void answer(true)}
                className="rounded-xl bg-primary px-4 py-3.5 text-left text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none disabled:opacity-70"
              >
                <span className="flex items-center gap-2 text-base font-semibold">
                  {T("Yes, read it with AI", "হ্যাঁ, এআই দিয়ে পড়ুন")}
                  {busy === "ai" && <BusySpinner className="size-4 text-current" />}
                </span>
                <span className="mt-1 block text-sm leading-relaxed opacity-90">
                  {T(
                    "Takes a few seconds. Pictures, text and voice go to Groq, a company outside Bangladesh, only to be read. We hide phone numbers in text, but not in pictures.",
                    "কয়েক সেকেন্ড লাগে। শুধু পড়ার জন্য ছবি, লেখা আর কণ্ঠ দেশের বাইরের কোম্পানি Groq-এ যায়। লেখার ফোন নম্বর ঢেকে দিই, ছবির ভেতরেরটা পারি না।",
                  )}
                </span>
              </button>
            )}
            <button
              type="button"
              disabled={!!busy}
              onClick={() => void answer(false)}
              className="rounded-xl border border-border bg-card px-4 py-3.5 text-left transition-colors hover:border-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none disabled:opacity-70"
            >
              <span className="flex items-center gap-2 text-base font-semibold">
                {ai ? T("No AI", "এআই ছাড়া") : T("Yes, continue", "হ্যাঁ, এগোন")}
                {busy === "plain" && <BusySpinner className="size-4" />}
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                {T(
                  "Only AinPath's own server reads them. Pictures take longer and we may ask you more questions.",
                  "শুধু আইনপথের নিজের সার্ভার পড়বে। ছবি পড়তে বেশি সময় লাগে, আর আপনাকে বেশি প্রশ্ন করতে হতে পারে।",
                )}
              </span>
            </button>
          </div>
          <fieldset className="mt-5">
            <legend className="text-sm text-muted-foreground">{T("Everything is deleted after", "সবকিছু মুছে যাবে")}</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {([1, 7, 30] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={days === d}
                  onClick={() => setDays(d)}
                  className={cn(
                    "min-h-11 rounded-lg border px-2 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    days === d ? "border-primary bg-primary/10 font-medium" : "border-border hover:border-foreground/25",
                  )}
                >
                  {fmt(d === 1 ? T("{n} day", "{n} দিন পর") : T("{n} days", "{n} দিন পর"), { n: d })}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {T(
              "Do not add your NID, passport, PIN or OTP. You can delete everything at any time.",
              "এনআইডি, পাসপোর্ট, পিন বা ওটিপির ছবি দেবেন না। চাইলে যেকোনো সময় সব মুছে ফেলতে পারবেন।",
            )}
          </p>
          <Button type="button" variant="ghost" className="mt-2 -ml-3" disabled={!!busy} onClick={onClose}>{T("Not now", "এখন না")}</Button>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
