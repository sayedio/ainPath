"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, ExternalLink, FileDown, MessagesSquare, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { BusyInline, BusyOverlay } from "@/components/busy-overlay";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { LetterCard } from "@/components/letter-card";
import { ReporterDetailsModal } from "@/components/reporter-details-modal";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCase, useCaseAction } from "@/hooks/use-case";
import { deleteCase, exportUrl, patchCase } from "@/lib/client";
import { useI18n } from "@/lib/i18n/context";
import { factDisplay } from "@/lib/labels";
import { setLastCase } from "@/lib/last-case";
import { nextAction } from "@/lib/next-action";
import type { LetterTarget, ReporterDetails } from "@/lib/types";

const TARGETS: LetterTarget[] = ["platform", "seller", "dncrp"];

/** Every paper this case gives: the letters first, then one PDF to print or hand to somebody. */
export default function PapersPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ to?: string | string[] }> }) {
  const { id } = use(params);
  const to = TARGETS.find((x) => x === use(searchParams).to);
  const { t, T, lang } = useI18n();
  const E = t.export;
  const router = useRouter();
  const { data, loading, error } = useCase(id);
  const { busy, run } = useCaseAction(id);
  const [redact, setRedact] = useState(false);
  const [naming, setNaming] = useState(false);
  const [making, setMaking] = useState(false);
  const [askDelete, setAskDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (loading) return <CaseLoading />;
  if (error || !data) return <CaseMissing />;

  if (!data.analysis)
    return (
      <div className="mx-auto max-w-xl py-12 text-center">
        <h1 className="text-3xl">{T("Your letters are not ready yet", "চিঠি এখনো তৈরি হয়নি")}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{T("First check what we understood. The letters are written from that.", "আগে দেখে নিন আমরা ঠিক বুঝেছি কি না। সেখান থেকেই চিঠি লেখা হয়।")}</p>
        <Button size="lg" className="mt-6 h-12 px-6 text-base" nativeButton={false} render={<Link href={`/case/${id}/desk`} />}>{T("Check it", "দেখে নিন")}</Button>
      </div>
    );

  const action = nextAction(data, data.roadmap).do;
  const approved = !!data.approvedAt;

  async function makePdf(reporter: ReporterDetails) {
    setMaking(true);
    try {
      if (!(await run("who", () => patchCase(id, { reporter })))) return;
      const res = await fetch(exportUrl(id, "report", "pdf", { lang, redact, download: true }));
      if (!res.ok) throw new Error("pdf-failed");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `ainpath-${data!.caseCode ?? id}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNaming(false);
    } catch {
      toast.error(T("The PDF could not be made. Try once more.", "PDF তৈরি করা যায়নি। আরেকবার চেষ্টা করুন।"));
    } finally {
      setMaking(false);
    }
  }

  async function remove() {
    setAskDelete(false);
    setDeleting(true);
    try {
      await deleteCase(id);
      setLastCase(null);
      toast.success(E.deleted);
      router.push("/");
    } catch {
      toast.error(T("It could not be deleted. Check your internet and try again.", "মোছা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"));
      setDeleting(false);
    }
  }

  const summary = "flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-3 text-lg hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden";
  const chevron = <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/case/${id}/roadmap`} className="inline-flex min-h-11 items-center gap-2 rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        <ArrowLeft aria-hidden className="size-4" />{T("Back to what to do", "কী করবেন, সেখানে ফিরে যান")}
      </Link>
      <h1 className="mt-2 text-3xl sm:text-4xl">{T("Letters and papers", "চিঠি ও কাগজ")}</h1>
      <p className="mt-3 text-lg text-muted-foreground">{T("Written from what you told us. Read it, change it, copy it. You send it yourself.", "আপনার দেওয়া তথ্য থেকে লেখা। পড়ুন, দরকার হলে বদলান, কপি করুন। পাঠাবেন আপনি নিজে।")}</p>

      <div className="mt-8"><LetterCard data={data} first={to ?? (action.kind === "copy" ? action.target : undefined)} /></div>

      <section aria-labelledby="pdf" className="mt-14 border-t border-border pt-10">
        <h2 id="pdf" className="text-2xl">{T("Everything in one PDF", "সব একসঙ্গে, এক PDF-এ")}</h2>
        <p className="mt-2 leading-relaxed text-muted-foreground">{T("What happened, the dates, the letter and the list of proof. To print, or to attach to a complaint.", "কী হয়েছে, তারিখ, চিঠি আর প্রমাণের তালিকা। ছাপাতে পারেন, অভিযোগের সঙ্গেও দিতে পারেন।")}</p>
        <div className="mt-5 grid gap-1">
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <Checkbox checked={approved} disabled={!!busy} onCheckedChange={(v) => void run("approve", () => patchCase(id, { approved: v === true }))} />
            <span>{T("I have read the letter and the details. They are right.", "চিঠি আর তথ্যগুলো পড়েছি। সব ঠিক আছে।")}</span>
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <Checkbox checked={redact} onCheckedChange={(v) => setRedact(v === true)} />
            <span>{T("Hide phone and order numbers in it", "ফোন আর অর্ডার নম্বর ঢেকে দিন")}</span>
          </label>
        </div>
        <Button size="lg" variant="outline" className="mt-4 h-12 px-6 text-base max-sm:w-full" disabled={!approved || making} onClick={() => setNaming(true)}>
          <FileDown aria-hidden />{T("Make the PDF", "PDF তৈরি করুন")}
        </Button>
        {!approved && <p className="mt-2 text-sm text-muted-foreground">{T("Tick the first box to make it.", "প্রথম ঘরে টিক দিলে তৈরি করা যাবে।")}</p>}
      </section>

      <section aria-labelledby="after" className="mt-12 rounded-2xl border border-primary/40 bg-primary/[0.06] p-5 sm:p-7">
        <h2 id="after" className="text-2xl">{T("Sent it? The case goes on", "পাঠিয়েছেন? কেস এখানেই শেষ নয়")}</h2>
        <p className="mt-2 leading-relaxed text-muted-foreground">{T("Paste what they answer in the case chat. It says what it means and what to do next, until this is solved.", "ওরা কী উত্তর দিল, কেস চ্যাটে দিন। মানে কী আর এরপর কী করবেন জানাবে, সমাধান না হওয়া পর্যন্ত।")}</p>
        <Button size="lg" className="mt-4 h-12 px-6 text-base max-sm:w-full" nativeButton={false} render={<Link href={`/case/${id}/chat`} />}><MessagesSquare aria-hidden />{T("Open the case chat", "কেস চ্যাট খুলুন")}</Button>
      </section>

      <section aria-label={T("More", "আরও")} className="mt-12 divide-y divide-border border-y border-border">
        <details className="group">
          <summary className={summary}>{T("What the letters are based on", "কোন তথ্য থেকে লেখা")}{chevron}</summary>
          <dl className="grid gap-x-10 gap-y-4 pt-1 pb-7 sm:grid-cols-2">
            {data.facts.filter((f) => f.value && f.value !== "none").map((f) => (
              <div key={f.key}>
                <dt className="text-sm text-muted-foreground">{t.confirm.ask[f.key]}</dt>
                <dd className="mt-0.5 break-words">{factDisplay(f.key, f.value, lang)}</dd>
              </div>
            ))}
            <div className="sm:col-span-2">
              <dt className="text-sm text-muted-foreground">{T("Your files", "আপনার ফাইল")}</dt>
              <dd className="mt-0.5 break-words">{data.evidence.map((e) => e.filename).join(", ") || T("None", "নেই")}</dd>
            </div>
            <div className="sm:col-span-2"><Link href={`/case/${id}/desk`} className="inline-flex min-h-11 items-center rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{T("Something is wrong. Correct it", "ভুল আছে, ঠিক করি")}</Link></div>
          </dl>
        </details>
        <details className="group">
          <summary className={summary}>{T("Other files, for a lawyer or for your computer", "অন্য ফাইল, আইনজীবী বা কম্পিউটারের জন্য")}{chevron}</summary>
          <ul className="grid gap-4 pt-1 pb-7">
            {([["buyer", E.buyer, E.buyerD], ["index", E.index, E.indexD], ["memo", E.memoDl, E.memoD]] as const).map(([type, title, desc]) => (
              <li key={type} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
                <span className="min-w-0 flex-1 basis-60"><span className="block font-medium">{title}</span><span className="block text-sm text-muted-foreground">{desc}</span></span>
                {approved ? (
                  <span className="flex gap-1">
                    <Button variant="ghost" className="h-11" nativeButton={false} render={<a href={exportUrl(id, type, "html", { lang, redact })} target="_blank" rel="noreferrer" />}>{T("Open", "খুলুন")}<ExternalLink aria-hidden /></Button>
                    <Button variant="ghost" className="h-11" nativeButton={false} render={<a href={exportUrl(id, type, "md", { lang, redact, download: true })} />}>{T("Download", "নামান")}<FileDown aria-hidden /></Button>
                  </span>
                ) : <span className="text-sm text-muted-foreground">{T("Tick “I have read” above first", "আগে ওপরে “পড়েছি” ঘরে টিক দিন")}</span>}
              </li>
            ))}
          </ul>
        </details>
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
        <p className="min-w-0 flex-1 basis-64 text-sm text-muted-foreground">{E.privacyBody}</p>
        <Button variant="ghost" className="h-11 text-risk hover:text-risk" disabled={deleting} onClick={() => setAskDelete(true)}>
          {deleting ? <BusyInline label={E.deleting} /> : <><Trash2 aria-hidden />{T("Delete this case", "এই কেস মুছে ফেলুন")}</>}
        </Button>
      </div>

      <Dialog open={askDelete} onOpenChange={setAskDelete}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">{E.del}?</DialogTitle>
            <DialogDescription className="text-base">{E.delConfirm}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setAskDelete(false)}>{T("Keep the case", "কেস রেখে দিন")}</Button>
            <Button variant="destructive" className="h-11" onClick={() => void remove()}>{T("Delete it", "মুছে ফেলুন")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ReporterDetailsModal open={naming} initial={data.reporter} busy={making} onOpenChange={(o) => { if (!making) setNaming(o); }} onSubmit={makePdf} />
      <BusyOverlay open={making} title={E.reporterGenerating} detail={E.reporterGeneratingD} />
    </div>
  );
}
