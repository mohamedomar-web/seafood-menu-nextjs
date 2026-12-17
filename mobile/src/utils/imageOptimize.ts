import { Platform } from "react-native";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";

export interface OptimizeImageInput {
  uri: string;
  mimeType?: string;
  fileName?: string;
  width?: number;
}

export interface OptimizeImageResult {
  uri: string;
  mimeType: string;
  fileName: string;
  blob?: Blob;
}

const MAX_DIMENSION = 1200;

/**
 * Resizes and compresses a picked image on the device (Native or Web)
 * before uploading to the server, keeping aspect ratio and never upscaling.
 */
export async function optimizeImageBeforeUpload(
  input: OptimizeImageInput
): Promise<OptimizeImageResult> {
  const fallbackMime = input.mimeType || "image/jpeg";
  const baseName = (input.fileName || `item-${Date.now()}`).replace(
    /\.[^.]+$/,
    ""
  );
  const fallbackName = input.fileName || `${baseName}.jpg`;

  if (Platform.OS === "web") {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new window.Image();
        el.crossOrigin = "anonymous";
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Web image load failed"));
        el.src = input.uri;
      });

      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) {
        return { uri: input.uri, mimeType: fallbackMime, fileName: fallbackName };
      }

      const scale = Math.min(1, MAX_DIMENSION / Math.max(w, h));
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return { uri: input.uri, mimeType: fallbackMime, fileName: fallbackName };
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const toBlob = (mime: string) =>
        new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), mime, 0.8)
        );

      let blob = await toBlob("image/webp");
      if (!blob || blob.type !== "image/webp") {
        blob = await toBlob("image/jpeg");
      }
      if (!blob) {
        return { uri: input.uri, mimeType: fallbackMime, fileName: fallbackName };
      }

      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      return {
        uri: input.uri,
        mimeType: blob.type || "image/jpeg",
        fileName: `${baseName}.${ext}`,
        blob,
      };
    } catch {
      return { uri: input.uri, mimeType: fallbackMime, fileName: fallbackName };
    }
  }

  try {
    const actions =
      !input.width || input.width > MAX_DIMENSION
        ? [{ resize: { width: MAX_DIMENSION } }]
        : [];
    const result = await manipulateAsync(input.uri, actions, {
      compress: 0.78,
      format: SaveFormat.JPEG,
    });
    return {
      uri: result.uri,
      mimeType: "image/jpeg",
      fileName: `${baseName}.jpg`,
    };
  } catch {
    return { uri: input.uri, mimeType: fallbackMime, fileName: fallbackName };
  }
}
