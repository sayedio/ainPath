import { titled } from "@/lib/page-title";

// A case is private: whoever has the link can open it, so search engines have to stay out.
export const generateMetadata = titled("My case", "আমার কেস", { robots: { index: false, follow: false } });

export default function CasesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
