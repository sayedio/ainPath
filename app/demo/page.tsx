import { Desk } from "@/components/desk/desk";
import { Samples } from "@/components/samples";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { titled } from "@/lib/page-title";

export const generateMetadata = titled("Start", "শুরু করুন");

/** /demo shows the made-up cases. /demo?own=1 is where a buyer starts with their own pictures. */
export default async function StartPage({ searchParams }: { searchParams: Promise<{ own?: string }> }) {
  const own = (await searchParams).own === "1";
  return (
    <div className="flex min-h-full flex-col overflow-x-clip">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl min-w-0 flex-1 px-5 py-9 sm:px-8 sm:py-14">
        {own ? <Desk id={null} ai={!!process.env.GROQ_API_KEY?.trim()} /> : <Samples />}
      </main>
      <SiteFooter />
    </div>
  );
}
