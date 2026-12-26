"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, CircleDashed, Copy, Download, ExternalLink, FileText, Pencil, UserRound } from "lucide-react";
import { BusySpinner } from "@/components/busy-overlay";
import { CopyButton } from "@/components/copy-button";
import { NameForm } from "@/components/solve/name-form";
import { PdfButton } from "@/components/solve/pdf-button";
import { TimeLeft } from "@/components/solve/time-left";
import { Words } from "@/components/solve/words";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCaseAction } from "@/hooks/use-case";
import { formatDateDisplay, toBnDigits } from "@/lib/bn-format";
import { fileUrl, patchCase } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import { KIND_LABEL } from "@/lib/labels";
import { COMPLAINT_SITE } from "@/lib/solve";
import type { CaseView } from "@/lib/types";
import { cn } from "@/lib/utils";

const big = "h-14 sm:h-14 px-6 text-lg max-sm:w-full";

/** The last step: all papers together, then the government's website, with what to press there. */
export function ComplaintGuide({ c, words }: { c: CaseView; words: string }) {
  const { T, bi, lang, fmt } = useI18n();
  const { busy, run } = useCaseAction(c.id);
  const [naming, setNaming] = useState(false);
  const [got, setGot] = useState(false);
  const [ref, setRef] = useState("");
  const filed = c.filings?.find((f) => f.target === "dncrp");
  const named = !!c.reporter;
  const noPayment = !c.evidence.some((e) => e.kind === "receipt") && c.facts.find((f) => f.key === "has_receipt")?.value !== "yes";
  const file = (date: string | null, number?: string) => run("filed", () => patchCase(c.id, { filing: { target: "dncrp", date, ...(number ? { ref: number } : {}) } }));

  if (filed)
    return (
      <section aria-labelledby="filed" className="mt-7 rounded-2xl border-2 border-primary/50 bg-primary/[0.06] p-5 sm:p-7">
        <h2 id="filed" className="flex items-center gap-3 text-2xl"><span aria-hidden className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-5" strokeWidth={3} /></span>{T("Your complaint is in", "আপনার অভিযোগ জমা হয়েছে")}</h2>
        <p className="mt-3 text-lg leading-relaxed">{fmt(T("You submitted it on {d}.", "{d} তারিখে জমা দিয়েছেন।"), { d: formatDateDisplay(filed.date, lang) })}{filed.ref && <> {T("Tracking number:", "ট্র্যাকিং নম্বর:")} <strong className="break-all">{filed.ref}</strong></>}</p>
        <p className="mt-2 leading-relaxed text-muted-foreground">{T("Their website says cases are settled within 60 working days. Look there with your tracking number, and keep your phone on for a message about the hearing.", "ওদের ওয়েবসাইটে লেখা, ৬০ কর্মদিবসের মধ্যে নিষ্পত্তি হয়। ট্র্যাকিং নম্বর দিয়ে সেখানে খোঁজ নিন, আর শুনানির বার্তার জন্য ফোন খোলা রাখুন।")}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button size="lg" className={big} nativeButton={false} render={<a href={COMPLAINT_SITE.login} target="_blank" rel="noreferrer" />}>{T("See how it is going", "অগ্রগতি দেখুন")}<ExternalLink aria-hidden /></Button>
          <PdfButton c={c} all size="lg" variant="outline" className={big}><Download aria-hidden />{T("My papers", "আমার কাগজ")}</PdfButton>
        </div>
        <Button variant="ghost" className="mt-2 -ml-2.5 h-11 text-muted-foreground" disabled={!!busy} onClick={() => void file(null)}>{T("I have not submitted it yet", "এখনো জমা দিইনি")}</Button>
      </section>
    );

  return (
    <div className="mt-6">
      <TimeLeft c={c} clock="CRPA_S60_30D" />
      <ol className="mt-8 grid">
        <Task n={1} done={named} title={T("Put in your name and read it", "নিজের নাম বসান, পড়ে নিন")}>
          <Words title={T("Your complaint", "আপনার অভিযোগ")} text={words}>
            <Link href={`/case/${c.id}/export?to=dncrp`} className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"><Pencil aria-hidden className="size-4" />{T("Change it", "লেখা বদলান")}</Link>
          </Words>
          <Button size="lg" variant={named ? "outline" : "default"} className={cn("mt-4", named ? "h-12 px-5 text-base max-sm:w-full" : big)} onClick={() => setNaming(true)}><UserRound aria-hidden />{named ? T("Change my name", "নাম বদলান") : T("Put in my name", "আমার নাম বসান")}</Button>
        </Task>

        <Task n={2} done={got} title={T("Take all your papers", "সব কাগজ একসঙ্গে নিন")}>
          <PdfButton c={c} all size="lg" variant={named && !got ? "default" : "outline"} className={big} before={() => { if (!named) setNaming(true); return named; }} onDone={() => setGot(true)}><Download aria-hidden />{T("Download everything", "সব একসঙ্গে নামান")}</PdfButton>
          <p className="mt-3 text-sm text-muted-foreground">{T("One ZIP file. Open it, and inside are:", "একটা ZIP ফাইল। খুললে ভেতরে পাবেন:")}</p>
          <ul className="mt-2 divide-y divide-border rounded-2xl border border-border bg-card">
            {[T("The complaint, ready to paste", "অভিযোগের লেখা, পেস্ট করার জন্য তৈরি"), T("Your whole case in one PDF", "এক PDF-এ পুরো কেস")].map((x) => <li key={x} className="flex min-h-13 items-center gap-3 px-4 py-2"><FileText aria-hidden className="size-5 shrink-0 text-primary" />{x}</li>)}
            {c.evidence.map((e) => (
              <li key={e.id} className="flex min-h-13 items-center gap-3 px-4 py-2">
                <Check aria-hidden className="size-5 shrink-0 text-primary" />
                <span className="min-w-0 flex-1">{bi(KIND_LABEL[e.kind])} <span className="block text-sm break-all text-muted-foreground">{e.filename}</span></span>
                <a href={fileUrl(c.id, e.id)} target="_blank" rel="noreferrer" aria-label={fmt(T("Look at {f}", "{f} দেখুন"), { f: e.filename })} className="inline-flex min-h-11 items-center rounded-sm px-2 text-sm font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{T("Look", "দেখুন")}</a>
              </li>
            ))}
            {noPayment && (
              <li className="flex min-h-13 items-center gap-3 px-4 py-2">
                <CircleDashed aria-hidden className="size-5 shrink-0 text-warn" />
                <span className="min-w-0 flex-1">{T("Proof of payment", "টাকা দেওয়ার প্রমাণ")} <span className="block text-sm text-muted-foreground">{T("Missing. The complaint is weaker without it.", "নেই। এটা ছাড়া অভিযোগ দুর্বল হয়।")}</span></span>
                <Link href={`/case/${c.id}/desk`} className="inline-flex min-h-11 items-center rounded-sm px-2 text-sm font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{T("Add it", "যোগ করুন")}</Link>
              </li>
            )}
          </ul>
        </Task>

        <Task n={3} title={T("Submit it on the government’s website", "সরকারের ওয়েবসাইটে জমা দিন")}>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" variant={got ? "default" : "outline"} className={big} nativeButton={false} render={<a href={COMPLAINT_SITE.home} target="_blank" rel="noreferrer" />}>{T("Open the complaint website", "অভিযোগের ওয়েবসাইট খুলুন")}<ExternalLink aria-hidden /></Button>
            {named
              ? <CopyButton size="lg" variant="outline" className={big} text={words} label={T("Copy the complaint", "অভিযোগ কপি করুন")} />
              : <Button size="lg" variant="outline" className={big} onClick={() => setNaming(true)}><Copy aria-hidden />{T("Copy the complaint", "অভিযোগ কপি করুন")}</Button>}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{fmt(T("{site}, from the consumer directorate. Free of charge.", "{site}, ভোক্তা অধিদপ্তরের ওয়েবসাইট। কোনো টাকা লাগে না।"), { site: "www.dncrp.com" })}</p>
          <ol className={cn("mt-4 grid gap-2 pl-6 leading-relaxed marker:font-medium marker:text-primary", lang === "bn" ? "list-[bengali]" : "list-decimal")}>
            <li><a href={COMPLAINT_SITE.register} target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-4">{T("Register", "নিবন্ধন করুন")}</a>{T(" with your own mobile number, then log in.", ", নিজের মোবাইল নম্বর দিয়ে। তারপর লগইন করুন।")}</li>
            <li>{T("Go to the new complaint section and press “আবেদন করুন” (Apply).", "নতুন অভিযোগের অংশে গিয়ে “আবেদন করুন” চাপুন।")}</li>
            <li>{T("Paste the complaint. Write the seller’s name and address.", "অভিযোগের লেখাটা পেস্ট করুন। বিক্রেতার নাম-ঠিকানা লিখুন।")}</li>
            <li>{T("Attach your pictures from the ZIP and submit.", "ZIP থেকে ছবিগুলো সঙ্গে দিয়ে জমা দিন।")}</li>
            <li>{T("Write down the tracking number they give you.", "ওরা যে ট্র্যাকিং নম্বর দেবে, লিখে রাখুন।")}</li>
          </ol>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{T("Stuck? Call their hotline: ", "আটকে গেলে ওদের হটলাইনে ফোন করুন: ")}<a href="tel:16121" className="font-medium text-primary underline underline-offset-4">{lang === "bn" ? toBnDigits(16121) : "16121"}</a></p>
        </Task>

        <Task n={4} last title={T("Tell us when it is in", "জমা দিলে জানান")}>
          <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); void file(c.today, ref.trim()); }}>
            <label className="min-w-0 flex-1 basis-56 text-sm text-muted-foreground">{T("Tracking number, if you have it", "ট্র্যাকিং নম্বর, থাকলে")}<Input value={ref} maxLength={80} onChange={(e) => setRef(e.target.value)} className="mt-1 h-14 sm:h-14 text-base text-foreground" /></label>
            <Button type="submit" size="lg" variant="outline" className={big} disabled={!!busy}>{busy === "filed" && <BusySpinner className="size-4" />}{T("I submitted it", "জমা দিয়েছি")}</Button>
          </form>
        </Task>
      </ol>
      <NameForm c={c} open={naming} onOpenChange={setNaming} />
    </div>
  );
}

function Task({ n, title, done, last, children }: { n: number; title: string; done?: boolean; last?: boolean; children: ReactNode }) {
  const { lang } = useI18n();
  return (
    <li className={cn("relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 sm:gap-x-5", !last && "pb-10")}>
      {!last && <span aria-hidden className={cn("absolute top-9 bottom-0 left-[1.0625rem] w-0.5", done ? "bg-primary" : "bg-border")} />}
      <span aria-hidden className={cn("z-10 grid size-9 place-items-center rounded-full border-2 border-primary font-serif text-lg", done ? "bg-primary text-primary-foreground" : "bg-background text-primary")}>{done ? <Check className="size-5" strokeWidth={3} /> : lang === "bn" ? toBnDigits(n) : n}</span>
      <div className="min-w-0"><h2 className="pt-0.5 text-xl leading-snug sm:text-2xl">{title}</h2><div className="mt-4 max-sm:-ml-12 max-sm:relative max-sm:bg-background">{children}</div></div>
    </li>
  );
}
