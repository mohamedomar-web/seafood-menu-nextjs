import fs from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

export async function saveUploadedImage(options: {
  filename: string;
  buffer: Buffer;
  contentType: string;
}): Promise<string> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`uploads/${options.filename}`, options.buffer, {
      access: "public",
      contentType: options.contentType,
      addRandomSuffix: false,
    });
    return blob.url;
  }

  const uploadsDir = path.resolve(process.cwd(), "data", "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(uploadsDir, options.filename), options.buffer);
  return `/api/uploads/${options.filename}`;
}
