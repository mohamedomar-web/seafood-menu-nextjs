import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getAdminData, saveAdminData } from "@/db/queries";
import { getAdminSession } from "@/lib/auth";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }
  const data = await getAdminData();
  return NextResponse.json(data, {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export async function PUT(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const rawItems = Array.isArray(body?.items) ? body.items : [];
    const rawServices = Array.isArray(body?.cookingServices)
      ? body.cookingServices
      : [];

    for (const item of rawItems) {
      const title = String(item?.title || "").trim();
      const price = String(item?.price || "").trim();
      if (title && !price) {
        return NextResponse.json(
          { error: `يرجى إدخال السعر للصنف "${title}".` },
          { status: 400 }
        );
      }
    }

    for (const srv of rawServices) {
      const title = String(srv?.title || "").trim();
      const price = String(srv?.price || "").trim();
      if (title && !price) {
        return NextResponse.json(
          { error: `يرجى إدخال السعر لطريقة التسوية "${title}".` },
          { status: 400 }
        );
      }
    }

    const result = await saveAdminData({
      items: rawItems,
      cookingServices: rawServices,
      heroDealId: String(body?.heroDealId || ""),
      posterSettings: body?.posterSettings || {},
    });

    revalidatePath("/");
    revalidatePath("/poster-render");
    revalidatePath("/admin");
    revalidatePath("/sitemap.xml");

    return NextResponse.json(result, {
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  } catch (err) {
    console.error("PUT /api/admin/menu error:", err);
    return NextResponse.json(
      { error: "تعذر حفظ التعديلات في قاعدة البيانات." },
      { status: 500 }
    );
  }
}
