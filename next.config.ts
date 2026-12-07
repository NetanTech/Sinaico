import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Browser calls stay on the frontend origin. Next rewrites proxy /api/v1 to the
// Express backend so clients are not blocked by unreachable *.vercel.app edges.
const apiProxyTarget = (
  process.env.API_PROXY_TARGET ||
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.VERCEL ? "https://sinaico-backend.vercel.app" : "http://localhost:4000")
).replace(/\/$/, "");

const nextConfig: NextConfig = {
  turbopack: {
    root: path.dirname(fileURLToPath(import.meta.url)),
  },
  async redirects() {
    return [{ source: "/", destination: "/login", permanent: false }];
  },
  async rewrites() {
    // beforeFiles so /api/v1 is not captured by app/[...slug].
    return {
      beforeFiles: [
        {
          source: "/api/v1/:path*",
          destination: `${apiProxyTarget}/api/v1/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
