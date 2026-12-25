"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronDown, ExternalLink } from "lucide-react";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { AuthorityStrengthBadge } from "@/components/common/authority-strength-badge";
import { Stamp } from "@/components/stamp";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCase } from "@/hooks/use-case";
import { bnPages, formatDateDisplay, toBnDigits } from "@/lib/bn-format";
import { fileUrl } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import { lawText } from "@/lib/law-text";
import type { AgentRun, Authority } from "@/lib/types";

const RUNS: Record<AgentRun["agent"], { en: string; bn: string; whatEn: string; whatBn: string }> = {
  intake: { en: "Reads the case", bn: "কেস পড়া", whatEn: "Finds the facts in the story and the files.", whatBn: "লেখা আর ফাইল থেকে তথ্য খুঁজে বের করে।" },
  deadlines: { en: "Counts the days", bn: "দিন গোনা", whatEn: "Works out each last day from a confirmed date.", whatBn: "নিশ্চিত করা তারিখ থেকে শেষ দিন বের করে।" },
  research: { en: "Looks for risks", bn: "ঝুঁকি খোঁজা", whatEn: "Compares the shop’s terms with the law and the rules.", whatBn: "দোকানের শর্ত আইন আর নিয়মের সঙ্গে মেলায়।" },
  review: { en: "Argues against us", bn: "উল্টো যুক্তি", whatEn: "Writes the strongest argument for the other side.", whatBn: "অন্য পক্ষের সবচেয়ে জোরালো যুক্তিটা লেখে।" },
  verify: { en: "Checks every quote", bn: "উদ্ধৃতি মেলানো", whatEn: "Each quote must be in the source, word for word.", whatBn: "প্রতিটি উদ্ধৃতি উৎসে হুবহু থাকতে হবে।" },
  verify_p2: { en: "Checks again, from the start", bn: "শুরু থেকে আবার যাচাই", whatEn: "Judges each risk without seeing the earlier reasoning.", whatBn: "আগের যুক্তি না দেখে প্রতিটি ঝুঁকি আবার বিচার করে।" },
  routes: { en: "Picks the way forward", bn: "পথ ঠিক করা", whatEn: "Decides which office and which step come next.", whatBn: "কোন দপ্তর আর কোন ধাপ আগে, তা ঠিক করে।" },
};

