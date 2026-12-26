"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Check, Moon, Sparkles, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { BrandMark } from "@/components/brand";
import { SolveBanner } from "@/components/solve/banner";
import { Button } from "@/components/ui/button";
import { useCase } from "@/hooks/use-case";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "desk", en: "What happened", bn: "কী হয়েছে", pages: ["desk"] },
  { id: "roadmap", en: "What to do", bn: "কী করবেন", pages: ["roadmap", "compare", "memo"] },
  { id: "export", en: "Letter and papers", bn: "চিঠি ও কাগজ", pages: ["export"] },
] as const;

/** The frame around one case: three stops on one line, always in the same place. */
export function CaseShell({ caseId, children }: { caseId: string; children: React.ReactNode }) {
  const { t, T, lang, setLang } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { data } = useCase(caseId);

  // A new step always starts at its top, never under the header.
  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  const segment = pathname.split("/").pop() || "desk";
  const at = Math.max(0, STEPS.findIndex((s) => (s.pages as readonly string[]).includes(segment)));
  const open = !!data?.analysis;

  // "Solve with AI" is a place of its own: no steps above it, only the way back.
  const solving = segment === "solve" || segment === "chat";
  const switches = (
    <>
      <Button type="button" variant="ghost" size="sm" className="h-10" onClick={() => setLang(lang === "bn" ? "en" : "bn")}>
        {solving ? <><span className="sm:hidden">{lang === "bn" ? "EN" : "বাং"}</span><span className="max-sm:hidden">{lang === "bn" ? "English" : "বাংলা"}</span></> : lang === "bn" ? "English" : "বাংলা"}
      </Button>
      <Button type="button" variant="ghost" size="icon" className="size-10" aria-label={t.nav.theme} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
        <Sun className="size-4 dark:hidden" />
        <Moon className="hidden size-4 dark:block" />
      </Button>
    </>
  );

  if (solving)
    return (
      <div className="flex min-h-full flex-col bg-background">
        <header className="sticky top-0 z-40 border-b border-border bg-background">
          <div className="mx-auto flex h-16 w-full max-w-4xl items-center gap-3 px-5 sm:px-8">
            <span aria-hidden className="grid size-9 shrink-0 max-sm:hidden place-items-center rounded-lg bg-primary text-primary-foreground"><Sparkles className="size-5" /></span>
            <p className="min-w-0 flex-1 truncate font-serif text-lg font-semibold">{T("Solve with AI", "এআই দিয়ে সমাধান")}</p>
            <div className="flex items-center sm:gap-1">
              {switches}
              <Button variant="ghost" size="sm" className="h-10" nativeButton={false} render={<Link href={`/case/${caseId}/${open ? "roadmap" : "desk"}`} />}>{T("My case", "আমার কেস")}</Button>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-7 sm:px-8 sm:py-12">{children}</main>
        <p className="border-t border-border/60 px-5 py-4 text-center text-sm text-muted-foreground sm:px-8">{t.nav.footerCase}</p>
      </div>
    );

  return (
    <div className="flex min-h-full flex-col bg-background">
      {/* On a phone only the stops stay in view while scrolling. */}
      <header className="sticky -top-14 z-40 border-b border-border bg-background lg:top-0">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-[1fr_auto] items-center gap-x-4 px-5 sm:px-8 lg:grid-cols-[auto_1fr_auto]">
          <div className="flex h-14 items-center lg:h-16"><BrandMark size="sm" className="!text-foreground" /></div>
          <div className="flex items-center gap-1 lg:order-3">
            {switches}
            <Button type="button" variant="ghost" size="sm" className="h-10" onClick={() => router.push("/")}>{T("Leave", "বেরিয়ে যান")}</Button>
          </div>
          <nav aria-label={T("Steps", "ধাপ")} className="col-span-2 lg:order-2 lg:col-span-1 lg:justify-self-center">
            <ol className="grid grid-cols-3 sm:flex sm:items-center">
              {STEPS.map((s, i) => {
                const active = i === at, reachable = i === 0 || open;
                const inner = (
                  <>
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors duration-200",
                        i < at ? "border-primary bg-primary text-primary-foreground" : active ? "border-primary bg-background" : "border-border bg-background",
                      )}
                    >
                      {i < at ? <Check className="size-3" strokeWidth={3.5} /> : active && <span className="size-2 rounded-full bg-primary" />}
                    </span>
                    {T(s.en, s.bn)}
                  </>
                );
                const cls = "relative z-10 flex h-[4.5rem] flex-col items-center justify-start pt-2 sm:justify-center sm:pt-0 gap-1.5 rounded-sm px-0.5 text-center text-xs leading-tight sm:leading-none sm:whitespace-nowrap sm:h-12 sm:flex-row sm:gap-2 sm:text-[0.9375rem] lg:h-16 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";
                return (
                  <li key={s.id} className={cn("relative grid min-w-0 sm:flex sm:items-center", i > 0 && "sm:flex-1 lg:flex-none")}>
                    {i > 0 && <span aria-hidden className={cn("absolute top-[1.05rem] right-1/2 h-0.5 w-full sm:static sm:mx-3 sm:w-auto sm:min-w-3 sm:flex-1 lg:w-10 lg:flex-none", i <= at ? "bg-primary" : "bg-border")} />}
                    {reachable ? (
                      <Link href={`/case/${caseId}/${s.id}`} aria-current={active ? "step" : undefined} className={cn(cls, active ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground")}>{inner}</Link>
                    ) : (
                      <span className={cn(cls, "text-muted-foreground/70")}>{inner}</span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-7 sm:px-8 sm:py-11">
        {open && segment !== "desk" && <SolveBanner href={`/case/${caseId}/solve`} className="mb-8 sm:mb-11" />}
        {children}
      </main>

      <p className="border-t border-border/60 px-5 py-4 text-center text-sm text-muted-foreground sm:px-8">{t.nav.footerCase}</p>
    </div>
  );
}

export function StepNav({ caseId, back, next, nextLabel, nextDisabled, onNext }: {
  caseId: string;
  back?: string;
  next?: string;
  nextLabel?: string;
  nextDisabled?: boolean;
  /** return false to stay on this step */
  onNext?: () => void | boolean | Promise<void | boolean>;
}) {
  const { t } = useI18n();
  const router = useRouter();

  return (
    <div className="mt-10 flex items-center justify-between gap-3 border-t border-border/70 pt-6">
      {back ? (
        <Button variant="ghost" size="lg" className="h-11 px-4" nativeButton={false} render={<Link href={`/case/${caseId}/${back}`} />}>
          {t.steps.back}
        </Button>
      ) : (
        <span />
      )}
      {next || onNext ? (
        <Button
          size="lg"
          className="h-12 px-6 text-base"
          disabled={nextDisabled}
          onClick={async () => {
            if (onNext && (await onNext()) === false) return;
            if (next) router.push(`/case/${caseId}/${next}`);
          }}
        >
          {nextLabel ?? t.steps.next}
        </Button>
      ) : null}
    </div>
  );
}
