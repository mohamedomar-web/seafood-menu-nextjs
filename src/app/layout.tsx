import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const siteUrl = getSiteUrl();
const gaId = (process.env.NEXT_PUBLIC_GA_ID || "G-D6WS93BBT4").trim();
const metaTitle =
  "أسماك أبو عمار | مطعم ومحل سمك طازج بالورديان الإسكندرية";
const metaDesc =
  "مطعم ومحل أسماك أبو عمار بالورديان الإسكندرية — أقرب محل سمك طازج يومياً، تسوية فحم وقلي وسنجاري وصواني وتوصيل سريع لغرب الإسكندرية. اطلب عبر واتساب الآن.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: metaTitle,
  description: metaDesc,
  keywords: [
    "أسماك أبو عمار",
    "اسماك ابو عمار",
    "محل سمك قريب",
    "محل سمك قريب مني",
    "مطعم سمك قريب",
    "مطعم سمك قريب مني",
    "أقرب محل سمك",
    "أقرب مطعم سمك",
    "سمك مشوي قريب مني",
    "دليفري سمك قريب مني",
    "محل سمك الورديان",
    "مطعم سمك بالورديان",
    "سمك غرب الإسكندرية",
    "سمك القباري",
    "سمك مينا البصل",
    "سمك المكس",
    "سمك كرموز",
    "سمك الدخيلة",
    "سمك العجمي",
    "مأكولات بحرية الإسكندرية",
    "دليفري سمك الإسكندرية",
    "أفضل مطعم سمك في الإسكندرية",
    "سمك بلطي طازج",
    "بوري مشوي بطارخ",
    "جمبري بلدي اسكندراني",
    "تسوية سمك على الفحم",
    "سمك سنجاري",
    "صواني وطواجن سمك",
    "أسعار السمك اليوم في الإسكندرية",
    "أسعار السمك اليوم بالورديان",
    "منيو أسماك أبو عمار",
    "سعر كيلو البلطي اليوم",
    "سعر الجمبري اليوم",
    "مطعم سي فود قريب مني",
    "أكل بحري قريب مني",
    "سمك شارع القفال",
    "محل سمك بالتسوية والتوصيل",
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
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaId}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
