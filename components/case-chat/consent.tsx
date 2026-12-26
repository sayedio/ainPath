"use client";

import { BusySpinner } from "@/components/busy-overlay";
import { Button } from "@/components/ui/button";
import { useCaseAction } from "@/hooks/use-case";
import { actInChat } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";

/** The chat uses another company than the reading does, so it asks once more, in plain words. */
export function ChatConsent({ id }: { id: string }) {
  const { T } = useI18n();
  const { busy, run } = useCaseAction(id);
  return (
    <section aria-labelledby="chat-ok" className="mt-7 rounded-2xl border border-border bg-card p-5 sm:p-8">
      <h2 id="chat-ok" className="text-2xl">{T("May Google’s AI read this case?", "গুগলের এআই কি কেসটি পড়তে পারে?")}</h2>
      <p className="mt-2 leading-relaxed text-muted-foreground">
        {T(
          "The chat uses Gemini, from Google, a company outside Bangladesh. Your story, the facts, the words read from your files, your letters and what you type here go to it. Your pictures do not. We hide phone numbers, emails and transaction numbers first, but names in the text can stay.",
          "এই চ্যাট চলে দেশের বাইরের কোম্পানি গুগলের এআই Gemini দিয়ে। আপনার ঘটনা, তথ্য, ফাইল থেকে পড়া লেখা, চিঠি আর এখানে যা লিখবেন, তা ওদের কাছে যায়। ছবি যায় না। ফোন নম্বর, ইমেইল আর লেনদেনের নম্বর আগে ঢেকে দিই, তবে লেখার ভেতরের নাম থেকে যেতে পারে।",
        )}
      </p>
      <Button size="lg" className="mt-5 h-12 px-6 text-base max-sm:w-full" disabled={!!busy} onClick={() => void run("allow", () => actInChat(id, { allow: true }))}>
        {busy && <BusySpinner className="size-4 text-current" />}{T("Yes, start the chat", "হ্যাঁ, চ্যাট শুরু করুন")}
      </Button>
      <p className="mt-3 text-sm text-muted-foreground">{T("If you do not want this, the rest of your case works without it.", "না চাইলে কেসের বাকি সব এটা ছাড়াই চলবে।")}</p>
    </section>
  );
}
