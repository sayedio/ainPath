import { SolveStart } from "@/components/solve/start";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { titled } from "@/lib/page-title";

export const generateMetadata = titled("Solve with AI", "এআই দিয়ে সমাধান");

/** The way in from outside a case. It opens the buyer's own case, or helps to start one. */
export default function SolveStartPage() {
  return (
    <div className="flex min-h-full flex-col overflow-x-clip">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl min-w-0 flex-1 px-5 py-10 sm:px-8 sm:py-16"><SolveStart /></main>
      <SiteFooter />
    </div>
  );
}
