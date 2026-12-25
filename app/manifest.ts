import type { MetadataRoute } from "next";

/** Lets a phone keep AinPath on its home screen, opened like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "আইনপথ · AinPath",
    short_name: "আইনপথ",
    description: "ভুল পণ্য পেয়েছেন? এখন কী করবেন, আমরা দেখাবো।",
    lang: "bn",
    start_url: "/",
    display: "standalone",
    background_color: "#0e1217",
    theme_color: "#0e1217",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
    shortcuts: [{ name: "আমার সমস্যা বলুন", url: "/demo?own=1" }],
  };
}
