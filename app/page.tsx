import { Home } from "@/components/home/home";
import { homeSample } from "@/lib/home-sample";
import results from "@/eval/results.json";

export default async function HomePage() {
  const { textAndSide, messages, screenshots } = results.summary.vision;
  return <Home sample={await homeSample()} measured={{ right: textAndSide, messages, screenshots }} />;
}
