"use client";

import { use, useState } from "react";
import Link from "next/link";
import { FileDown } from "lucide-react";
import { toast } from "sonner";
import { BusyOverlay } from "@/components/busy-overlay";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { ChatConsent } from "@/components/case-chat/consent";
import { Conversation } from "@/components/case-chat/conversation";
import { NowCard } from "@/components/case-chat/now-card";
import { Button } from "@/components/ui/button";
import { useCase } from "@/hooks/use-case";
import { exportUrl } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";

/** The last stop: what the shop answered, what it means, and what to do until the case is over. */
export default function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { T, lang } = useI18n();
  const { data: c, loading, error } = useCase(id);
  const [making, setMaking] = useState(false);

  if (loading) return <CaseLoading />;
  if (error || !c) return <CaseMissing />;

  async function makePdf() {
    setMaking(true);
    try {
      const res = await fetch(exportUrl(id, "chat", "pdf", { lang, redact: false, download: true }));
      if (!res.ok) throw new Error("pdf-failed");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `ainpath-${c!.caseCode ?? id}-chat.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.error(T("The PDF could not be made. Try once more.", "PDF তৈরি করা যায়নি। আরেকবার চেষ্টা করুন।"));
    } finally {
      setMaking(false);
    }
  }

  const agreed = !!c.consent?.sensitiveDataAck && !c.consent.withdrawnAt;
  const talked = !!c.chat?.length;

  return (
    <div className="grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <header className="min-w-0">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-3xl sm:text-4xl">{T("Case chat", "কেস চ্যাট")}</h1>
          {talked && <Button type="button" variant="outline" className="h-11 shrink-0 px-4 lg:hidden" aria-label={T("Download the PDF of this case", "এই কেসের PDF ফাইল নামান")} disabled={making} onClick={() => void makePdf()}><FileDown aria-hidden />PDF</Button>}
        </div>
        <p className="mt-2 leading-relaxed text-muted-foreground sm:mt-3 sm:text-lg">
          {T("Paste what the shop answered, or ask anything about this case.", "দোকান কী উত্তর দিল, এখানে দিন। এই কেস নিয়ে যা জানতে চান, জিজ্ঞেস করুন।")}
        </p>
      </header>

      {/* On a phone this comes first and stays folded, so the next step is seen before the talk. */}
      <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:border-l lg:border-border lg:pl-10">
        {/* On a low screen the path scrolls, and the PDF button stays in view. */}
        <div className="min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:p-1 lg:-m-1"><NowCard c={c} /></div>
        <section aria-labelledby="chat-pdf" className="hidden shrink-0 border-t border-border pt-4 lg:block">
          <h2 id="chat-pdf" className="text-xl">{T("The case PDF", "কেসের PDF")}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{T("The case, their answers, this chat, the next steps and your proof. AinPath does not send it to anyone.", "কেস, ওদের উত্তর, এই চ্যাট, পরের ধাপ আর প্রমাণ। আইনপথ এটি কাউকে পাঠায় না।")}</p>
          <Button size="lg" variant="outline" className="mt-3 h-11 px-5" disabled={!talked || making} onClick={() => void makePdf()}><FileDown aria-hidden />{T("Download the case PDF", "কেসের PDF নামান")}</Button>
          {!talked && <p className="mt-2 text-sm text-muted-foreground">{T("You can make it after the first message.", "প্রথম বার্তার পর তৈরি করা যাবে।")}</p>}
        </section>
      </aside>

      <div className="flex min-w-0 flex-col lg:min-h-[calc(100dvh-20rem)]">
        {!agreed ? (
          <Notice text={T("First tell us what happened. The chat needs your case to help you.", "আগে কী হয়েছে বলুন। আপনার কেস না জানলে চ্যাট সাহায্য করতে পারবে না।")} id={id} />
        ) : (
          <>
            {!c.analysis && <Notice text={T("You have not finished checking the case. The chat works, but its answers are better after that.", "কেসের তথ্য দেখা এখনো শেষ হয়নি। চ্যাট করা যাবে, তবে আগে ওটা শেষ করলে উত্তর আরও ঠিক হবে।")} id={id} />}
            {c.chatAi.allowed || talked ? <Conversation c={c} onPdf={() => void makePdf()} making={making} /> : c.chatAi.available ? <ChatConsent id={id} /> : (
              <p role="status" className="border-l-2 border-warn pl-4 leading-relaxed">{T("The case chat is not switched on here yet. The rest of your case works as before.", "এখানে কেস চ্যাট এখনো চালু করা হয়নি। কেসের বাকি সব আগের মতোই চলবে।")}</p>
            )}
          </>
        )}
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
          {T("This is information, not a lawyer’s advice. AI can be wrong, so check what matters. The steps and the last dates come from fixed rules. AinPath knows wrong-item orders from Daraz and Facebook pages.", "এটি তথ্য, আইনজীবীর পরামর্শ নয়। এআই ভুল করতে পারে, দরকারি কথা মিলিয়ে নিন। ধাপ আর শেষ তারিখ আসে নির্দিষ্ট নিয়ম থেকে। আইনপথ দারাজ আর ফেসবুক পেজের ভুল পণ্যের কেস জানে।")}
        </p>
      </div>
      <BusyOverlay open={making} title={T("Making your PDF", "PDF তৈরি হচ্ছে")} detail={T("It takes a few seconds.", "কয়েক সেকেন্ড লাগবে।")} />
    </div>
  );
}

function Notice({ text, id }: { text: string; id: string }) {
  const { T } = useI18n();
  return (
    <p className="mb-6 border-l-2 border-warn pl-4 leading-relaxed">
      {text}{" "}
      <Link href={`/case/${id}/desk`} className="font-medium text-primary underline underline-offset-4">{T("Go to the first step", "প্রথম ধাপে যান")}</Link>
    </p>
  );
}
