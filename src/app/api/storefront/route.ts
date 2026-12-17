import { NextRequest, NextResponse } from "next/server";
import { getLatestMenuUpdatedAt, getStorefrontData } from "@/db/queries";

export const dynamic = "force-dynamic";

const CACHE_CONTROL = "public, s-maxage=60, stale-while-revalidate=300";

export async function GET(request: NextRequest) {
  try {
    const [data, updatedAt] = await Promise.all([
      getStorefrontData(),
      getLatestMenuUpdatedAt(),
    ]);
    const etag = `W/"${updatedAt.getTime()}"`;

    if (request.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          "Cache-Control": CACHE_CONTROL,
        },
      });
    }

    return NextResponse.json(
      {
        ...data,
        updatedAt: updatedAt.toISOString(),
      },
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": CACHE_CONTROL,
          ETag: etag,
        },
      }
    );
  } catch (err) {
    console.error("GET /api/storefront error:", err);
    return NextResponse.json(
      { error: "تعذر تحميل بيانات المنيو." },
      { status: 500 }
    );
  }
}
