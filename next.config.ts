import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["tesseract.js", "unpdf", "pdfkit", "@neondatabase/serverless"],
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
