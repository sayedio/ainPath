import { Docs } from "@/components/docs/docs";
import { homeSample } from "@/lib/home-sample";
import { titled } from "@/lib/page-title";
import results from "@/eval/results.json";

export const generateMetadata = titled("How it works inside", "ভেতরে কীভাবে কাজ করে");

export default async function DocsPage() {
  return <Docs sample={await homeSample()} measured={results.summary} />;
}
