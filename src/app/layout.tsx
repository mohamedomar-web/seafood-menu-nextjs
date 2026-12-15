import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");
const metaTitle =
  "أسماك أبو عمار | أفضل اختيار — أسماك طازجة ومأكولات بحرية بالورديان الإسكندرية";
const metaDesc =
  "مطعم ومحل أسماك أبو عمار بالورديان الإسكندرية — أسماك طازجة يومياً من مراكب الصيد، تسوية على الفحم، قلي، سنجاري، صواني وطواجن، وخدمة توصيل فورية. اطلب عبر الواتساب أو الهاتف.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: metaTitle,
  description: metaDesc,
  keywords: [
    "أسماك أبو عمار",
    "سمك الورديان",
    "مأكولات بحرية الإسكندرية",
    "مطعم سمك بالورديان",
    "دليفري سمك اسكندرية",
    "سمك بلطي",
    "بوري مشوي",
    "جمبري اسكندراني",
    "تسوية سمك",
    "صواني سمك",
    "سمك طازة اليوم",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "ar_EG",
    siteName: "أسماك أبو عمار",
    title: metaTitle,
    description: metaDesc,
    url: siteUrl,
    images: [
      {
        url: "/images/og-share.jpg",
        secureUrl: `${siteUrl}/images/og-share.jpg`,
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "أسماك أبو عمار - أفضل اختيار للمأكولات البحرية والأسماك الطازجة",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: metaTitle,
    description: metaDesc,
    images: ["/images/og-share.jpg"],
  },
  appleWebApp: {
    capable: true,
    title: "أسماك أبو عمار",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/images/icon-48.png?v=2", sizes: "48x48", type: "image/png" },
      { url: "/images/icon-192.png?v=2", sizes: "192x192", type: "image/png" },
      { url: "/images/abu-ammar-logo.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/images/apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" },
    ],
  },
  other: {
    "geo.region": "EG-ALX",
    "geo.placename": "الورديان، الإسكندرية",
    "geo.position": "31.1647759;29.8717646",
    ICBM: "31.1647759, 29.8717646",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b1528",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          href="/fonts/cairo-arabic.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          as="image"
          href="/images/hero-bg-mobile.webp"
          media="(max-width: 768px)"
          fetchPriority="high"
        />
      </head>
      <body
        suppressHydrationWarning
        className="bg-slate-50 font-cairo text-slate-800 antialiased selection:bg-orange-500 selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
