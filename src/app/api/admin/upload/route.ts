import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { getAdminSession } from "@/lib/auth";
import { saveUploadedImage } from "@/lib/uploads";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "لم يتم اختيار ملف صورة." },
        { status: 400 }
      );
    }

    const ext = MIME_TO_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "صيغة الصورة غير مدعومة. المسموح: JPG, PNG, WebP, AVIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "حجم الصورة يتجاوز الحد الأقصى (10 ميجابايت)." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const isValidMagic = (() => {
      if (buffer.length < 12) return false;
      if (ext === "jpg") {
        return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      }
      if (ext === "png") {
        return (
          buffer[0] === 0x89 &&
          buffer[1] === 0x50 &&
          buffer[2] === 0x4e &&
          buffer[3] === 0x47
        );
      }
      if (ext === "webp") {
        return (
          buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
          buffer.subarray(8, 12).toString("ascii") === "WEBP"
        );
      }
      if (ext === "avif") {
        const ftyp = buffer.subarray(4, 8).toString("ascii");
        const brand = buffer.subarray(8, 12).toString("ascii");
        return ftyp === "ftyp" && ["avif", "avis", "mif1"].includes(brand);
      }
      return false;
    })();

    if (!isValidMagic) {
      return NextResponse.json(
        { error: "محتوى الملف لا يطابق صيغة صورة صالحة." },
        { status: 400 }
      );
    }

    let finalBuffer: Buffer = buffer;
    let finalExt = ext;
    let finalMime = file.type;
    try {
      finalBuffer = await sharp(buffer)
        .rotate()
        .resize({
          width: 900,
          height: 900,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 80, effort: 4 })
        .toBuffer();
      finalExt = "webp";
      finalMime = "image/webp";
    } catch (optErr) {
      console.warn("sharp optimization skipped, saving original:", optErr);
    }

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${finalExt}`;
    const url = await saveUploadedImage({
      filename,
      buffer: finalBuffer,
      contentType: finalMime,
    });

    return NextResponse.json({
      url,
      originalBytes: buffer.length,
      optimizedBytes: finalBuffer.length,
    });
  } catch (err) {
    console.error("POST /api/admin/upload error:", err);
    return NextResponse.json(
      { error: "تعذر رفع الصورة." },
      { status: 500 }
    );
  }
}
