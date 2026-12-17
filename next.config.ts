import type { NextConfig } from "next";

const IS_PROD = process.env.NODE_ENV === "production";
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://asmak-abuammar.vercel.app"
).replace(/\/+$/, "");
let SITE_HOST = "asmak-abuammar.vercel.app";
try {
  SITE_HOST = new URL(SITE_URL).hostname;
} catch {
  // fallback
}

const DEV_ALLOWED_ORIGINS = (
  process.env.DEV_ALLOWED_ORIGINS || "192.168.100.2,192.168.137.1"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  allowedDevOrigins: DEV_ALLOWED_ORIGINS,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [72, 75],
    minimumCacheTTL: 31536000,
    deviceSizes: [384, 640, 750, 828, 1080, 1200],
    imageSizes: [64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
      {
        protocol: "https",
        hostname: "*.blob.vercel-storage.com",
      },
      {
        protocol: "https",
        hostname: SITE_HOST,
      },
      ...(!IS_PROD
        ? [
            { protocol: "http" as const, hostname: "localhost" },
            { protocol: "http" as const, hostname: "127.0.0.1" },
          ]
        : []),
    ],
  },
  async headers() {
    return [
      {
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
          {
            key: "Access-Control-Allow-Origin",
            value: "*",
          },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          {
            key: "Access-Control-Allow-Origin",
            value: IS_PROD ? SITE_URL : process.env.DEV_CORS_ORIGIN || "*",
          },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET, POST, PUT, DELETE, OPTIONS",
          },
          {
            key: "Access-Control-Allow-Headers",
            value: "Content-Type, Authorization",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          ...(IS_PROD
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains; preload",
                },
              ]
            : []),
        ],
      },
    ];
  },
  serverExternalPackages: ["@libsql/client", "puppeteer-core", "@sparticuz/chromium"],
  outputFileTracingIncludes: {
    "/api/telegram/webhook": ["./node_modules/@sparticuz/chromium/bin/**"],
    "/api/admin/telegram": ["./node_modules/@sparticuz/chromium/bin/**"],
    "/api/admin/poster": ["./node_modules/@sparticuz/chromium/bin/**"],
  },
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
