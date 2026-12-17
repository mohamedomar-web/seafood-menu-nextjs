import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { renderMenuPosterPng } from "@/lib/poster-renderer";
import type { PosterTheme } from "@/lib/types";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }

  try {
    const theme: PosterTheme =
      request.nextUrl.searchParams.get("theme") === "solid" ? "solid" : "ocean";
    const baseUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
    ).replace(/\/+$/, "");

    const pngBuffer = await renderMenuPosterPng({ baseUrl, theme });
    const dateStr = new Date().toISOString().slice(0, 10);

    return new NextResponse(new Uint8Array(pngBuffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="menu-asmak-abu-ammar-${dateStr}.png"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("GET /api/admin/poster error:", err);
    const message =
      err instanceof Error && err.message
        ? err.message
        : "تعذر توليد صورة المنيو.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
