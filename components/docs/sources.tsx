"use client";

import Link from "next/link";
import { ArrowRight, ChevronDown, ExternalLink } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { formatDateDisplay } from "@/lib/bn-format";
import { useI18n } from "@/lib/i18n/context";
import { lawText } from "@/lib/law-text";
import type { Authority } from "@/lib/types";

/** Every law and rule the app uses, straight from the list the rules themselves work with. */
export function Sources({ list }: { list: Authority[] }) {
  const { t, T, fmt, lang } = useI18n();
  const groups: [string, string, Authority[]][] = [
    [T("Law", "আইন"), T("Binding for everyone in Bangladesh.", "বাংলাদেশে সবার জন্য মানা বাধ্যতামূলক।"), list.filter((a) => a.strength === "STATUTE")],
    [T("Government guidelines and offices", "সরকারি নির্দেশিকা ও দপ্তর"), T("How offices expect things to be done. Weaker than a law.", "দপ্তরগুলো যেভাবে কাজ চায়। আইনের চেয়ে দুর্বল।"), list.filter((a) => !["STATUTE", "PLATFORM_POLICY"].includes(a.strength))],
    [T("The shop’s own rules", "দোকানের নিজের নিয়ম"), T("Promises of the marketplace. They cannot take away what the law gives you.", "মার্কেটপ্লেসের দেওয়া কথা। আইনে পাওয়া অধিকার এগুলো কমাতে পারে না।"), list.filter((a) => a.strength === "PLATFORM_POLICY")],
  ];
  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-12 sm:px-8 sm:py-16">
        <h1 className="text-4xl leading-tight sm:text-5xl sm:leading-[1.2]">{T("Where this comes from", "কোথা থেকে জানি")}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {T("Every step and every last day in AinPath comes from one of these. The line under each name is our plain wording. Open the original before you rely on it.",
            "আইনপথের প্রতিটি ধাপ আর শেষ দিন এই উৎসগুলোর কোনো একটা থেকে আসে। নামের নিচের লাইনটা সহজ করে আমাদের লেখা। ভরসা করার আগে মূল লেখাটা খুলে মিলিয়ে নিন।")}
        </p>

        {groups.map(([name, note, items]) => (
          <section key={name} aria-label={name} className="mt-12 grid gap-x-12 gap-y-2 border-t border-border pt-8 lg:grid-cols-[15rem_1fr]">
            <div>
              <h2 className="text-2xl leading-snug">{name}</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">{note}</p>
            </div>
            <ul className="divide-y divide-border">
              {items.map((a) => {
                const law = lawText(a, lang);
                return (
                  <li key={a.id}>
                    <details className="group">
                      <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] gap-x-4 rounded-sm py-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                        <span>
                          <span className="block text-lg leading-snug">{law.title}</span>
                          <span className="mt-1.5 block leading-relaxed text-muted-foreground">{law.meaning}</span>
                          <span className="mt-2 block text-sm text-muted-foreground">
                            {a.textKind === "verbatim" ? T("Official text inside", "ভেতরে সরকারি পাঠ") : T("Summary inside, not the official text", "ভেতরে সারাংশ, সরকারি পাঠ নয়")}
                            {" · "}{fmt(T("seen on {d}", "{d} তারিখে দেখা"), { d: formatDateDisplay(a.dateChecked, lang) })}
                            {law.needsCheck && <span className="text-[color-mix(in_oklch,var(--warn)_80%,var(--foreground))]"> · {T("a lawyer should check this", "আইনজীবীর দেখা দরকার")}</span>}
                          </span>
                        </span>
                        <ChevronDown aria-hidden className="mt-1 size-5 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
                      </summary>
                      <div className="pb-6">
                        <blockquote lang="en" className="max-w-2xl border-l-2 border-primary pl-5 leading-relaxed">{law.passage}</blockquote>
                        <a href={a.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                          {T("Open the original", "মূল লেখা খুলুন")}<ExternalLink aria-hidden className="size-4" />
                        </a>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-t border-border pt-8">
          <p className="max-w-xl leading-relaxed text-muted-foreground">{T("This is information, not a lawyer’s advice. No lawyer has reviewed AinPath yet.", "এটি তথ্য, আইনজীবীর পরামর্শ নয়। কোনো আইনজীবী এখনো আইনপথ যাচাই করেননি।")}</p>
          <Button size="lg" className="h-12 px-6 text-base" nativeButton={false} render={<Link href="/demo?own=1" />}>{t.landing.ctaStart}<ArrowRight aria-hidden /></Button>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
