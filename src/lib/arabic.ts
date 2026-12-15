import { ALLOWED_CATEGORIES, SMART_IMAGE_CATALOG } from "./defaults";
import type {
  CookingService,
  MenuCategory,
  MenuItem,
  ParsedImportItem,
  PosterSettings,
  SmartImageCatalogItem,
} from "./types";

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

export function isAllowedCategory(cat: string): cat is MenuCategory {
  return (ALLOWED_CATEGORIES as string[]).includes(cat);
}

export function sortMenuItems<T extends Pick<MenuItem, "category" | "oldPrice">>(
  items: T[]
): T[] {
  if (!Array.isArray(items) || items.length < 2) {
    return Array.isArray(items) ? [...items] : [];
  }

  const categoryOrder: Record<string, number> = {
    fish: 1,
    shrimp: 2,
    frozen: 3,
    sides: 4,
  };

  const indexed = items.map((item, idx) => {
    const cat = String(item.category || "");
    let catRank = 5;
    for (const [key, rank] of Object.entries(categoryOrder)) {
      if (cat.includes(key)) {
        catRank = rank;
        break;
      }
    }
    const isOffer = cat.includes("offers") || Boolean(item.oldPrice) ? 0 : 1;
    return { catRank, isOffer, idx, item };
  });

  indexed.sort((a, b) => {
    if (a.catRank !== b.catRank) return a.catRank - b.catRank;
    if (a.isOffer !== b.isOffer) return a.isOffer - b.isOffer;
    return a.idx - b.idx;
  });

  return indexed.map((entry) => entry.item);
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

export function getDefaultImageForCategory(
  category?: MenuCategory | string
): string {
  const cat = String(category || "");
  if (cat.includes("shrimp")) return "shrimp.webp";
  if (cat.includes("frozen")) return "mackerel.webp";
  if (cat.includes("sides")) return "dish-rice-sayadiya.webp";
  return "tilapia.webp";
}

function getCategoryBucket(category?: string): string {
  const cat = String(category || "");
  if (cat.includes("shrimp")) return "shrimp";
  if (cat.includes("frozen")) return "frozen";
  if (cat.includes("sides")) return "sides";
  if (cat.includes("fish")) return "fish";
  return "";
}

function isWordBoundaryChar(ch: string | undefined): boolean {
  if (!ch) return true;
  return /[\s\-/().,،]/.test(ch);
}

export function findCatalogMatch(
  title: string,
  category?: MenuCategory | string
): SmartImageCatalogItem | null {
  const normTitle = normalizeArabic(title);
  if (!normTitle) return null;

  const targetBucket = getCategoryBucket(category);
  let bestItem: SmartImageCatalogItem | null = null;
  let bestScore = 0;

  for (const item of SMART_IMAGE_CATALOG) {
    const itemBucket = getCategoryBucket(item.cat);
    for (const kw of item.keywords) {
      const normKw = normalizeArabic(kw);
      if (!normKw) continue;
      const idx = normTitle.indexOf(normKw);
      if (idx === -1) continue;

      let score = normKw.length * 10;
      const before = idx > 0 ? normTitle[idx - 1] : undefined;
      const after =
        idx + normKw.length < normTitle.length
          ? normTitle[idx + normKw.length]
          : undefined;
      if (isWordBoundaryChar(before) && isWordBoundaryChar(after)) {
        score += 15;
      }
      if (targetBucket && itemBucket === targetBucket) {
        score += 25;
      }

      if (score > bestScore) {
        bestScore = score;
        bestItem = item;
      }
    }
  }
  return bestItem;
}

export function detectCategoryFromTitle(title: string): MenuCategory {
  const norm = normalizeArabic(title);
  if (/عرض|خصم|وفر|باكدج|صينيه/.test(norm)) {
    if (/جمبري|سبيط|كابوريا|كاليماري|شرمب/.test(norm)) return "shrimp offers";
    if (/رنجه|ماكريل|مجمد|فيليه/.test(norm)) return "frozen offers";
    return "fish offers";
  }
  const match = findCatalogMatch(title);
  if (match && isAllowedCategory(match.cat)) {
    return match.cat;
  }
  return "fish";
}

export function parseTextMenu(rawText: string): ParsedImportItem[] {
  const raw = normalizeDigits(rawText.trim());
  if (!raw) return [];

  if (raw.startsWith("[")) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length > 0) {
        return arr
          .filter((r) => r && typeof r === "object" && r.title)
          .map((r) => ({
            title: String(r.title).trim(),
            price: normalizeDigits(String(r.price ?? "")).trim(),
            old_price: normalizeDigits(String(r.old_price ?? "")).trim(),
            unit: String(r.unit || "ج.م / كيلو").trim(),
            category: isAllowedCategory(String(r.category))
              ? (r.category as MenuCategory)
              : detectCategoryFromTitle(String(r.title)),
            badge: String(r.badge || "").trim(),
            desc: String(r.desc || "").trim(),
          }));
      }
    } catch {
      // fall through to line-by-line parser
    }
  }

  const lines = raw.split(/\r?\n/);
  const parsed: ParsedImportItem[] = [];

  for (let line of lines) {
    line = line.trim();
    if (!line) continue;

    if (line.includes("|")) {
      const parts = line.split("|").map((s) => s.trim());
      if (parts[0] && parts[1]) {
        parsed.push({
          title: parts[0],
          price: parts[1].replace(/[^\d\s\-/]/g, "").trim() || parts[1],
          old_price: parts[2] ? parts[2].replace(/[^\d]/g, "") : "",
          unit: parts[3] || "ج.م / كيلو",
          category: detectCategoryFromTitle(parts[0]),
          badge: "",
          desc: parts[4] || "",
        });
        continue;
      }
    }

    let oldPrice = "";
    const oldMatch = line.match(/(?:بدل|قبل|كان)\s*(\d+)/);
    if (oldMatch) {
      oldPrice = oldMatch[1];
      line = line.replace(oldMatch[0], "").trim();
    }

    const m = line.match(
      /^(.+?)[\s:\-–—]+(\d+(?:\s*[-/]\s*\d+)*)\s*(?:ج\.?م\.?|جنيه|ج)?\s*$/
    );
    if (m) {
      const cleanTitle = m[1].replace(/[()[\]:\-–—]+$/g, "").trim();
      parsed.push({
        title: cleanTitle,
        price: m[2].replace(/\s+/g, " ").trim(),
        old_price: oldPrice,
        unit: "ج.م / كيلو",
        category: detectCategoryFromTitle(cleanTitle),
        badge: "",
        desc: "",
      });
    }
  }

  return parsed;
}

