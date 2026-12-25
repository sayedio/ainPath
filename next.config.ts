import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["tesseract.js", "unpdf", "pdfkit", "@neondatabase/serverless"],
  // The sample pictures and the recorded AI answers are read from disk by the API, the home page and the docs page.
  outputFileTracingIncludes: Object.fromEntries(["/api/**", "/", "/docs"].map((page) => [page, ["./public/samples/*.png", "./fixtures/*"]])),
  // Story, documents and facts are one screen now. Old links still open it.
  redirects: async () => [
    { source: "/case/:id/:old(story|documents|confirm)", destination: "/case/:id/desk", permanent: false },
    { source: "/case/:id", destination: "/case/:id/desk", permanent: false },
  ],
  // Keep pages out of other sites' frames and stop browsers from guessing file types.
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "x-content-type-options", value: "nosniff" },
      { key: "content-security-policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
      { key: "referrer-policy", value: "no-referrer" },
      { key: "permissions-policy", value: "camera=(), geolocation=()" },
    ],
  }],
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
};

export default nextConfig;
