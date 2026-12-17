import type { CookingService, MenuItem } from "@/types";
import { normalizeArabic, normalizeDigits } from "./arabic";

type SeafoodType =
  | "ready"
  | "crab"
  | "shrimp"
  | "calamari"
  | "shellfish"
  | "fillet"
  | "flat_or_tiny_fish"
  | "fish";

const READY_KEYWORDS = [
  "رنجة",
  "رنجه",
  "فسيخ",
  "ملوحة",
  "ملوحه",
  "ارز",
  "رز",
  "سلطة",
  "سلطه",
  "طحينة",
  "طحينه",
  "مسقعة",
  "مسقعه",
  "بابا غنوج",
  "شوربة جاهزة",
  "طبق جاهز",
];

const CRAB_KEYWORDS = ["كابوريا", "كابوريه", "قبقب", "سرطان"];
const SHRIMP_KEYWORDS = ["جمبري", "جمبرى", "شرمب", "روبيان", "استاكوزا"];
const CALAMARI_KEYWORDS = ["سبيط", "كاليماري", "كالماري", "حبار", "اخطبوط"];
const SHELLFISH_KEYWORDS = [
  "جندوفلي",
  "جندوفلى",
  "بكلويز",
  "بلح بحر",
  "محار",
  "ام الخلول",
];
const FILLET_KEYWORDS = ["فيليه", "فيلية", "فليه"];
const FLAT_OR_TINY_FISH_KEYWORDS = [
  "موسى",
  "موسي",
  "غطيان",
  "بساريا",
  "انشوجة",
  "سردين",
];

const SHRIMP_SRV = ["جمبري", "جمبرى", "شرمب", "روبيان"];
const CRAB_SRV = ["كابوريا", "كابوريه", "قبقب", "سرطان"];
const CALAMARI_SRV = ["سبيط", "كاليماري", "كالماري", "حبار"];
const SHELLFISH_SRV = ["جندوفلي", "جندوفلى", "بكلويز", "محار", "بلح بحر"];
const SHRIMP_STYLE_SRV = [
  "بترفلاي",
  "وايت صوص",
  "ريد صوص",
  "سي فود",
  "سيفود",
];
const STUFFED_RADDA_SRV = ["ردة", "حشو"];
const FISH_POTATO_SRV = ["بطاطس", "بالسمك"];
const SPECIES_SPECIFIC_NON_FISH = [
  ...SHRIMP_SRV,
  ...CRAB_SRV,
  ...CALAMARI_SRV,
  ...SHELLFISH_SRV,
];

function matchesAny(text: string, keywords: string[]): boolean {
  const norm = normalizeArabic(text);
  return keywords.some((kw) => norm.includes(normalizeArabic(kw)));
}

function detectSeafoodType(item: MenuItem): SeafoodType {
  if (item.category === "sides" || matchesAny(item.title, READY_KEYWORDS)) {
    return "ready";
  }
  if (matchesAny(item.title, CRAB_KEYWORDS)) return "crab";
  if (matchesAny(item.title, SHRIMP_KEYWORDS) || item.category.includes("shrimp")) {
    // Only treat as shrimp if it's not calamari/shellfish/crab
    if (matchesAny(item.title, CALAMARI_KEYWORDS)) return "calamari";
    if (matchesAny(item.title, SHELLFISH_KEYWORDS)) return "shellfish";
    return "shrimp";
  }
  if (matchesAny(item.title, CALAMARI_KEYWORDS)) return "calamari";
  if (matchesAny(item.title, SHELLFISH_KEYWORDS)) return "shellfish";
  if (matchesAny(item.title, FILLET_KEYWORDS)) return "fillet";
  if (matchesAny(item.title, FLAT_OR_TINY_FISH_KEYWORDS)) {
    return "flat_or_tiny_fish";
  }
  return "fish";
}

/**
 * Parses a single numeric cooking price like "45 ج.م" -> 45.
 * Returns null for range prices like "40 / 45 ج.م" or empty strings.
 */
export function parseCookingPrice(priceStr?: string | null): number | null {
  const clean = normalizeDigits(String(priceStr || "")).trim();
  if (!clean) return null;
  if (/[-/]/.test(clean)) return null;
  const match = clean.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) ? num : null;
}

