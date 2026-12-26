"use client";

import { MotionConfig } from "motion/react";
import { ThemeProvider } from "next-themes";
import { I18nProvider } from "@/lib/i18n/context";
import { Toaster } from "@/components/ui/sonner";
import type { Lang } from "@/lib/types";

export function Providers({
  children,
  initialLang,
}: {
  children: React.ReactNode;
  initialLang: Lang;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
      storageKey="theme"
    >
      <I18nProvider initialLang={initialLang}>
        {/* People who asked for less motion get fades only, nothing slides */}
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
        <Toaster richColors position="top-center" offset={72} mobileOffset={{ top: 124 }} />
      </I18nProvider>
    </ThemeProvider>
  );
}
