"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCase } from "@/hooks/use-case";
import { useI18n } from "@/lib/i18n/context";

const card = "rounded-xl border border-border bg-card p-4 sm:p-6";
const Lines = () => (
  <>
    <Skeleton className="h-4 w-1/3" />
    <Skeleton className="mt-3 h-5 w-3/4" />
    <Skeleton className="mt-3 h-4 w-full" />
  </>
);

/** The outline of the screen that is opening, so nothing jumps when the case arrives. */
export function CaseLoading() {
  const { t } = useI18n();
  const screen = usePathname().split("/").pop();
  const box = "rounded-xl border border-border bg-card";
  const wide = screen === "compare" || screen === "export" || screen === "memo";
  return (
    <div aria-busy="true" role="status" className={wide ? undefined : "mx-auto max-w-2xl"}>
      <span className="sr-only">{t.common.loadingCase}</span>
      {screen === "roadmap" ? (
        <>
          <div className="rounded-2xl border border-primary/40 p-6 sm:p-8"><Lines /><Skeleton className="mt-6 h-14 w-full sm:w-64" /></div>
          <Skeleton className="mt-12 h-7 w-24" />
          <Skeleton className="mt-4 h-20 w-full" />
          <div className={`${card} mt-12`}>{[0, 1, 2].map((i) => <div key={i} className="py-3"><Skeleton className="h-5 w-2/3" /></div>)}</div>
        </>
      ) : (
        <>
          {!wide && <><div className="flex h-11 items-center justify-between"><Skeleton className="h-5 w-16" /><Skeleton className="h-5 w-20" /></div><Skeleton className="mt-2 mb-8 h-1.5 w-full" /></>}
          <Skeleton className="h-9 w-2/3 max-w-80" />
          <Skeleton className="mt-3 h-5 w-full max-w-xl" />
          <div className="mt-7">
            {screen === "confirm" ? (
              <div className={`${box} divide-y divide-border px-5`}>
                {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="py-3"><Skeleton className="h-4 w-1/3" /><Skeleton className="mt-2 h-5 w-2/3" /></div>)}
              </div>
            ) : screen === "compare" ? (
              <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <div key={i} className={`${card} min-h-64`}><Lines /><Skeleton className="mt-6 h-20 w-full" /></div>)}</div>
            ) : screen === "documents" ? (
              <><Skeleton className="h-44 w-full rounded-xl" /><div className={`${card} mt-8`}>{[0, 1, 2].map((i) => <div key={i} className="py-3"><Skeleton className="h-5 w-2/3" /></div>)}</div></>
            ) : wide ? (
              <div className={`${card} min-h-96`}><Lines /><Skeleton className="mt-6 h-64 w-full" /></div>
            ) : (
              <div className="grid gap-6">{[0, 1].map((i) => <div key={i}><Skeleton className="h-6 w-32" /><Skeleton className="mt-2 h-14 w-full rounded-lg" /></div>)}</div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** A deleted case and a lost connection need different advice. */
export function CaseMissing() {
  const { t, T } = useI18n();
  const { id } = useParams<{ id: string }>();
  const { error, refresh } = useCase(id);
  const failed = error === "failed";
  return (
    <div className="mx-auto max-w-md py-16 text-center" role="alert">
      <h1 className="text-2xl">{failed ? T("Could not open the case", "কেসটি খোলা যায়নি") : T("Case not found", "কেসটি নেই")}</h1>
      <p className="mt-3 text-muted-foreground">
        {failed
          ? T("Check your internet and try again. Your case is not lost.", "ইন্টারনেট দেখে আবার চেষ্টা করুন। আপনার কেস হারায়নি।")
          : T("It may have been deleted, or the time you chose for keeping it has ended.", "এটি মুছে ফেলা হয়েছে, অথবা রাখার সময় শেষ হয়ে গেছে।")}
      </p>
      {failed ? (
        <Button className="mt-6" onClick={() => void refresh()}>{t.common.retry}</Button>
      ) : (
        <Button nativeButton={false} render={<Link href="/demo?own=1" />} className="mt-6">{t.common.startOver}</Button>
      )}
    </div>
  );
}
