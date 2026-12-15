import type { Metadata } from "next";
import { MenuPosterView } from "@/components/MenuPosterView";
import { getStorefrontData } from "@/db/queries";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function PosterRenderPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string }>;
}) {
  const params = await searchParams;
  const theme = params.theme === "solid" ? "solid" : "ocean";
  const data = await getStorefrontData();

  return (
    <div
      style={{
        margin: 0,
        padding: 0,
        background: "#020b17",
        display: "inline-block",
      }}
    >
      <MenuPosterView
        items={data.items}
        cookingServices={data.cookingServices}
        posterSettings={data.posterSettings}
        theme={theme}
      />
    </div>
  );
}
