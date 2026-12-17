import React from "react";
import { getLatestMenuUpdatedAt, getStorefrontData } from "@/db/queries";
import { JsonLdSchema } from "@/components/storefront/JsonLdSchema";
import { Header } from "@/components/storefront/Header";
import { HeroSection } from "@/components/storefront/HeroSection";
import { MenuSection } from "@/components/storefront/MenuSection";
import { OffersSection } from "@/components/storefront/OffersSection";
import { WhyUsSection } from "@/components/storefront/WhyUsSection";
import { LocationSection } from "@/components/storefront/LocationSection";
import { FaqSection } from "@/components/storefront/FaqSection";
import { Footer } from "@/components/storefront/Footer";

export const revalidate = 3600;

export default async function HomePage() {
  const [data, updatedAt] = await Promise.all([
    getStorefrontData(),
    getLatestMenuUpdatedAt(),
  ]);
  const totalAvailable = data.items.filter((it) => it.available).length;

  return (
    <>
      <JsonLdSchema posterSettings={data.posterSettings} items={data.items} />
      <Header posterSettings={data.posterSettings} />
      <main>
        <HeroSection
          totalAvailable={totalAvailable}
          heroDeal={data.heroDeal}
          posterSettings={data.posterSettings}
        />
        <MenuSection
          items={data.items}
          cookingServices={data.cookingServices}
          posterSettings={data.posterSettings}
          updatedAtIso={updatedAt.toISOString()}
        />
        <OffersSection items={data.items} posterSettings={data.posterSettings} />
        <WhyUsSection />
        <LocationSection posterSettings={data.posterSettings} />
        <FaqSection posterSettings={data.posterSettings} />
      </main>
      <Footer posterSettings={data.posterSettings} />
    </>
  );
}
