"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const STEPS = ["story", "documents", "confirm", "compare", "roadmap", "export"] as const;

export function CaseShell({
  caseId,
  children,
}: {
  caseId: string;
  children: React.ReactNode;
}) {
  const { t, lang, setLang, fmt } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  // A new step always starts at its top, never under the header.
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);

  const segment = pathname.split("/").pop() || "story";
  const stepIndex = Math.max(
    0,
    STEPS.findIndex((s) => s === segment || (segment === "memo" && s === "compare"))
  );
  const stepNum = segment === "memo" ? 4 : stepIndex + 1;
  const total = STEPS.length;
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = bar.current?.querySelector<HTMLElement>("[aria-current]");
    if (bar.current && el) bar.current.scrollLeft = el.offsetLeft - (bar.current.clientWidth - el.offsetWidth) / 2;
  }, [segment, lang]);

  return (
    <div className="flex min-h-full flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-2 px-5 pt-3 pb-2 sm:px-8">
          <div className="flex items-center justify-between gap-3">
            <BrandMark size="sm" className="!text-foreground" />
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setLang(lang === "bn" ? "en" : "bn")}
              >
                {lang === "bn" ? "EN" : "বাং"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={t.nav.theme}
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              >
                <Sun className="size-3.5 dark:hidden" />
                <Moon className="hidden size-3.5 dark:block" />
              </Button>
              <Button type="button" variant="ghost" size="xs" onClick={() => router.push("/")}>
                {t.common.saveLeave}
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
            <span>{fmt(t.steps.stepOf, { n: stepNum, total })}</span>
            <span className="truncate font-mono text-[0.8125rem] opacity-70">
              {t.steps.cases} {caseId.slice(0, 8)}
            </span>
          </div>
          <Progress value={(stepNum / total) * 100} className="h-1.5" />

          <nav
            ref={bar}
            className="no-scrollbar relative -mx-1 flex gap-1.5 overflow-x-auto pb-0.5"
            aria-label="Case steps"
          >
            {STEPS.map((s, i) => {
              const active = segment === s;
              return (
                <Link
                  key={s}
                  href={`/case/${caseId}/${s}`}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-10",
                    active
                      ? "bg-primary/12 font-medium text-primary"
                      : i < stepIndex
                        ? "text-foreground/75 hover:bg-muted"
                        : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  {t.steps[s]}
                </Link>
              );
            })}
            <Link
              href={`/case/${caseId}/memo`}
              aria-current={segment === "memo" ? "step" : undefined}
              className={cn(
                "flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-10",
                segment === "memo"
                  ? "bg-primary/12 font-medium text-primary"
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              {t.steps.memo}
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8 sm:px-8 sm:py-12">{children}</main>

      <p className="border-t border-border/60 px-5 py-4 text-center text-sm text-muted-foreground sm:px-8">
        {t.nav.footerCase}
      </p>
    </div>
  );
}

export function StepNav({
  caseId,
  back,
  next,
  nextLabel,
  nextDisabled,
  onNext,
}: {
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
        <Button variant="ghost" size="lg" className="h-11 px-4" render={<Link href={`/case/${caseId}/${back}`} />}>
          {t.steps.back}
        </Button>
      ) : (
        <span />
      )}
      {next || onNext ? (
        <Button
          size="lg"
          className="h-11 px-5"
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