/** The whole case for somebody who checks it: every risk with its page, its law and the best argument against it. */
export default function FullCasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, T, bi, fmt, lang } = useI18n();
  const M = t.memo;
  const { data, loading, error } = useCase(id);
  const [law, setLaw] = useState<Authority | null>(null);
  const num = (n: number) => (lang === "bn" ? toBnDigits(n) : String(n));

  if (loading) return <CaseLoading />;
  if (error || !data) return <CaseMissing />;

  const analysis = data.analysis;
  if (!analysis)
    return (
      <div className="mx-auto max-w-xl py-12 text-center">
        <h1 className="text-3xl">{T("The case is not ready yet", "কেসটি এখনো তৈরি হয়নি")}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{T("First check what we understood.", "আগে দেখে নিন আমরা ঠিক বুঝেছি কি না।")}</p>
        <Button size="lg" className="mt-6 h-12 px-6 text-base" nativeButton={false} render={<Link href={`/case/${id}/desk`} />}>{T("Check it", "দেখে নিন")}</Button>
      </div>
    );

  const byId = new Map(data.authorities.map((a) => [a.id, a]));
  const used = new Set([
    ...analysis.findings.flatMap((f) => f.authorityIds),
    ...analysis.positions.flatMap((p) => p.authorityIds),
    ...data.roadmap.steps.flatMap((s) => s.authorityIds),
  ]);
  const sources = (list: Authority[]) => (
    <ul className="divide-y divide-border">
      {list.map((a) => (
        <li key={a.id}>
          <button type="button" onClick={() => setLaw(a)} className="flex min-h-14 w-full flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-sm py-3 text-left hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <span className="min-w-0 flex-1 basis-64">{lawText(a, lang).title}</span>
            <span className="text-sm text-muted-foreground">{a.textKind === "verbatim" ? T("Official text", "সরকারি পাঠ") : T("Summary, compare with the original", "সারাংশ, মূলের সঙ্গে মেলান")}</span>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <Link href={`/case/${id}/roadmap`} className="inline-flex min-h-11 items-center gap-2 rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        <ArrowLeft aria-hidden className="size-4" />{T("Back to what to do", "কী করবেন, সেখানে ফিরে যান")}
      </Link>
      <h1 className="mt-2 text-3xl sm:text-4xl">{T("The full case, with its sources", "পুরো কেস, উৎসসহ")}</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{T("For a lawyer or a volunteer. We mark risks in the shop’s terms. Whether something is unlawful is for a person to decide.", "আইনজীবী বা স্বেচ্ছাসেবকের জন্য। আমরা দোকানের শর্তে ঝুঁকি দেখাই। কিছু বেআইনি কি না, সেই সিদ্ধান্ত মানুষের।")}</p>

      <section aria-labelledby="risks" className="mt-12">
        <h2 id="risks" className="text-2xl">{T("Risks in the shop’s terms", "দোকানের শর্তে যে ঝুঁকি")}</h2>
        {analysis.findings.length === 0 && <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{T("None found in the files of this case.", "এই কেসের ফাইলে কিছু পাওয়া যায়নি।")}</p>}
        <ol className="mt-2 divide-y divide-border">
          {analysis.findings.map((f) => {
            const strength = f.authorityStrength ?? byId.get(f.authorityIds[0])?.strength;
            return (
              <li key={f.id} className="py-9">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <h3 className="font-serif text-2xl leading-snug">{bi(f.title)}</h3>
                  <Stamp tone={f.status === "verified" ? "ok" : f.status === "review" ? "warn" : "review"}>
                    {f.status === "verified" ? M.verified : f.status === "review" ? M.review : M.unresolved}
                  </Stamp>
                </div>
                <p className="mt-3 max-w-3xl text-lg leading-relaxed">{bnPages(bi(f.risk))}</p>
                <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
                  {bi(f.statusReason)}
                  {f.pass2Verdict === "PASS" && <> {T("The second check agreed.", "দ্বিতীয় যাচাইও একমত।")}</>}
                </p>

                <div className="mt-6 grid gap-x-12 gap-y-7 md:grid-cols-2">
                  <figure className="border-l-2 border-border pl-5">
                    <figcaption className="text-sm text-muted-foreground">{T("The shop’s terms say", "দোকানের শর্তে লেখা")}</figcaption>
                    <blockquote className="mt-2 font-serif text-lg leading-relaxed">“{f.anchor.quote}”</blockquote>
                    <a href={fileUrl(id, f.anchor.evidenceId)} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                      {fmt(T("Page {n}, open the file", "পৃষ্ঠা {n}, ফাইলটি খুলুন"), { n: num(f.anchor.page) })}<ExternalLink aria-hidden className="size-3.5" />
                    </a>
                  </figure>
                  <figure className="border-l-2 border-primary pl-5">
                    <figcaption className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">{T("The law or rule says", "আইন বা নিয়মে আছে")}{strength && <AuthorityStrengthBadge strength={strength} lang={lang} />}</figcaption>
                    <p className="mt-2 text-lg leading-relaxed">{byId.get(f.authorityIds[0]) && lawText(byId.get(f.authorityIds[0])!, lang).meaning}</p>
                    <blockquote lang="en" className="mt-2 leading-relaxed text-muted-foreground">“{f.authorityQuote}”</blockquote>
                    {f.authorityIds.map((a) => byId.get(a)).filter((a) => !!a).map((a) => (
                      <button key={a.id} type="button" onClick={() => setLaw(a)} className="mt-1 flex min-h-11 items-center rounded-sm text-left text-sm text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{lawText(a, lang).title}</button>
                    ))}
                  </figure>
                </div>

                <p className="mt-6 text-sm text-muted-foreground">{T("The best argument against this", "এর সবচেয়ে জোরালো উল্টো যুক্তি")}</p>
                <p className="mt-1 max-w-3xl leading-relaxed">{bi(f.counterpoint)}</p>
                <details className="group mt-3">
                  <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                    {T("What we assumed, and what to check next", "কী ধরে নেওয়া হয়েছে, আর এরপর কী দেখবেন")}<ChevronDown aria-hidden className="size-4 transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <div className="grid max-w-3xl gap-2 pb-2 leading-relaxed text-muted-foreground">
                    <p>{bi(f.assumptions)}</p>
                    <p>{bi(f.nextCheck)}</p>
                    <p className="text-sm">{f.origin === "both" ? M.corroborated : f.origin === "rules" ? M.byRules : M.byModel}</p>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="made" className="mt-8 border-t border-border pt-10">
        <h2 id="made" className="text-2xl">{T("How this was made", "এটি কীভাবে তৈরি হলো")}</h2>
        <ol className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {analysis.runs.map((r, i) => {
            const ai = r.model.includes("/");
            return (
              <li key={r.agent} className="flex gap-4">
                <span aria-hidden className="font-serif text-2xl leading-none text-primary">{num(i + 1)}</span>
                <div>
                  <p className="font-medium">{T(RUNS[r.agent].en, RUNS[r.agent].bn)}</p>
                  <p className="mt-0.5 leading-relaxed text-muted-foreground">{T(RUNS[r.agent].whatEn, RUNS[r.agent].whatBn)}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {ai
                      ? <>{T("AI", "এআই")} · {r.model.split("/").pop()}{r.savedAt && <> · {fmt(T("recorded on {d}", "{d} তারিখে রেকর্ড করা"), { d: formatDateDisplay(r.savedAt.slice(0, 10), lang) })}</>}</>
                      : r.model === "skipped" || r.status === "fallback" ? T("AI was not available here", "এখানে এআই পাওয়া যায়নি") : T("Fixed rules", "নির্দিষ্ট নিয়ম")}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="sources" className="mt-14 border-t border-border pt-10">
        <h2 id="sources" className="text-2xl">{T("Laws and rules used in this case", "এই কেসে ব্যবহার করা আইন ও নিয়ম")}</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">{T("Some are our summaries. Compare those with the official text before you rely on them.", "কিছু উৎস আমাদের সারাংশ। ভরসা করার আগে সরকারি লেখার সঙ্গে মিলিয়ে নিন।")}</p>
        <div className="mt-3">{sources(data.authorities.filter((a) => used.has(a.id)))}</div>
        {data.authorities.some((a) => !used.has(a.id)) && (
          <details className="group border-t border-border">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-3 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
              {T("Other sources AinPath knows", "আইনপথের জানা অন্য উৎস")}<ChevronDown aria-hidden className="size-5 transition-transform duration-200 group-open:rotate-180" />
            </summary>
            {sources(data.authorities.filter((a) => !used.has(a.id)))}
          </details>
        )}
      </section>

      <Sheet open={!!law} onOpenChange={(o) => !o && setLaw(null)}>
        <SheetContent className="overflow-y-auto sm:max-w-md">
          {law && (
            <>
              <SheetHeader>
                <SheetTitle className="pr-8 font-serif text-xl leading-snug">{lawText(law, lang).title}</SheetTitle>
                <SheetDescription>
                  {law.textKind === "verbatim" ? T("Official text", "সরকারি পাঠ") : T("Our summary. Compare it with the original.", "আমাদের সারাংশ। মূলের সঙ্গে মিলিয়ে নিন।")}{" · "}
                  {fmt(T("seen on {d}", "{d} তারিখে দেখা"), { d: formatDateDisplay(law.dateChecked, lang) })}
                </SheetDescription>
              </SheetHeader>
              <div className="grid gap-4 px-4 pb-6">
                <p className="text-lg leading-relaxed">{lawText(law, lang).meaning}</p>
                <blockquote lang="en" className="border-l-2 border-primary pl-4 leading-relaxed whitespace-pre-wrap text-muted-foreground">{lawText(law, lang).passage}</blockquote>
                {lawText(law, lang).needsCheck && <p className="border-l-2 border-warn pl-4">{T("A lawyer should check this one.", "এটি আইনজীবীর দেখা দরকার।")}</p>}
                <a href={law.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 break-all text-primary underline-offset-4 hover:underline">{T("Open the original", "মূল লেখা খুলুন")}<ExternalLink aria-hidden className="size-4 shrink-0" /></a>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
