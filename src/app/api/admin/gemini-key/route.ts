import { NextResponse } from "next/server";
import { deleteGeminiApiKey, getGeminiKeyInfo } from "@/db/queries";
import { getAdminSession } from "@/lib/auth";

export async function DELETE() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "صلاحيات غير كافية لتنفيذ هذا الإجراء." },
      { status: 401 }
    );
  }

  const keyInfo = await getGeminiKeyInfo();
  if (keyInfo.source === "env") {
    return NextResponse.json(
      {
        success: false,
        message:
          "المفتاح مُعرّف داخل متغيرات البيئة (GEMINI_API_KEY) ولا يمكن حذفه من لوحة التحكم.",
      },
      { status: 400 }
    );
  }

  await deleteGeminiApiKey();
  return NextResponse.json({
    success: true,
    message: "تم حذف مفتاح Gemini المحفوظ بنجاح.",
  });
}
