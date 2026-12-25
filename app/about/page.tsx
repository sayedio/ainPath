import { Sources } from "@/components/docs/sources";
import { AUTHORITIES } from "@/corpus/authorities";

export const metadata = { title: "কোথা থেকে জানি · AinPath" };

export default function AboutPage() {
  return <Sources list={AUTHORITIES} />;
}
