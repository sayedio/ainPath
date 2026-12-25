import { Sources } from "@/components/docs/sources";
import { AUTHORITIES } from "@/corpus/authorities";
import { titled } from "@/lib/page-title";

export const generateMetadata = titled("Where this comes from", "কোথা থেকে জানি");

export default function AboutPage() {
  return <Sources list={AUTHORITIES} />;
}
