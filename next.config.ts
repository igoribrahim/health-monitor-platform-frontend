import type { NextConfig } from "next";
import path from "node:path";
const config: NextConfig = {
  output: "standalone",
  outputFileTracingExcludes: process.env.HUMANTRIA_IMAGE_BUILD === "1"
    ? {"/*": ["./src/features/analytics/*.json", "./src/lib/runtime-config.mjs"]}
    : undefined,
  poweredByHeader: false,
  webpack(config) {
    if (process.env.HUMANTRIA_IMAGE_BUILD === "1") {
      Object.assign(config.resolve.alias, {
        "@/features/analytics/demo$": path.resolve("src/features/image/demo.ts"),
        "@/features/analytics/chart-demo$": path.resolve("src/features/image/demo.ts"),
        "@/features/treatment/fixture$": path.resolve("src/features/image/treatment.ts"),
        "@/features/treatment/body-fixture$": path.resolve("src/features/image/body.ts"),
      });
    }
    return config;
  },
  logging: { incomingRequests: false, serverFunctions: false, fetches: {fullUrl: false} },
  experimental: { cpus: 2 },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "Referrer-Policy", value: "strict-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};
export default config;
