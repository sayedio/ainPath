import { Docs } from "@/components/docs/docs";
import { homeSample } from "@/lib/home-sample";
import results from "@/eval/results.json";

export const metadata = { title: "ভেতরে কীভাবে কাজ করে · AinPath" };

export default async function DocsPage() {
  return <Docs sample={await homeSample()} measured={results.summary} />;
}
