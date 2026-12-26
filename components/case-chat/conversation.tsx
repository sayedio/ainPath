"use client";

import { useEffect, useRef, useState } from "react";
import { FileDown, SendHorizontal } from "lucide-react";
import { BusyInline } from "@/components/busy-overlay";
import { ChatBubble } from "@/components/case-chat/message";
import { ChatConsent } from "@/components/case-chat/consent";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { rememberCase, useCaseAction } from "@/hooks/use-case";
import { actInChat, askChat } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import type { CaseView } from "@/lib/types";
import { cn } from "@/lib/utils";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The thread and the one box under it. The box takes a question, or the shop's reply as it is. */
export function Conversation({ c, onPdf, making }: { c: CaseView; onPdf: () => void; making: boolean }) {
  const { T, lang } = useI18n();
  const { busy, run } = useCaseAction(c.id);
  const [text, setText] = useState("");
  const [fromStore, setFromStore] = useState(!c.chat?.length);
  /** what is on its way, shown at once */
  const [sending, setSending] = useState<{ text: string; fromStore: boolean } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const last = useRef<HTMLLIElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const chat = c.chat ?? [];
  const count = chat.length;
  const seen = useRef(count);

  useEffect(() => {
    if (sending) end.current?.scrollIntoView({ behavior: still() ? "auto" : "smooth", block: "end" });
  }, [sending]);
  useEffect(() => {
    // A new answer opens at its first line. On the first visit the page stays at the top.
    if (count > seen.current) last.current?.scrollIntoView({ behavior: still() ? "auto" : "smooth", block: "start" });
    seen.current = count;
  }, [count]);

  async function send(words: string, store: boolean) {
    const ask = { text: words.trim(), fromStore: store };
    if (!ask.text || sending) return;
    setFailed(null);
    setSending(ask);
    setText("");
    try {
      rememberCase(await askChat(c.id, { ...ask, lang }));
      setFromStore(false);
    } catch (e) {
      const { message } = e as Error;
      setText(ask.text);
      setFromStore(store);
      setFailed(
        message === "chat-busy" || message === "too-many-requests" ? T("The AI is busy now. Wait a minute and send it again.", "এআই এখন ব্যস্ত। এক মিনিট পর আবার পাঠান।")
          : message === "chat-full" ? T("This chat is full. Download the PDF to keep it.", "এই চ্যাটে আর জায়গা নেই। রেখে দিতে PDF নামিয়ে নিন।")
            : message === "chat-consent-required" || message === "consent-required" ? T("The chat needs your permission first. Reload the page.", "চ্যাটের জন্য আগে আপনার অনুমতি লাগবে। পেজটি আবার খুলুন।")
              : T("The AI could not answer. Your case has not changed and your message is still in the box. Try again.", "এআই উত্তর দিতে পারেনি। আপনার কেস বদলায়নি, লেখাটাও বাক্সে আছে। আবার চেষ্টা করুন।"));
    }
    setSending(null);
  }

  const quick = [
    T("They have not answered me. What now?", "ওরা উত্তর দেয়নি। এখন কী করব?"),
    T("What should I attach?", "সঙ্গে কী কী দেব?"),
    T("How much time do I have?", "আমার হাতে কত সময় আছে?"),
  ];
  const lastConfirmed = chat.findLast((m) => m.changeStatus === "confirmed")?.id;

  const talking = count > 0 || !!sending;

  return (
    <div className="flex flex-1 flex-col">
      {talking ? (
        <ol aria-label={T("Messages", "বার্তা")} className="grid gap-7">
          {chat.map((m, i) => (
            <li key={m.id} ref={i === count - 1 ? last : undefined} className="min-w-0 scroll-mt-24">
              <ChatBubble
                c={c} m={m} busy={!!busy} canUndo={m.id === lastConfirmed}
                onAct={(action) => void run(action, () => actInChat(c.id, { messageId: m.id, action }))}
              />
              {m.id === lastConfirmed && (
                <Button type="button" variant="outline" className="mt-3 h-11 px-4 max-sm:w-full" disabled={making} onClick={onPdf}><FileDown aria-hidden />{T("Download the updated PDF", "নতুন PDF নামান")}</Button>
              )}
            </li>
          ))}
          {sending && (
            <>
              <li><ChatBubble c={c} m={{ id: "sending", role: "user", at: "", text: sending.text, ...(sending.fromStore ? { storeText: sending.text } : {}) }} /></li>
              <li><Thinking /></li>
            </>
          )}
        </ol>
      ) : c.chatAi.allowed && <Welcome c={c} />}
      {c.chatAi.allowed && !sending && (
        <div className={cn("flex flex-wrap gap-2", talking ? "mt-7" : "mt-5")}>
          {quick.map((q) => (
            <button key={q} type="button" onClick={() => void send(q, false)} className="min-h-11 rounded-full border border-border bg-background px-4 py-2 text-left text-sm transition-colors hover:border-primary/60 hover:bg-primary/[0.06] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{q}</button>
          ))}
        </div>
      )}
      <div ref={end} className="scroll-mb-64" />

      {!c.chatAi.allowed ? <div className="mt-7">{c.chatAi.available ? <ChatConsent id={c.id} /> : (
        <p role="status" className="border-l-2 border-warn pl-4 leading-relaxed">{T("The chat cannot answer right now. You can still read it and download the PDF.", "চ্যাট এখন উত্তর দিতে পারছে না। আগের কথা পড়া আর PDF নামানো যাবে।")}</p>
      )}</div> : (
        // The box stays in reach however long the talk gets.
        <div className="sticky bottom-0 z-20 mt-auto bg-background pt-5 pb-3">
          <form className="rounded-2xl border border-border bg-card p-3 shadow-lg shadow-black/10 transition-colors focus-within:border-primary/60" onSubmit={(e) => { e.preventDefault(); void send(text, fromStore); }}>
            <div role="group" aria-label={T("What are you giving?", "কী দিচ্ছেন?")} className="grid grid-cols-2 rounded-lg bg-background p-0.5 sm:inline-grid">
              {[true, false].map((store) => (
                <button
                  key={String(store)} type="button" aria-pressed={fromStore === store} disabled={!!sending} onClick={() => { setFromStore(store); box.current?.focus(); }}
                  className={cn("min-h-11 rounded-md px-4 text-sm transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-9", fromStore === store ? "bg-secondary font-medium" : "text-muted-foreground hover:text-foreground")}
                >
                  {store ? T("Their reply", "ওদের উত্তর") : T("My question", "আমার প্রশ্ন")}
                </button>
              ))}
            </div>
            {failed && <p role="alert" className="mt-3 border-l-2 border-risk pl-3 leading-relaxed">{failed}</p>}
            <div className="mt-2 flex items-end gap-2">
              <Textarea
                ref={box} aria-label={fromStore ? T("Paste their reply", "ওদের উত্তর পেস্ট করুন") : T("Write to the case chat", "কেস চ্যাটে লিখুন")}
                rows={1} maxLength={4000} value={text} disabled={!!sending} className="max-h-[min(14rem,30dvh)] min-h-12 min-w-0 flex-1 resize-none border-transparent bg-transparent px-2 text-base focus-visible:border-transparent focus-visible:ring-0 disabled:bg-transparent dark:bg-transparent dark:disabled:bg-transparent"
                placeholder={sending ? T("Wait for the answer…", "উত্তরের জন্য অপেক্ষা করুন…") : fromStore ? T("Paste what they wrote", "ওরা যা লিখেছে, পেস্ট করুন") : T("Ask about this case", "এই কেস নিয়ে জিজ্ঞেস করুন")}
                onChange={(e) => { setText(e.target.value); setFailed(null); }}
                // Enter sends with a keyboard. On a phone it starts a new line, and Bangla typing tools keep it for themselves.
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && (e.metaKey || e.ctrlKey || matchMedia("(pointer: fine)").matches)) { e.preventDefault(); void send(text, fromStore); } }}
              />
              <Button type="submit" size="lg" className="h-12 shrink-0 px-4 text-base sm:px-5" aria-label={T("Send", "পাঠান")} disabled={!text.trim() || !!sending}><SendHorizontal aria-hidden className="size-5" /><span className="max-sm:hidden">{T("Send", "পাঠান")}</span></Button>
            </div>
          </form>
          <p className="mt-2 px-1 text-sm text-muted-foreground">{T("Never write a PIN, OTP or password here.", "এখানে পিন, ওটিপি বা পাসওয়ার্ড লিখবেন না।")}</p>
        </div>
      )}
    </div>
  );
}

