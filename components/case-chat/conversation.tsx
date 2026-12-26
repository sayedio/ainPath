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
    try {
      rememberCase(await askChat(c.id, { ...ask, lang }));
      setText("");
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

  return (
    <div className="mt-7">
      {count > 0 || sending ? (
        <ol aria-label={T("Messages", "বার্তা")} className="grid gap-6">
          {chat.map((m, i) => (
            <li key={m.id} ref={i === count - 1 ? last : undefined} className="min-w-0 scroll-mt-24">
              <ChatBubble
                c={c} m={m} busy={!!busy} canUndo={m.id === lastConfirmed}
                onAct={(action) => void run(action, () => actInChat(c.id, { messageId: m.id, action }))}
              />
              {m.id === lastConfirmed && (
                <Button type="button" variant="outline" className="mt-3 h-11 max-sm:w-full" disabled={making} onClick={onPdf}><FileDown aria-hidden />{T("Download the updated PDF", "নতুন PDF নামান")}</Button>
              )}
            </li>
          ))}
          {sending && (
            <>
              <li><ChatBubble c={c} m={{ id: "sending", role: "user", at: "", text: sending.text, ...(sending.fromStore ? { storeText: sending.text } : {}) }} /></li>
              <li role="status" className="w-fit rounded-2xl rounded-bl-sm border border-border bg-card px-5 py-4"><BusyInline label={T("Reading it with your case. This can take up to a minute…", "আপনার কেসের সঙ্গে মিলিয়ে পড়ছে। এক মিনিট পর্যন্ত লাগতে পারে…")} /></li>
            </>
          )}
        </ol>
      ) : null}
      <div ref={end} className="scroll-mb-8" />

      {!c.chatAi.allowed ? (c.chatAi.available ? <ChatConsent id={c.id} /> : (
        <p role="status" className="mt-7 border-l-2 border-warn pl-4 leading-relaxed">{T("The chat cannot answer right now. You can still read it and download the PDF.", "চ্যাট এখন উত্তর দিতে পারছে না। আগের কথা পড়া আর PDF নামানো যাবে।")}</p>
      )) : (
        <form className={cn("rounded-2xl border border-border bg-card p-4 sm:p-5", (count > 0 || sending) && "mt-8")} onSubmit={(e) => { e.preventDefault(); void send(text, fromStore); }}>
          <div role="group" aria-label={T("What are you giving?", "কী দিচ্ছেন?")} className="grid grid-cols-2 rounded-lg border border-border p-0.5">
            {[true, false].map((store) => (
              <button
                key={String(store)} type="button" aria-pressed={fromStore === store} disabled={!!sending} onClick={() => setFromStore(store)}
                className={cn("min-h-11 rounded-md px-2 text-sm transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-base", fromStore === store ? "bg-secondary font-medium" : "text-muted-foreground hover:text-foreground")}
              >
                {store ? T("Their reply", "ওদের উত্তর") : T("My question", "আমার প্রশ্ন")}
              </button>
            ))}
          </div>
          <Textarea
            aria-label={fromStore ? T("Paste their reply", "ওদের উত্তর পেস্ট করুন") : T("Write to the case chat", "কেস চ্যাটে লিখুন")}
            rows={3} maxLength={4000} value={text} disabled={!!sending} className="mt-3 max-h-72 bg-background text-base"
            placeholder={fromStore ? T("Paste only what the shop, Daraz, bKash or the bank wrote.", "দোকান, দারাজ, বিকাশ বা ব্যাংক যা লিখেছে, শুধু সেটা পেস্ট করুন।") : T("For example: They replied this. What now?", "যেমন: ওরা এই উত্তর দিয়েছে। এখন কী করব?")}
            onChange={(e) => { setText(e.target.value); setFailed(null); }}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void send(text, fromStore); } }}
          />
          {failed && <p role="alert" className="mt-3 border-l-2 border-risk pl-3 leading-relaxed">{failed}</p>}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="min-w-0 flex-1 basis-52 text-sm text-muted-foreground">{T("Never write a PIN, OTP or password here.", "এখানে পিন, ওটিপি বা পাসওয়ার্ড লিখবেন না।")}</p>
            <Button type="submit" size="lg" className="h-12 px-6 text-base max-sm:w-full" disabled={!text.trim() || !!sending}><SendHorizontal aria-hidden />{T("Send", "পাঠান")}</Button>
          </div>
        </form>
      )}
      {c.chatAi.allowed && !sending && (
        <div className="mt-3 flex flex-wrap gap-2">
          {quick.map((q) => (
            <button key={q} type="button" onClick={() => void send(q, false)} className="min-h-11 rounded-lg border border-border bg-background px-3.5 py-2 text-left text-sm transition-colors hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{q}</button>
          ))}
        </div>
      )}
    </div>
  );
}
