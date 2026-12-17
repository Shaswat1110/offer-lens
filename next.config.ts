import type { NextConfig } from "next";
import { securityHeaders } from "./lib/security/headers";

const nextConfig: NextConfig = {
  /* config options here */
  poweredByHeader: false,
  devIndicators: false, // hides the dev-only "N" badge
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders() }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  // The extract route reads data/samples and data/saved at runtime; make sure Vercel ships them.
  outputFileTracingIncludes: { "/api/extract": ["./data/**/*"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
