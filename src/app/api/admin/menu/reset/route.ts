import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { resetToDefaults } from "@/db/queries";
import { getAdminSession } from "@/lib/auth";

export async function POST() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }

  const data = await resetToDefaults();
  revalidatePath("/");
  revalidatePath("/poster-render");
  revalidatePath("/admin");
  revalidatePath("/sitemap.xml");

  return NextResponse.json(
    {
      data,
      message: "تمت استعادة القائمة والأسعار وبيانات البوستر الافتراضية بنجاح!",
    },
    {
      headers: { "Content-Type": "application/json; charset=utf-8" },
    }
  );
}
