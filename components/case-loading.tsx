"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCase } from "@/hooks/use-case";
import { useI18n } from "@/lib/i18n/context";

const Rows = ({ n, picture }: { n: number; picture?: boolean }) => (
  <div className="grid gap-5">
    {Array.from({ length: n }, (_, i) => (
      <div key={i} className="flex items-center gap-4">
        {picture && <Skeleton className="h-16 w-13 shrink-0 rounded-md" />}
        <div className="flex-1"><Skeleton className="h-5 w-3/4" /><Skeleton className="mt-2 h-4 w-1/2" /></div>
      </div>
    ))}
  </div>
);

/** The outline of the screen that is opening, in the same places as the real thing, so nothing jumps. */
export function CaseLoading() {
  const { t } = useI18n();
  const screen = usePathname().split("/").pop();
  return (
    <div aria-busy="true" role="status">
      <span className="sr-only">{t.common.loadingCase}</span>
      {screen === "roadmap" ? (
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div>
            <Skeleton className="h-5 w-28" />
            <Skeleton className="mt-4 h-10 w-full max-w-lg" />
            <Skeleton className="mt-3 h-10 w-2/3 max-w-sm" />
            <Skeleton className="mt-5 h-6 w-full max-w-xl" />
            <Skeleton className="mt-9 h-12 w-40" />
            <Skeleton className="mt-3 h-6 w-full max-w-xl rounded-sm" />
            <Skeleton className="mt-9 h-13 w-full sm:w-64" />
            <Skeleton className="mt-10 h-80 w-full rounded-xl" />
          </div>
          <div className="lg:border-l lg:border-border lg:pl-10"><Skeleton className="mb-6 h-7 w-56" /><Rows n={4} picture /></div>
        </div>
      ) : screen === "solve" ? (
        <div className="mx-auto max-w-2xl">
          <Skeleton className="h-1.5 w-full rounded-full" />
          <Skeleton className="mt-16 h-11 w-full max-w-md" />
          <Skeleton className="mt-4 h-6 w-full max-w-lg" />
          <Skeleton className="mt-8 h-56 w-full rounded-2xl" />
          <Skeleton className="mt-6 h-14 w-full sm:w-56" />
        </div>
      ) : screen === "export" ? (
        <div className="mx-auto max-w-3xl">
          <Skeleton className="h-10 w-60" />
          <Skeleton className="mt-4 h-6 w-full max-w-xl" />
          <Skeleton className="mt-10 h-10 w-72" />
          <Skeleton className="mt-5 h-[34rem] w-full rounded-md" />
        </div>
      ) : screen === "compare" || screen === "memo" ? (
        <div className="mx-auto max-w-5xl">
          <Skeleton className="h-10 w-60" />
          <Skeleton className="mt-4 h-6 w-full max-w-xl" />
          <div className="mt-10 grid gap-10 md:grid-cols-2">{[0, 1].map((i) => <div key={i}><Skeleton className="mb-6 h-16 w-full" /><Rows n={3} /></div>)}</div>
        </div>
      ) : (
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <Skeleton className="h-[36svh] w-full rounded-xl lg:h-[34rem]" />
          <div>
            <Skeleton className="h-9 w-64" />
            <div className="mt-7 grid grid-cols-2 gap-5"><Skeleton className="h-36 rounded-lg sm:h-44" /><Skeleton className="h-36 rounded-lg sm:h-44" /></div>
            <div className="mt-9"><Rows n={3} /></div>
          </div>
        </div>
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
      <h1 className="text-3xl">{failed ? T("Could not open the case", "কেসটি খোলা যায়নি") : T("Case not found", "কেসটি নেই")}</h1>
      <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
        {failed
          ? T("Check your internet and try again. Your case is not lost.", "ইন্টারনেট দেখে আবার চেষ্টা করুন। আপনার কেস হারায়নি।")
          : T("It may have been deleted, or the time you chose for keeping it has ended.", "এটি মুছে ফেলা হয়েছে, অথবা রাখার সময় শেষ হয়ে গেছে।")}
      </p>
      {failed ? (
        <Button size="lg" className="mt-6 h-12 px-6 text-base" onClick={() => void refresh()}>{t.common.retry}</Button>
      ) : (
        <Button size="lg" nativeButton={false} render={<Link href="/demo?own=1" />} className="mt-6 h-12 px-6 text-base">{T("Start again", "নতুন করে শুরু করুন")}</Button>
      )}
    </div>
  );
}