/**
 * Filters cooking services to match the item's seafood species/type.
 * Returns [] for ready-to-eat items, sides, salads, and rice.
 */
export function getRelevantCookingServices(
  item: MenuItem,
  services: CookingService[]
): CookingService[] {
  if (!services || services.length === 0) return [];

  const type = detectSeafoodType(item);
  if (type === "ready") return [];

  if (type === "crab") {
    const crabSpecific = services.filter((s) => matchesAny(s.title, CRAB_SRV));
    if (crabSpecific.length > 0) return crabSpecific;

    return services.filter(
      (s) =>
        matchesAny(s.title, ["شوربة", "مسلوق", "شوي فحم"]) &&
        !matchesAny(s.title, [
          ...SHRIMP_SRV,
          ...CALAMARI_SRV,
          ...STUFFED_RADDA_SRV,
          ...FISH_POTATO_SRV,
          "سنجاري",
        ])
    );
  }

  if (type === "shrimp") {
    const shrimpSpecific = services.filter((s) =>
      matchesAny(s.title, [...SHRIMP_SRV, ...SHRIMP_STYLE_SRV])
    );
    if (shrimpSpecific.length > 0) {
      return [...shrimpSpecific].sort((a, b) => {
        const aIsShrimp = matchesAny(a.title, SHRIMP_SRV) ? 0 : 1;
        const bIsShrimp = matchesAny(b.title, SHRIMP_SRV) ? 0 : 1;
        return aIsShrimp - bIsShrimp;
      });
    }

    return services.filter(
      (s) =>
        matchesAny(s.title, ["قلي", "شوي", "طاجن", "صواني"]) &&
        !matchesAny(s.title, [
          ...CRAB_SRV,
          ...CALAMARI_SRV,
          ...SHELLFISH_SRV,
          ...STUFFED_RADDA_SRV,
          ...FISH_POTATO_SRV,
          "سنجاري",
        ])
    );
  }

  if (type === "calamari") {
    const filtered = services.filter(
      (s) =>
        matchesAny(s.title, CALAMARI_SRV) ||
        (matchesAny(s.title, [
          "قلي",
          "طاجن",
          "صواني",
          "وايت صوص",
          "ريد صوص",
          "شوربة",
        ]) &&
          !matchesAny(s.title, [
            ...SHRIMP_SRV,
            ...CRAB_SRV,
            ...SHELLFISH_SRV,
            ...STUFFED_RADDA_SRV,
            ...FISH_POTATO_SRV,
          ]))
    );
    return [...filtered].sort((a, b) => {
      const aIsCal = matchesAny(a.title, CALAMARI_SRV) ? 0 : 1;
      const bIsCal = matchesAny(b.title, CALAMARI_SRV) ? 0 : 1;
      return aIsCal - bIsCal;
    });
  }

  if (type === "shellfish") {
    const shellSpecific = services.filter(
      (s) =>
        matchesAny(s.title, [...SHELLFISH_SRV, "شوربة"]) &&
        !matchesAny(s.title, [...SHRIMP_SRV, ...CRAB_SRV])
    );
    if (shellSpecific.length > 0) return shellSpecific;

    return services.filter(
      (s) =>
        matchesAny(s.title, ["صواني", "طاجن"]) &&
        !matchesAny(s.title, [
          ...SHRIMP_SRV,
          ...CRAB_SRV,
          ...CALAMARI_SRV,
          ...STUFFED_RADDA_SRV,
          ...FISH_POTATO_SRV,
          "قلي",
          "سنجاري",
        ])
    );
  }

  if (type === "fillet" || type === "flat_or_tiny_fish") {
    return services.filter(
      (s) =>
        !matchesAny(s.title, [
          ...SPECIES_SPECIFIC_NON_FISH,
          ...STUFFED_RADDA_SRV,
        ])
    );
  }

  // Whole fish (fresh or frozen)
  return services.filter(
    (s) => !matchesAny(s.title, SPECIES_SPECIFIC_NON_FISH)
  );
}

export function isWeightBasedUnit(unit?: string | null): boolean {
  return normalizeArabic(unit).includes("كيلو");
}
