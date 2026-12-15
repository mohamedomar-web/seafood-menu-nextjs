import { NextRequest, NextResponse } from "next/server";
import {
  getGeminiKeyInfo,
  getStorefrontData,
  saveGeminiApiKey,
} from "@/db/queries";
import { getAdminSession } from "@/lib/auth";
import { MenuAiError, parseMenuImageWithAI } from "@/lib/menu-ai";

export const maxDuration = 60;

const MAX_BASE64_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "صلاحيات غير كافية لتنفيذ هذا الإجراء." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const keyInfo = await getGeminiKeyInfo();
    let apiKey = keyInfo.key;
    let submittedKeyToSave = "";

    if (keyInfo.source !== "env") {
      const submittedKey = String(body?.apiKey || "").trim();
      if (submittedKey) {
        submittedKeyToSave = submittedKey;
        apiKey = submittedKey;
      }
    }

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          message:
            "من فضلك أدخل مفتاح Gemini API المجاني أولاً (أو استخدم تبويب الاستيراد بالنص بدون مفتاح).",
        },
        { status: 400 }
      );
    }

    let rawImage = String(body?.imageBase64 || "");
    let mimeType = String(body?.mimeType || "image/jpeg");

    const base64Marker = rawImage.indexOf("base64,");
    if (base64Marker !== -1) {
      rawImage = rawImage.slice(base64Marker + 7);
    }
    rawImage = rawImage.replace(/\s+/g, "");

    if (!ALLOWED_MIMES.has(mimeType)) {
      mimeType = "image/jpeg";
    }

    if (!rawImage) {
      return NextResponse.json(
        { success: false, message: "لم يتم استلام بيانات الصورة." },
        { status: 400 }
      );
    }

    if (rawImage.length > MAX_BASE64_BYTES) {
      return NextResponse.json(
        {
          success: false,
          message:
            "حجم الصورة كبير جداً. من فضلك اختر صورة أصغر من 6 ميجابايت.",
        },
        { status: 400 }
      );
    }

    const storefront = await getStorefrontData();
    const knownTitles = storefront.items
      .map((it) => it.title)
      .filter(Boolean);

    const parsed = await parseMenuImageWithAI({
      imageBase64: rawImage,
      mimeType,
      apiKey,
      knownTitles,
    });

    if (submittedKeyToSave) {
      await saveGeminiApiKey(submittedKeyToSave);
    }

    return NextResponse.json({
      success: true,
      items: parsed.items,
      cookingServices: parsed.cookingServices,
      posterPatch: parsed.posterPatch,
      keySaved: true,
    });
  } catch (err) {
    if (err instanceof MenuAiError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: err.status }
      );
    }
    if (
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError")
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "انتهت مهلة الاتصال بخدمة Gemini. يرجى المحاولة مرة أخرى أو استخدام الاستيراد بالنص.",
        },
        { status: 504 }
      );
    }
    console.error("POST /api/admin/parse-image error:", err);
    return NextResponse.json(
      { success: false, message: "تعذر الاتصال بخدمة Gemini." },
      { status: 500 }
    );
  }
}
