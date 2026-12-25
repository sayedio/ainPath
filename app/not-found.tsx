"use client";

import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";

export default function NotFound() {
  const { T } = useI18n();
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-20 sm:px-8">
        <h1 className="text-3xl">{T("This page does not exist", "এই পাতাটি নেই")}</h1>
        <p className="mt-3 text-muted-foreground">{T("The link may be old or mistyped.", "লিংকটি পুরোনো বা ভুল হতে পারে।")}</p>
        <Button size="lg" nativeButton={false} render={<Link href="/" />} className="mt-8">{T("Go to the home page", "প্রথম পাতায় যান")}</Button>
      </main>
      <SiteFooter />
    </div>
  );
}
