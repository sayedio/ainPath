import type { Metadata } from "next";
import { cookies } from "next/headers";

/** The name on the browser tab, in the reader's language. */
export const titled = (en: string, bn: string, more: Metadata = {}) => async (): Promise<Metadata> => ({
  title: (await cookies()).get("ainpath.lang")?.value === "en" ? en : bn,
  ...more,
});
