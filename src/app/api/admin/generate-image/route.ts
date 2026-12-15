import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getGeminiKeyInfo, saveGeminiApiKey } from "@/db/queries";
import { getAdminSession } from "@/lib/auth";
import { buildSeafoodImagePrompt } from "@/lib/image-prompt";
import { saveUploadedImage } from "@/lib/uploads";

export const maxDuration = 60;

const MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "صلاحيات غير كافية لتنفيذ هذا الإجراء." },
      { status: 401, headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  }

  try {
    const body = await request.json();
    const title = String(body?.title || "").trim();
    if (!title) {
      return NextResponse.json(
        { success: false, message: "يرجى إدخال اسم الصنف أولاً." },
        { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } }
      );
    }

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
            "من فضلك أدخل مفتاح Gemini API أولاً لتوليد الصور بالذكاء الاصطناعي.",
        },
        { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } }
      );
    }

    const prompt = buildSeafoodImagePrompt({
      title,
      category: String(body?.category || "fish"),
      desc: String(body?.desc || ""),
      customPrompt: String(body?.customPrompt || ""),
    });

    let base64Data = "";
    let mimeType = "image/png";

    // Primary: Gemini 2.5 Flash Image
    const primaryRes = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent",
      {
        method: "POST",
        signal: AbortSignal.timeout(60_000),
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ["IMAGE"],
          },
        }),
      }
    );

    if (primaryRes.status === 429) {
      const errBody = await primaryRes.json().catch(() => null);
      const rawMsg = String(errBody?.error?.message || "");
      const isZeroLimit =
        rawMsg.includes("limit: 0") ||
        rawMsg.toLowerCase().includes("billing") ||
        rawMsg.toLowerCase().includes("free tier");
      return NextResponse.json(
        {
          success: false,
          message: isZeroLimit
            ? "موديل توليد الصور غير مفعّل على الخطة المجانية لهذا المفتاح (اشتراك Google AI Pro منفصل عن فواتير API في Google Cloud)."
            : `تم تجاوز حد الطلبات المؤقت في Gemini API. انتظر قليلاً ثم أعد المحاولة.${
                rawMsg ? ` (${rawMsg.slice(0, 120)})` : ""
              }`,
        },
        { status: 429, headers: { "Content-Type": "application/json; charset=utf-8" } }
      );
    }

    if (primaryRes.ok) {
      const primaryJson = await primaryRes.json().catch(() => null);
      const parts = primaryJson?.candidates?.[0]?.content?.parts;
      if (Array.isArray(parts)) {
        for (const p of parts) {
          const inline = p?.inlineData || p?.inline_data;
          if (inline?.data) {
            base64Data = String(inline.data);
            mimeType = String(inline.mimeType || inline.mime_type || "image/png");
            break;
          }
        }
      }
    } else if (primaryRes.status !== 404) {
      const errBody = await primaryRes.json().catch(() => null);
      const errMsg = errBody?.error?.message || `HTTP ${primaryRes.status}`;
      return NextResponse.json(
        { success: false, message: `خطأ من Gemini API: ${errMsg}` },
        { status: 502, headers: { "Content-Type": "application/json; charset=utf-8" } }
      );
    }

    // Fallback: Imagen 3
    if (!base64Data) {
      const fallbackRes = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict",
        {
          method: "POST",
          signal: AbortSignal.timeout(60_000),
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            instances: [{ prompt }],
            parameters: { sampleCount: 1, aspectRatio: "4:3" },
          }),
        }
      );

      if (fallbackRes.status === 429) {
        return NextResponse.json(
          {
            success: false,
            message: "تم تجاوز حد الطلبات المؤقت في Gemini API. انتظر قليلاً ثم أعد المحاولة.",
          },
          { status: 429, headers: { "Content-Type": "application/json; charset=utf-8" } }
        );
      }

      if (!fallbackRes.ok) {
        const errBody = await fallbackRes.json().catch(() => null);
        const errMsg = errBody?.error?.message || `HTTP ${fallbackRes.status}`;
        return NextResponse.json(
          { success: false, message: `تعذر توليد الصورة: ${errMsg}` },
          { status: 502, headers: { "Content-Type": "application/json; charset=utf-8" } }
        );
      }

      const fallbackJson = await fallbackRes.json().catch(() => null);
      const pred = fallbackJson?.predictions?.[0];
      if (pred?.bytesBase64Encoded) {
        base64Data = String(pred.bytesBase64Encoded);
        mimeType = "image/png";
      }
    }

    if (!base64Data) {
      return NextResponse.json(
        { success: false, message: "لم يُرجع الذكاء الاصطناعي صورة صالحة." },
        { status: 502, headers: { "Content-Type": "application/json; charset=utf-8" } }
      );
    }

    const ext = MIME_TO_EXT[mimeType] || "png";
    const buffer = Buffer.from(base64Data, "base64");
    const filename = `ai-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
    const url = await saveUploadedImage({
      filename,
      buffer,
      contentType: mimeType,
    });

    if (submittedKeyToSave) {
      await saveGeminiApiKey(submittedKeyToSave);
    }

    return NextResponse.json(
      {
        success: true,
        url,
        keySaved: Boolean(submittedKeyToSave),
      },
      { headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  } catch (err) {
    if (
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError")
    ) {
      return NextResponse.json(
        { success: false, message: "انتهت مهلة توليد الصورة. حاول مرة أخرى." },
        { status: 504, headers: { "Content-Type": "application/json; charset=utf-8" } }
      );
    }
    console.error("POST /api/admin/generate-image error:", err);
    return NextResponse.json(
      { success: false, message: "حدث خطأ أثناء توليد الصورة." },
      { status: 500, headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  }
}
