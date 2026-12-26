"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toBnDigits } from "@/lib/bn-format";
import { useI18n } from "@/lib/i18n/context";
import { lastCase, onLastCase, wantSolve } from "@/lib/last-case";

export function SolveStart() {
  const { T, lang } = useI18n();
  const id = useSyncExternalStore(onLastCase, lastCase, () => null);
  const steps = [
    [T("Show what happened", "কী হয়েছে, দেখান"), T("A few screenshots, or your own words.", "কয়েকটা স্ক্রিনশট, বা নিজের কথায়।")],
    [T("Do one thing at a time", "একবারে একটা কাজ"), T("You get the words to send. When they answer, paste it. AI says what it means and what comes next.", "কী লিখে পাঠাবেন, তৈরি পাবেন। ওরা উত্তর দিলে পেস্ট করুন। মানে কী আর এরপর কী, এআই বলে দেবে।")],
    [T("Not solved? Complain with everything ready", "সমাধান না হলে, সব কাগজসহ অভিযোগ"), T("All your papers in one download, and the government’s complaint website.", "সব কাগজ একসঙ্গে নামান, আর সরকারের অভিযোগের ওয়েবসাইট।")],
  ];
  return (
    <div>
      <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground"><Sparkles className="size-7" /></span>
      <h1 className="mt-6 text-4xl leading-tight text-balance sm:text-5xl">{T("Solve it with AI", "এআই দিয়ে সমাধান করুন")}</h1>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted-foreground">{T("Got the wrong product? It stays with you, step by step, until you have your money or your complaint is in.", "ভুল পণ্য পেয়েছেন? টাকা ফেরত পাওয়া বা অভিযোগ জমা দেওয়া পর্যন্ত ধাপে ধাপে সঙ্গে থাকবে।")}</p>
      <ol className="mt-9 grid gap-6">
        {steps.map(([title, text], i) => (
          <li key={i} className="grid grid-cols-[2.5rem_1fr] gap-x-4">
            <span aria-hidden className="grid size-10 place-items-center rounded-full border-2 border-primary font-serif text-lg text-primary">{lang === "bn" ? toBnDigits(i + 1) : i + 1}</span>
            <span><span className="block pt-1 text-lg font-medium">{title}</span><span className="mt-0.5 block leading-relaxed text-muted-foreground">{text}</span></span>
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-wrap gap-3">
        {id && <Button size="lg" className="h-14 sm:h-14 px-7 text-lg max-sm:w-full" nativeButton={false} render={<Link href={`/case/${id}/solve`} />}>{T("Go on with my case", "আমার কেস এগিয়ে নিই")}<ArrowRight aria-hidden /></Button>}
        <Button size="lg" variant={id ? "outline" : "default"} className="h-14 sm:h-14 px-7 text-lg max-sm:w-full" nativeButton={false} render={<Link href="/demo?own=1" onClick={() => wantSolve(true)} />}>{id ? T("Start a new case", "নতুন কেস শুরু করি") : T("Start now", "এখনই শুরু করুন")}{!id && <ArrowRight aria-hidden />}</Button>
      </div>
      <Link href="/demo" onClick={() => wantSolve(true)} className="mt-4 inline-flex min-h-11 items-center rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{T("Try it with a made-up case first", "আগে একটা বানানো ঘটনা দিয়ে দেখি")}</Link>
    </div>
  );
}
