"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ArrowLeft, Moon, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Stamp } from "@/components/stamp";
import { useCase } from "@/hooks/use-case";

export function CaseShell({
  caseId,
  children,
}: {
  caseId: string;
  children: React.ReactNode;
}) {
  const { t, T, lang, setLang } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  // A new screen always starts at its top, so the main action is never hidden under the header.
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);

  const { data } = useCase(caseId);
  const detail = ["compare", "memo", "export"].includes(pathname.split("/").pop() ?? "");

  return (
    <div className="flex min-h-full flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto w-full max-w-4xl px-5 py-2.5 sm:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <BrandMark size="sm" className="!text-foreground" />
              {data?.fixture && <Stamp className="shrink-0">{T("Example", "উদাহরণ")}</Stamp>}
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLang(lang === "bn" ? "en" : "bn")}
              >
                {lang === "bn" ? "EN" : "বাং"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t.nav.theme}
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              >
                <Sun className="size-3.5 dark:hidden" />
                <Moon className="hidden size-3.5 dark:block" />
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => router.push("/")}>
                {t.common.saveLeave}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-6 sm:px-8 sm:py-10">
        {detail && (
          <Link href={`/case/${caseId}/roadmap`} className="-ml-2 mb-6 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-base text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <ArrowLeft aria-hidden className="size-5" />{T("Back to my result", "আমার ফলে ফিরুন")}
          </Link>
        )}
        {children}
      </main>

      <p className="border-t border-border/60 px-5 py-4 text-center text-sm text-muted-foreground sm:px-8">
        {t.nav.footerCase}
      </p>
    </div>
  );
}
