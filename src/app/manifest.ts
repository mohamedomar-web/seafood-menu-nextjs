import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "أسماك أبو عمار — أفضل اختيار",
    short_name: "أسماك أبو عمار",
    description:
      "أسماك طازجة يومياً ومأكولات بحرية بالورديان الإسكندرية — تصفح الأسعار واطلب عبر واتساب.",
    start_url: "/",
    dir: "rtl",
    lang: "ar",
    display: "standalone",
    background_color: "#0b1528",
    theme_color: "#0b1528",
    icons: [
      {
        src: "/images/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/images/abu-ammar-logo.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    shortcuts: [
      {
        name: "إدارة المنيو والأسعار",
        short_name: "إدارة المنيو",
        url: "/admin",
      },
    ],
  };
}
