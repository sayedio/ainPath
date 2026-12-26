"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, CircleHelp, Clock, MessageSquareText, PartyPopper, Sparkles } from "lucide-react";
import { BusySpinner } from "@/components/busy-overlay";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { rememberCase, useCaseAction } from "@/hooks/use-case";
import { actInChat, askChat } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import type { SolveStep } from "@/lib/solve";
import type { CaseView } from "@/lib/types";
import { cn } from "@/lib/utils";

type Act = (name: string, body: Parameters<typeof actInChat>[1]) => Promise<boolean>;

/** "What happened then?" as big buttons. Only a reply or a question needs the AI. */
export function Happened({ c, step, busy, onAct, onAnswer }: { c: CaseView; step: SolveStep; busy: string | null; onAct: Act; onAnswer: (messageId: string) => void }) {
  const { T } = useI18n();
  const [box, setBox] = useState<"reply" | "ask" | null>(null);
  if (box) return <AskBox c={c} step={step} mode={box} onBack={() => setBox(null)} onAnswer={onAnswer} />;

  const last = step.kind === "complaint";
  const waits = step.kind === "store" || step.kind === "payment";
  const rows = [
    ...(waits || last ? [{ id: "reply", icon: MessageSquareText, title: T("They answered", "ওরা উত্তর দিয়েছে"), text: T("Paste it. AI tells you what it means.", "পেস্ট করুন। মানে কী, এআই বলে দেবে।"), go: () => setBox("reply") }] : []),
    ...(waits ? [{ id: "no_reply", icon: Clock, title: T("They did not answer", "ওরা উত্তর দেয়নি"), text: T("Then we go to the next step.", "তাহলে পরের ধাপে যাই।"), go: () => void onAct("no_reply", { happened: "no_reply" }) }] : []),
    { id: "solved", icon: PartyPopper, title: T("I got my money or the right item", "টাকা বা সঠিক পণ্য পেয়েছি"), text: T("Only when it is really in your hand.", "সত্যিই হাতে পেলে তবেই।"), go: () => void onAct("solved", { happened: "solved" }) },
    { id: "ask", icon: CircleHelp, title: T("I have a question", "আমার একটা প্রশ্ন আছে"), text: T("Ask AI about this case.", "এই কেস নিয়ে এআইকে জিজ্ঞেস করুন।"), go: () => setBox("ask") },
  ];
  return (
    <section aria-labelledby="then" className="mt-12">
      <h2 id="then" className="text-2xl">{last ? T("And after that?", "এরপর কী হলো?") : T("Done? What happened then?", "করেছেন? তারপর কী হলো?")}</h2>
      <ul className="mt-4 grid gap-3">
        {rows.map((r) => (
          <li key={r.id}>
            <button
              type="button" disabled={!!busy} onClick={r.go}
              className="group flex min-h-18 w-full items-center gap-4 rounded-2xl border border-border bg-card px-4 py-3 text-left transition-colors duration-200 hover:border-primary/70 hover:bg-primary/[0.05] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none disabled:opacity-60 sm:px-5"
            >
              <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">{busy === r.id ? <BusySpinner /> : <r.icon className="size-5.5" />}</span>
              <span className="min-w-0 flex-1"><span className="block text-lg leading-snug font-medium">{r.title}</span><span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{r.text}</span></span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AskBox({ c, step, mode, onBack, onAnswer }: { c: CaseView; step: SolveStep; mode: "reply" | "ask"; onBack: () => void; onAnswer: (messageId: string) => void }) {
  const { T, lang } = useI18n();
  const { busy: allowing, run } = useCaseAction(c.id);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [slow, setSlow] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const box = useRef<HTMLElement>(null);
  const reply = mode === "reply";
  const allowed = c.chatAi.allowed;

  useEffect(() => {
    box.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  }, [sending]);
  useEffect(() => {
    if (!sending) return;
    const timer = setTimeout(() => setSlow(true), 9000);
    return () => clearTimeout(timer);
  }, [sending]);

  async function send(words: string) {
    const said = words.trim();
    if (!said || sending) return;
    setText(said);
    setFailed(null);
    setSlow(false);
    setSending(true);
    try {
      const next = await askChat(c.id, { text: said, fromStore: reply, lang });
      // The answer opens first, or the step would show for a moment in between.
      onAnswer(next.chat!.at(-1)!.id);
      rememberCase(next);
    } catch (e) {
      const { message } = e as Error;
      setFailed(
        message === "chat-busy" || message === "too-many-requests" ? T("The AI is busy now. Wait a minute and try again.", "এআই এখন ব্যস্ত। এক মিনিট পর আবার চেষ্টা করুন।")
          : message === "chat-full" ? T("This case has no room for more messages. You can still go on with the other buttons.", "এই কেসে আর বার্তার জায়গা নেই। অন্য বোতামগুলো দিয়ে এগোতে পারবেন।")
            : T("The AI could not answer. Your case has not changed and your words are still here. Try again.", "এআই উত্তর দিতে পারেনি। আপনার কেস বদলায়নি, লেখাটাও এখানেই আছে। আবার চেষ্টা করুন।"));
      setSending(false);
    }
  }

  const back = (
    <button type="button" disabled={sending} onClick={onBack} className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-sm px-1 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"><ArrowLeft aria-hidden className="size-4" />{T("Back", "ফিরে যান")}</button>
  );
  const frame = "mt-12 rounded-2xl border-2 border-primary/50 bg-card p-5 sm:p-7";

  if (!allowed)
    return (
      <section ref={box} aria-labelledby="ok-ai" className={frame}>
        {back}
        {c.chatAi.available ? (
          <>
            <h2 id="ok-ai" className="mt-1 text-2xl">{T("May Google’s AI read this case?", "গুগলের এআই কি কেসটি পড়তে পারে?")}</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">{T("We ask only once. The words of your case and what you type go to Gemini, from Google, outside Bangladesh. Your pictures do not. Phone numbers, emails and transaction numbers are hidden first, but names in the text can stay.", "একবারই জিজ্ঞেস করছি। আপনার কেসের লেখা আর এখানে যা লিখবেন, দেশের বাইরে গুগলের Gemini-তে যাবে। ছবি যাবে না। ফোন নম্বর, ইমেইল আর লেনদেনের নম্বর আগে ঢেকে দিই, তবে লেখার ভেতরের নাম থেকে যেতে পারে।")}</p>
            <Button size="lg" className="mt-5 h-14 sm:h-14 px-7 text-lg max-sm:w-full" disabled={!!allowing} onClick={() => void run("allow", () => actInChat(c.id, { allow: true }))}>{allowing && <BusySpinner className="size-4 text-current" />}{T("Yes, go on", "হ্যাঁ, এগিয়ে যাই")}</Button>
          </>
        ) : (
          <>
            <h2 id="ok-ai" className="mt-1 text-2xl">{T("AI is not switched on here", "এখানে এআই চালু নেই")}</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">{T("You can still go on. Choose what they answered:", "তবুও এগোতে পারবেন। ওরা কী বলেছে, বেছে নিন:")}</p>
            {step.kind !== "complaint" && step.kind !== "help" && <Button size="lg" variant="outline" className="mt-4 h-12 sm:h-12 px-6 text-base max-sm:w-full" disabled={!!allowing} onClick={() => void run("refuse", () => actInChat(c.id, { happened: "refuse" }))}>{T("They said no", "ওরা না বলেছে")}</Button>}
          </>
        )}
      </section>
    );

  const quick = [T("What should I attach?", "সঙ্গে কী কী দেব?"), T("How much time do I have?", "আমার হাতে কত সময় আছে?"), T("Do I have to pay to complain?", "অভিযোগ করতে টাকা লাগে?")];
  return (
    <section ref={box} aria-labelledby="ask-t" className={frame}>
      {sending ? (
        <div role="status" className="py-4 text-center">
          <span aria-hidden className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/12 text-primary"><Sparkles className="size-7 motion-safe:animate-pulse" /></span>
          <p className="mt-4 text-xl font-medium">{reply ? T("Reading their answer…", "ওদের উত্তর পড়ছে…") : T("Thinking about your question…", "আপনার প্রশ্নটা দেখছে…")}</p>
          <p className="mt-1 text-muted-foreground">{slow ? T("Still working. The AI is slow right now.", "এখনো কাজ চলছে। এআই এই মুহূর্তে ধীর।") : T("It checks it against your proof.", "আপনার প্রমাণের সঙ্গে মিলিয়ে দেখছে।")}</p>
          <p className="mx-auto mt-5 line-clamp-3 max-w-md rounded-xl bg-muted px-4 py-3 text-left break-words">{text}</p>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); void send(text); }}>
          {back}
          <h2 id="ask-t" className="mt-1 text-2xl">{reply ? T("What did they write?", "ওরা কী লিখেছে?") : T("What do you want to know?", "কী জানতে চান?")}</h2>
          <Textarea
            autoFocus aria-labelledby="ask-t" rows={4} maxLength={4000} value={text}
            className="mt-4 max-h-80 min-h-32 bg-background text-lg"
            placeholder={reply ? T("Paste their message here, just as it is", "ওদের বার্তাটা যেমন আছে, তেমনই পেস্ট করুন") : T("Write in Bangla or English", "বাংলা বা ইংরেজিতে লিখুন")}
            onChange={(e) => { setText(e.target.value); setFailed(null); }}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void send(text); } }}
          />
          {failed && <p role="alert" className="mt-3 border-l-2 border-risk pl-3 leading-relaxed">{failed}</p>}
          <Button type="submit" size="lg" className="mt-4 h-14 sm:h-14 px-7 text-lg max-sm:w-full" disabled={!text.trim()}><Sparkles aria-hidden />{reply ? T("Tell me what it means", "মানে কী, বলুন") : T("Ask", "জিজ্ঞেস করি")}</Button>
          <p className="mt-3 text-sm text-muted-foreground">{T("Never write a PIN, OTP or password here.", "এখানে পিন, ওটিপি বা পাসওয়ার্ড লিখবেন না।")}</p>
          {!reply && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              {quick.map((q) => <button key={q} type="button" onClick={() => void send(q)} className={cn("min-h-11 rounded-full border border-border bg-background px-4 py-2 text-left text-sm transition-colors hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none")}>{q}</button>)}
            </div>
          )}
        </form>
      )}
    </section>
  );
}
