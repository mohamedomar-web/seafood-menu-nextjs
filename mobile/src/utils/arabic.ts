import type { CookingService, MenuItem, PosterSettings } from "@/types";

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

export function normalizeDigits(str: string | null | undefined): string {
  if (!str) return "";
  return String(str).replace(/[٠-٩۰-۹]/g, (d) => {
    let idx = "٠١٢٣٤٥٦٧٨٩".indexOf(d);
    if (idx === -1) idx = "۰۱۲۳۴۵۶۷۸۹".indexOf(d);
    return idx === -1 ? d : String(idx);
  });
}

/**
 * Returns numeric price if the price string is a single number (e.g. "90" or "225.5").
 * Returns null for range/multi prices like "190 - 400" or "15 / 20".
 */
export function parseNumericPrice(priceStr: string | null | undefined): number | null {
  const clean = normalizeDigits(String(priceStr || "")).trim();
  if (!clean) return null;
  if (/[-/]/.test(clean)) return null;
  const match = clean.match(/^\d+(?:\.\d+)?$/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) ? num : null;
}

export function resolveRemoteImageUrl(
  image: string | null | undefined,
  baseUrl: string
): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  if (!image) return `${cleanBase}/images/shrimp.webp`;
  const trimmed = image.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (trimmed.startsWith("//")) {
    return `https:${trimmed}`;
  }
  if (trimmed.startsWith("/api/uploads/") || trimmed.startsWith("/images/")) {
    return `${cleanBase}${trimmed}`;
  }
  const clean = trimmed.replace(/^\/+/, "");
  return `${cleanBase}/images/${clean || "shrimp.webp"}`;
}

export function formatWhatsAppMenuText(
  items: MenuItem[],
  services: CookingService[],
  posterSettings: PosterSettings
): string {
  const groups = {
    fish: { title: "🐟 *الأسماك الطازجة (صيد اليوم):*", lines: [] as string[] },
    shrimp: { title: "🦐 *الجمبري والمأكولات البحرية:*", lines: [] as string[] },
    frozen: { title: "❄️ *المجمدات والأسماك المدخنة:*", lines: [] as string[] },
    sides: { title: "🥗 *الأرز والمقبلات والسلطات:*", lines: [] as string[] },
  };

  for (const item of items) {
    if (!item.available) continue;
    const title = item.title.trim();
    const price = item.price.trim();
    if (!title || !price) continue;

    let line = `• ${title}: *${price} ج.م*`;
    if (item.oldPrice) {
      line += ` ~(بدل ${item.oldPrice})~`;
    }

    if (item.category.includes("shrimp")) groups.shrimp.lines.push(line);
    else if (item.category.includes("frozen")) groups.frozen.lines.push(line);
    else if (item.category.includes("sides")) groups.sides.lines.push(line);
    else groups.fish.lines.push(line);
  }

  const parts = ["🐟 *منيو أسماك أبو عمار — أفضل اختيار* 🌊", ""];
  (["fish", "shrimp", "frozen", "sides"] as const).forEach((key) => {
    if (groups[key].lines.length > 0) {
      parts.push(groups[key].title);
      parts.push(groups[key].lines.join("\n"));
      parts.push("");
    }
  });

  const srvLines = services
    .filter((s) => s.title.trim() && s.price.trim())
    .map((s) => `• ${s.title.trim()}: ${s.price.trim()}`);

  if (srvLines.length > 0) {
    parts.push("🔥 *خدمات التسوية والطهي بالطلب:*");
    parts.push(srvLines.join("\n"));
    parts.push("");
  }

  if (posterSettings.phone1) {
    parts.push(
      `📞 للطلب: ${posterSettings.phone1}${
        posterSettings.phone2 ? ` / ${posterSettings.phone2}` : ""
      }`
    );
  }
  if (posterSettings.address) {
    parts.push(posterSettings.address);
  }

  return parts.join("\n");
}