/** Before the first message: what the chat already knows, so nobody explains the case twice. */
function Welcome({ c }: { c: CaseView }) {
  const { T, fmt } = useI18n();
  const files = c.evidence.length;
  return (
    <div className="rounded-2xl border border-border bg-card px-5 py-5 leading-relaxed sm:px-6">
      <h2 className="text-xl">{T("I have read your case", "আপনার কেসটা আমার পড়া আছে")}</h2>
      <p className="mt-1.5 text-muted-foreground">
        {files > 0
          ? fmt(T("I know what happened, your {files} and your letters. You do not have to explain again.", "কী হয়েছে, আপনার {files} আর চিঠিগুলো আমি জানি। আবার বোঝাতে হবে না।"), { files: fmt(files === 1 ? T("one piece of proof", "একটি প্রমাণ") : T("{n} pieces of proof", "{n}টি প্রমাণ"), { n: files }) })
          : T("I know what happened and your letters. You do not have to explain again.", "কী হয়েছে আর আপনার চিঠিগুলো আমি জানি। আবার বোঝাতে হবে না।")}
      </p>
      <p className="mt-3">{T("Did they answer? Paste it below. I will say what it means, check it against your proof and give you the next step.", "ওরা কি উত্তর দিয়েছে? নিচে পেস্ট করুন। মানে কী, আপনার প্রমাণের সঙ্গে মেলে কি না, আর এরপর কী করবেন, বলে দেব।")}</p>
    </div>
  );
}

/** Says at once that it is working, and says so again when it takes long. */
function Thinking() {
  const { T } = useI18n();
  const [long, setLong] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLong(true), 9000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status" className="w-full max-w-md rounded-2xl rounded-bl-sm border border-border bg-card px-5 py-4">
      <BusyInline label={long ? T("Still working. The AI is slow right now…", "এখনো কাজ চলছে। এআই এই মুহূর্তে ধীর…") : T("Reading it with your case…", "আপনার কেসের সঙ্গে মিলিয়ে পড়ছে…")} />
      <div aria-hidden className="mt-4 grid gap-2.5 motion-safe:animate-pulse">
        <span className="h-2.5 w-full rounded-full bg-muted" />
        <span className="h-2.5 w-4/5 rounded-full bg-muted" />
        <span className="h-2.5 w-3/5 rounded-full bg-muted" />
      </div>
    </div>
  );
}
