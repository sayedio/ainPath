"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AiNote } from "@/components/ai-note";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { ClaimCheck } from "@/components/desk/claim-check";
import { Stamp } from "@/components/stamp";
import { Button } from "@/components/ui/button";
import { useCase } from "@/hooks/use-case";
import { bnPages, toBnDigits } from "@/lib/bn-format";
import { useI18n } from "@/lib/i18n/context";
import { authorityTitle } from "@/lib/labels";
import { caseChat } from "@/lib/rules";

/** What each side can say, and what each can show. Then the traps in the shop's own terms. */
export default function BothSidesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, bi, T, lang } = useI18n();
  const num = (n: number) => (lang === "bn" ? toBnDigits(n) : n);
  const { data: c, loading, error } = useCase(id);

  if (loading) return <CaseLoading />;
  if (error || !c) return <CaseMissing />;

  const analysis = c.analysis;
  if (!analysis)
    return (
      <div className="mx-auto max-w-xl py-12 text-center">
        <h1 className="text-3xl">{T("Nothing to compare yet", "মেলানোর মতো কিছু এখনো নেই")}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{T("First check what we understood.", "আগে দেখে নিন আমরা ঠিক বুঝেছি কি না।")}</p>
        <Button size="lg" className="mt-6 h-12 px-6 text-base" nativeButton={false} render={<Link href={`/case/${id}/desk`} />}>{T("Check it", "দেখে নিন")}</Button>
      </div>
    );

  const chat = caseChat(c);
  const value = (k: string) => c.facts.find((f) => f.key === k)?.value || undefined;

  return (
    <div className="mx-auto max-w-5xl">
      <Link href={`/case/${id}/roadmap`} className="inline-flex min-h-11 items-center gap-2 rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        <ArrowLeft aria-hidden className="size-4" />{T("Back to what to do", "কী করবেন, সেখানে ফিরে যান")}
      </Link>
      <h1 className="mt-2 text-3xl sm:text-4xl">{T("Both sides", "দুই পক্ষের কথা")}</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{T("What you can say, what the seller can say, and what each of you can show.", "আপনি কী বলতে পারেন, বিক্রেতা কী বলতে পারে, আর কার হাতে কী প্রমাণ আছে।")}</p>

      <div className="mt-10 grid gap-y-10 md:grid-cols-2 md:divide-x md:divide-border">
        {analysis.positions.map((p) => (
          <section key={p.side} className={p.side === "buyer" ? "md:pr-10" : "md:pl-10"}>
            <h2 className="font-sans text-base font-medium text-primary">{p.side === "buyer" ? T("You", "আপনি") : T("The seller", "বিক্রেতা")}</h2>
            <p className="mt-2 font-serif text-2xl leading-snug text-balance">{bi(p.claim)}</p>
            <h3 className="mt-6 font-sans text-sm text-muted-foreground">{T("What supports it", "পক্ষে যা আছে")}</h3>
            {p.support.length ? (
              <ul className="mt-2 list-disc space-y-2 pl-5 leading-relaxed marker:text-primary">{p.support.map((s, i) => <li key={i} className="whitespace-pre-line">{bi(s)}</li>)}</ul>
            ) : <p className="mt-2">{T("Nothing in your files yet.", "আপনার ফাইলে এখনো কিছু নেই।")}</p>}
            {p.missing.length > 0 && (
              <>
                <h3 className="mt-6 font-sans text-sm text-muted-foreground">{T("What is missing", "যা নেই")}</h3>
                <ul className="mt-2 list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground">{p.missing.map((s, i) => <li key={i}>{bi(s)}</li>)}</ul>
              </>
            )}
            {p.authorityIds.length > 0 && <p className="mt-6 text-sm text-muted-foreground">{T("Law and rules", "আইন ও নিয়ম")}: {p.authorityIds.map((a) => bi(authorityTitle(c.authorities, a))).join(" · ")}</p>}
          </section>
        ))}
      </div>

      <section aria-labelledby="chat" className="mt-14 border-t border-border pt-10">
        <h2 id="chat" className="text-2xl">{T("What the chat shows", "চ্যাটে কী দেখা যায়")}</h2>
        <div className="mt-6 max-w-2xl">
          {chat?.turns.length ? <ClaimCheck claim={value("rejection_reason")} context={value("chat_context")} reading={chat} /> : (
            <p className="text-lg">
              {T("There is no chat in this case yet.", "এই কেসে এখনো কোনো চ্যাট নেই।")}{" "}
              <Link href={`/case/${id}/desk`} className="font-medium text-primary underline underline-offset-4">{T("Add the chat", "চ্যাট যোগ করুন")}</Link>
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="terms" className="mt-14 border-t border-border pt-10">
        <h2 id="terms" className="text-2xl">{T("Watch out for these in the shop’s terms", "দোকানের শর্তে যেগুলো খেয়াল রাখবেন")}</h2>
        {analysis.findings.length === 0 && <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{T("None found. If the shop gave you written terms, add them and we check them.", "কিছু পাওয়া যায়নি। দোকান লিখিত শর্ত দিয়ে থাকলে যোগ করুন, মিলিয়ে দেখব।")}</p>}
        <ul className="mt-4 divide-y divide-border">
          {analysis.findings.map((f) => (
            <li key={f.id} className="grid gap-x-10 gap-y-2 py-6 md:grid-cols-[1fr_1.4fr]">
              <div>
                <p className="font-serif text-xl leading-snug">{bi(f.title)}</p>
                <Stamp tone={f.status === "verified" ? "ok" : f.status === "review" ? "warn" : "review"} className="mt-3">
                  {f.status === "verified" ? t.memo.verified : f.status === "review" ? t.memo.review : t.memo.unresolved}
                </Stamp>
              </div>
              <div>
                <p className="leading-relaxed">{bnPages(bi(f.risk))}</p>
                <p className="mt-2 text-sm text-muted-foreground">{T("Page", "পৃষ্ঠা")} {num(f.anchor.page)} · {f.authorityIds.map((a) => bi(authorityTitle(c.authorities, a))).join(" · ")}</p>
              </div>
            </li>
          ))}
        </ul>
        <Link href={`/case/${id}/memo`} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{T("Read it with every quote and source", "সব উদ্ধৃতি আর সূত্রসহ পড়ুন")}<ArrowRight aria-hidden className="size-4" /></Link>
        <AiNote data={c} className="mt-4 max-w-2xl text-sm text-muted-foreground" />
      </section>
    </div>
  );
}
