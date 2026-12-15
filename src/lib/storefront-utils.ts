export const DEFAULT_PHONE1 = "0106 177 7570";
export const ADMIN_HINT_COOKIE = "abu_ammar_is_admin";

export function normalizeArabic(str: string | null | undefined): string {
  if (!str) return "";
  return String(str)
    .toLowerCase()
    .replace(/[إأآا]/g, "ا")
    .replace(/[ىي]/g, "ي")
    .replace(/[ةه]/g, "ه")
    .replace(/[\u064B-\u065F]/g, "")
    .trim();
}

export function resolveImageUrl(image: string | null | undefined): string {
  if (!image) return "/images/shrimp.webp";
  const trimmed = image.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/api/uploads/") ||
    trimmed.startsWith("/images/")
  ) {
    return trimmed;
  }
  const clean = trimmed.replace(/^\/+/, "");
  return `/images/${clean || "shrimp.webp"}`;
}