function stripArabicDefiniteArticle(word: string): string {
  if (word.length > 4 && (word.startsWith("وال") || word.startsWith("بال"))) {
    return word.slice(3);
  }
  if (word.length > 3 && word.startsWith("ال")) {
    return word.slice(2);
  }
  return word;
}

function normalizeForMatch(text: string): string {
  return normalizeArabic(text)
    .split(/\s+/)
    .filter(Boolean)
    .map(stripArabicDefiniteArticle)
    .join(" ");
}

export function findBestExistingMatch(
  title: string,
  existingList: Array<{ id: string; title: string; price: string }>,
  usedIds: Set<string>
): { id: string; title: string; price: string } | null {
  const norm = normalizeArabic(title);
  const bare = normalizeForMatch(title);
  if (!norm && !bare) return null;

  for (const ex of existingList) {
    if (usedIds.has(ex.id)) continue;
    const exNorm = normalizeArabic(ex.title);
    const exBare = normalizeForMatch(ex.title);
    if (exNorm === norm || (bare && exBare === bare)) return ex;
  }

  for (const ex of existingList) {
    if (usedIds.has(ex.id)) continue;
    const exNorm = normalizeArabic(ex.title);
    const exBare = normalizeForMatch(ex.title);
    if (
      (exNorm && norm.length >= 3 && (exNorm.includes(norm) || norm.includes(exNorm))) ||
      (exBare && bare.length >= 3 && (exBare.includes(bare) || bare.includes(exBare)))
    ) {
      return ex;
    }
  }

  const genericWords = new Set([
    "سمك",
    "اسماك",
    "بلدي",
    "طازج",
    "طازجه",
    "كبير",
    "كبيره",
    "وسط",
    "صغير",
    "ممتاز",
    "فاخر",
    "سوبر",
    "مشوي",
    "مقلي",
    "بحر",
    "كيلو",
    "عرض",
    "صينيه",
  ]);

  const words = bare.split(/\s+/).filter((w) => w.length >= 2);
  let best: { id: string; title: string; price: string } | null = null;
  let bestScore = 0;

  for (const ex of existingList) {
    if (usedIds.has(ex.id)) continue;
    const exBare = normalizeForMatch(ex.title);
    let score = 0;
    for (const w of words) {
      if (exBare.includes(w)) {
        score += genericWords.has(w) ? 0.2 : 2;
      }
    }
    if (score >= 2 && score > bestScore) {
      bestScore = score;
      best = ex;
    }
  }

  return best;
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
