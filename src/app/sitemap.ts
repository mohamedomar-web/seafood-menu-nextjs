import type { MetadataRoute } from "next";
import { getLatestMenuUpdatedAt } from "@/db/queries";
import { getSiteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const lastModified = await getLatestMenuUpdatedAt();

  return [
    {
      url: siteUrl,
      lastModified,
      changeFrequency: "daily",
      priority: 1,
      images: [
        `${siteUrl}/images/og-share.jpg`,
        `${siteUrl}/images/abu-ammar-logo.png`,
        `${siteUrl}/images/hero-bg.webp`,
        `${siteUrl}/images/dish-shrimp-jumbo.webp`,
        `${siteUrl}/images/dish-bouri-singari.webp`,
        `${siteUrl}/images/dish-denis-grilled.webp`,
        `${siteUrl}/images/dish-bolti-combo.webp`,
        `${siteUrl}/images/dish-calamari-tagine.webp`,
      ],
    },
  ];
}
