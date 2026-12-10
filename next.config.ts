import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Demo en Vercel: incluir el snapshot SQLite sembrado en el bundle serverless
  // (local se sigue usando prisma/dev.db vía .env, ignorado por git).
  outputFileTracingIncludes: {
    "/**/*": ["./prisma/demo.db"],
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  headers: async () => [
    {
      source: "/sw.js",
      headers: [
        { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
        { key: "Service-Worker-Allowed", value: "/" },
      ],
    },
    {
      source: "/manifest.webmanifest",
      headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
    },
  ],
};

export default nextConfig;
