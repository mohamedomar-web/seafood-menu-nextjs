import crypto from "node:crypto";
import {
  detectCategoryFromTitle,
  findBestExistingMatch,
  findCatalogMatch,
  getDefaultImageForCategory,
  isAllowedCategory,
  normalizeDigits,
  parseTextMenu,
} from "@/lib/arabic";
import { ALLOWED_CATEGORIES } from "@/lib/defaults";
import { isValidEgyptMobile } from "@/lib/contact";
import { buildSeafoodImagePrompt } from "@/lib/image-prompt";
import { saveUploadedImage } from "@/lib/uploads";
import type {
  CookingService,
  MenuCategory,
  MenuItem,
  ParsedImportItem,
  PosterSettings,
} from "@/lib/types";

export class MenuAiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function parseMenuImageWithAI(options: {
  imageBase64: string;
  mimeType: string;
  apiKey: string;
  knownTitles?: string[];
}): Promise<{
  items: ParsedImportItem[];
  cookingServices: CookingService[];
  posterPatch: Partial<PosterSettings>;
}> {
  const { imageBase64, mimeType, apiKey, knownTitles = [] } = options;

  const knownHint =
    knownTitles.length > 0
      ? `\nأسماء الأصناف الموجودة حالياً في المنيو للمساعدة في التطابق: ${knownTitles.join("، ")}.\n`
      : "";

  const prompt =
    "أنت خبير في قراءة وتجهيز قوائم أسعار محلات الأسماك المصرية (سواء ورقة مكتوبة بخط اليد، ملاحظة سريعة، بوستر مصمم، أو صورة واتساب).\n" +
    "استخرج من الصورة:\n" +
    "1) `items`: كل أصناف الأسماك والمأكولات البحرية والمجمدات والأرز والسلطات.\n" +
    "2) `cooking_services`: أسعار خدمات التسوية والطهي (إن وجدت في الصورة).\n" +
    "3) `poster_settings`: أرقام التليفونات وملاحظات الصوصات وملاحظة الفوتر (إن وجدت في الصورة).\n\n" +
    "قواعد صارمة جداً:\n" +
    "- اقرأ الخط اليدوي بعناية وصحح أي أخطاء إملائية شائعة لأسماء الأسماك المصرية (مثل: بلطي، بوري، دنيس، قاروص، لوت، شراغيش، مرجان، وقار، جمبري، سبيط، كابوريا، جندوفلي، شاخورة، بلاميطة، رنجة، فيليه، أرز صيادية، مسقعة، طحينة، سلطة، بابا غنوج).\n" +
    "- حوّل جميع الأرقام العربية (٠١٢٣٤٥٦٧٨٩) إلى إنجليزية (0123456789).\n" +
    '- احتفظ بنطاقات الأسعار أو الأحجام كما هي (مثل "15 / 20" أو "190 - 400" أو "40 / 45"). تجاهل أي سطر بدون سعر.\n' +
    '- إذا كان هناك سعر قديم مشطوب عليه أو مكتوب تحته مثل "من 1200ج" أو "بدل 1200"، ضعه في `old_price` والسعر الجديد في `price`، واجعل الفئة تحتوي على `offers` (مثلاً `shrimp offers`).\n' +
    '- إذا ذُكر "الربع" أو "ربع كيلو" (مثل بيض سبيط الربع 225)، اجعل `unit` = "ج.م / ربع كيلو". وللسلطة والطحينة والمسقعة وبابا غنوج اجعل `unit` = "ج.م / علبة". وللأسعار المتعددة (مثل أرز صيادية 15/20) اجعل `unit` = "ج.م". وغير ذلك "ج.م / كيلو".\n' +
    '- إذا جمع سطر واحد أكثر من صنف بسعر مشترك (مثل "طحينة سلطة خضراء بابا غنوج 10ج")، افصلهم إلى 3 أصناف مستقلة بنفس السعر وفئة `sides` ووحدة `ج.م / علبة`.\n' +
    '- الأصناف الموجودة تحت عنوان "المجمدات" (مثل شاخورة كبيرة، شاخورة وسط، بلاميطة، مازيلا، رنجة) ضعها في فئة `frozen` (أو `frozen offers` لو عليها خصم).\n' +
    "- اكتب لكل صنف `desc` مصري شهي ومختصر (6 إلى 14 كلمة) يدمج أي تفاصيل وزن أو عدد حبات أو جودة مذكورة في الصورة، ولا تترك `desc` فارغاً أبداً.\n" +
    '- اكتب لكل صنف `badge` قصيرة (1 إلى 3 كلمات) مثل: "وفر 300 ج.م"، "الأكثر طلباً"، "عالفرازة"، "لحم صافي"، "مبطرخة"، "ربع كيلو"، "طازج يومياً".' +
    knownHint;

  const endpoint =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

  const geminiRes = await fetch(endpoint, {
    method: "POST",
    signal: AbortSignal.timeout(55_000),
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: imageBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        thinkingConfig: { thinkingBudget: 0 },
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            items: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  title: { type: "STRING" },
                  price: { type: "STRING" },
                  old_price: { type: "STRING" },
                  unit: { type: "STRING" },
                  category: {
                    type: "STRING",
                    enum: ALLOWED_CATEGORIES,
                  },
                  badge: { type: "STRING" },
                  desc: { type: "STRING" },
                },
                required: [
                  "title",
                  "price",
                  "old_price",
                  "unit",
                  "category",
                  "badge",
                  "desc",
                ],
              },
            },
            cooking_services: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  title: { type: "STRING" },
                  price: { type: "STRING" },
                },
                required: ["title", "price"],
              },
            },
            poster_settings: {
              type: "OBJECT",
              properties: {
                phone1: { type: "STRING" },
                phone2: { type: "STRING" },
                cooking_note: { type: "STRING" },
                order_banner: { type: "STRING" },
                footer_note: { type: "STRING" },
              },
            },
          },
          required: ["items", "cooking_services"],
        },
      },
    }),
  });

  const geminiBody = await geminiRes.json().catch(() => null);

  if (!geminiRes.ok) {
    const errMsg = geminiBody?.error?.message || `HTTP ${geminiRes.status}`;
    throw new MenuAiError(`خطأ من Gemini API: ${errMsg}`, 502);
  }

  const candidate = geminiBody?.candidates?.[0] || {};
  const finishReason = candidate?.finishReason || "";

  if (finishReason === "SAFETY" || finishReason === "RECITATION") {
    throw new MenuAiError(
      "تم رفض تحليل الصورة بواسطة سياسات الأمان في Gemini. جرب صورة أخرى أو استخدم الاستيراد بالنص.",
      400
    );
  }

  let textOut = "";
  if (Array.isArray(candidate?.content?.parts)) {
    for (const part of candidate.content.parts) {
      if (part?.thought) continue;
      if (typeof part?.text === "string") {
        textOut += part.text;
      }
    }
  }

  textOut = textOut.trim().replace(/^```(?:json)?\s*|\s*```$/gm, "");

  let decoded: unknown = null;
  try {
    decoded = JSON.parse(textOut);
  } catch {
    decoded = null;
  }

  const rawItems = Array.isArray(decoded)
    ? decoded
    : decoded &&
        typeof decoded === "object" &&
        Array.isArray((decoded as { items?: unknown }).items)
      ? (decoded as { items: unknown[] }).items
      : null;

  if (!rawItems) {
    if (finishReason === "MAX_TOKENS") {
      throw new MenuAiError(
        "القائمة في الصورة طويلة جداً وانقطع الرد. جرب تقسيمها على صورتين أو استخدم الاستيراد بالنص.",
        400
      );
    }
    throw new MenuAiError(
      "لم نتمكن من قراءة القائمة من الصورة بشكل صحيح. جرب صورة أوضح أو استخدم الاستيراد بالنص.",
      400
    );
  }

  const clean: ParsedImportItem[] = [];
  for (const row of rawItems) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const title = String(r.title || "").trim();
    if (!title) continue;

    const rawCat = String(r.category || "fish").trim();
    const category: MenuCategory = isAllowedCategory(rawCat) ? rawCat : "fish";
    const price = normalizeDigits(String(r.price || "")).trim();
    let oldPrice = normalizeDigits(String(r.old_price || "")).trim();

    if (
      !oldPrice ||
      !/\d/.test(oldPrice) ||
      oldPrice === "0" ||
      oldPrice === price
    ) {
      oldPrice = "";
    }

    let badge = String(r.badge || "").trim();
    if (!badge && oldPrice) {
      const pNum = parseInt(price, 10);
      const oNum = parseInt(oldPrice, 10);
      if (!Number.isNaN(pNum) && !Number.isNaN(oNum) && oNum > pNum) {
        badge = `وفر ${oNum - pNum} ج.م`;
      }
    }

    const matched = findCatalogMatch(title, category);

    clean.push({
      title,
      price,
      old_price: oldPrice,
      unit: String(r.unit || "").trim() || "ج.م / كيلو",
      category,
      badge,
      desc: String(r.desc || "").trim(),
      image: matched ? matched.file : getDefaultImageForCategory(category),
      catalogMatched: Boolean(matched),
    });
  }

  if (clean.length === 0) {
    throw new MenuAiError(
      "لم يتم العثور على أصناف وأسعار واضحة داخل الصورة.",
      400
    );
  }

  const rawServices =
    decoded &&
    typeof decoded === "object" &&
    !Array.isArray(decoded) &&
    Array.isArray((decoded as { cooking_services?: unknown }).cooking_services)
      ? (decoded as { cooking_services: unknown[] }).cooking_services
      : [];

  const cookingServices: CookingService[] = [];
  for (const s of rawServices) {
    if (!s || typeof s !== "object") continue;
    const sr = s as Record<string, unknown>;
    const sTitle = String(sr.title || "").trim();
    let sPrice = normalizeDigits(String(sr.price || "")).trim();
    if (!sTitle || !sPrice) continue;
    if (!sPrice.includes("ج")) {
      sPrice = `${sPrice} ج.م`;
    }
    cookingServices.push({ title: sTitle, price: sPrice });
  }

  const posterPatch: Partial<PosterSettings> = {};
  if (
    decoded &&
    typeof decoded === "object" &&
    !Array.isArray(decoded) &&
    (decoded as { poster_settings?: unknown }).poster_settings &&
    typeof (decoded as { poster_settings?: unknown }).poster_settings ===
      "object"
  ) {
    const ps = (decoded as { poster_settings: Record<string, unknown> })
      .poster_settings;
    if (typeof ps.phone1 === "string" && ps.phone1.trim()) {
      const p1 = normalizeDigits(ps.phone1).trim();
      if (isValidEgyptMobile(p1)) posterPatch.phone1 = p1;
    }
    if (typeof ps.phone2 === "string" && ps.phone2.trim()) {
      const p2 = normalizeDigits(ps.phone2).trim();
      if (isValidEgyptMobile(p2)) posterPatch.phone2 = p2;
    }
    if (typeof ps.cooking_note === "string" && ps.cooking_note.trim()) {
      posterPatch.cooking_note = ps.cooking_note.trim();
    }
    if (typeof ps.order_banner === "string" && ps.order_banner.trim()) {
      posterPatch.order_banner = ps.order_banner.trim();
    }
    if (typeof ps.footer_note === "string" && ps.footer_note.trim()) {
      posterPatch.footer_note = ps.footer_note.trim();
    }
  }

  return { items: clean, cookingServices, posterPatch };
}

export type BotTextAction =
  | {
      type: "upsert_item";
      targetId?: string;
      title: string;
      price?: string;
      oldPrice?: string;
      unit?: string;
      category?: MenuCategory;
      badge?: string;
      desc?: string;
      available?: boolean;
    }
  | {
      type: "toggle_item";
      targetId: string;
      title: string;
      available: boolean;
    }
  | {
      type: "delete_item";
      targetId: string;
      title: string;
    }
  | {
      type: "update_service";
      title: string;
      price: string;
    }
  | {
      type: "set_hero_deal";
      targetId: string;
      title: string;
    };

const CLAUSE_HAS_ACTION_RE =
  /(?:\d+|خلص|خلصت|شطب|شطبت|اقفل|قفل|اخفي|اخفى|وقف|مفيش|مافيش|مش\s+موجود|غير\s+متاح|رجع|رجعت|وصل|وصلت|متاح|اظهر|افتح|احذف|امسح|شيل)/i;

function splitArabicClauses(text: string): string[] {
  const baseParts = text
    .split(/[\r\n،,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const clauses: string[] = [];
  for (const part of baseParts) {
    const waMatches = [...part.matchAll(/\s+و(?=(?:ال)?[\u0600-\u06FF])/g)];
    let lastIdx = 0;
    let splitDone = false;
    for (const m of waMatches) {
      const idx = m.index ?? -1;
      if (idx <= lastIdx) continue;
      const left = part.slice(lastIdx, idx).trim();
      const right = part.slice(idx + 2).trim();
      if (CLAUSE_HAS_ACTION_RE.test(left) && CLAUSE_HAS_ACTION_RE.test(right)) {
        clauses.push(left);
        lastIdx = idx + 2;
        splitDone = true;
      }
    }
    const tail = part.slice(lastIdx).trim();
    if (tail) clauses.push(tail);
    else if (!splitDone) clauses.push(part);
  }
  return clauses;
}

function parseTextCommandOffline(
  text: string,
  existingItems: MenuItem[]
): BotTextAction[] {
  const cleanText = normalizeDigits(text).trim();
  if (!cleanText) return [];

  const actions: BotTextAction[] = [];
  const usedIds = new Set<string>();
  const clauses = splitArabicClauses(cleanText);

  for (const clause of clauses) {
    const hideVerbFirst = clause.match(
      /^(?:اخفي|اخفى|اقفل|قفل|خلص|خلصت|شطب|شطبت|وقف|مفيش|مافيش|مش\s+موجود[ةه]?|غير\s+متاح[ةه]?|نفذ|نفذت|نفد|نفدت)\s+(.+)$/i
    );
    const hideNounFirst = clause.match(
      /^(.+?)\s+(?:خلص|خلصت|شطب|شطبت|اتقفل|اتقفلت|مش\s+موجود[ةه]?|غير\s+متاح[ةه]?|مش\s+متاح[ةه]?|مخلص|مخلصة|نفذ|نفذت|نفد|نفدت)$/i
    );
    const hideName = (hideVerbFirst?.[1] || hideNounFirst?.[1] || "").trim();
    if (hideName) {
      const target = findBestExistingMatch(hideName, existingItems, usedIds);
      if (target) {
        usedIds.add(target.id);
        actions.push({
          type: "toggle_item",
          targetId: target.id,
          title: target.title,
          available: false,
        });
      }
      continue;
    }

    const showVerbFirst = clause.match(
      /^(?:اظهر|افتح|رجع|رجعت|وصل|وصلت|نزل|نزلت|متاح[ةه]?|موجود[ةه]?|شغل)\s+(.+)$/i
    );
    const showNounFirst = clause.match(
      /^(.+?)\s+(?:رجع|رجعت|وصل|وصلت|اتوفر|اتوفرت|متاح[ةه]?|موجود[ةه]?|نزل|نزلت|جاء|جه|جت)$/i
    );
    const showName = (showVerbFirst?.[1] || showNounFirst?.[1] || "").trim();
    if (showName) {
      const target = findBestExistingMatch(showName, existingItems, usedIds);
      if (target) {
        usedIds.add(target.id);
        actions.push({
          type: "toggle_item",
          targetId: target.id,
          title: target.title,
          available: true,
        });
      }
      continue;
    }

    const deleteMatch = clause.match(
      /^(?:احذف|امسح|شيل|الغي|إلغاء)\s+(.+)$/i
    );
    if (deleteMatch) {
      const target = findBestExistingMatch(
        deleteMatch[1].trim(),
        existingItems,
        usedIds
      );
      if (target) {
        usedIds.add(target.id);
        actions.push({
          type: "delete_item",
          targetId: target.id,
          title: target.title,
        });
      }
      continue;
    }

    let work = clause;
    const isExplicitAdd = /^(?:ضيف|اضف|أضف|زود|نزل\s+صنف)\s+/i.test(work);
    work = work
      .replace(/^(?:ضيف|اضف|أضف|زود|نزل\s+صنف)\s+/i, "")
      .replace(/^(?:غير|عدل|حدث|خلي|خلى|اعمل)\s+(?:سعر\s+)?/i, "")
      .replace(/^سعر\s+/i, "")
      .trim();

    let oldPrice = "";
    const oldMatch = work.match(/(?:بدل|بدال|قبل|كان)\s*(\d+(?:\s*[-/]\s*\d+)?)/);
    if (oldMatch) {
      oldPrice = oldMatch[1].replace(/\s+/g, " ").trim();
      work = work.replace(oldMatch[0], "").trim();
    }

    const priceMatch = work.match(
      /^(.+?)\s+(?:بقى|بقي|بقا|صار|بـ|لـ|ل|على|ب)?\s*(\d+(?:\s*[-/]\s*\d+)*)\s*(?:ج\.?م\.?|جنيه|ج)?\s*$/
    );
    if (priceMatch) {
      const cleanTitle = priceMatch[1]
        .replace(/\s+(?:بقى|بقي|بقا|صار|سعره|سعرها|بـ|لـ|ل|ب|على|جديد)$/i, "")
        .replace(/[()[\]:\-–—]+$/g, "")
        .trim();
      const price = priceMatch[2].replace(/\s+/g, " ").trim();
      if (cleanTitle && price) {
        const match = findBestExistingMatch(cleanTitle, existingItems, usedIds);
        if (match) usedIds.add(match.id);
        actions.push({
          type: "upsert_item",
          targetId: match?.id,
          title: match ? match.title : cleanTitle,
          price,
          oldPrice: oldPrice || undefined,
          category: isExplicitAdd && !match ? detectCategoryFromTitle(cleanTitle) : undefined,
          available: true,
        });
        continue;
      }
    }

    const fallbackRows = parseTextMenu(work);
    for (const row of fallbackRows) {
      const match = findBestExistingMatch(row.title, existingItems, usedIds);
      if (match) usedIds.add(match.id);
      actions.push({
        type: "upsert_item",
        targetId: match?.id,
        title: match ? match.title : row.title,
        price: row.price,
        oldPrice: row.old_price,
        unit: row.unit,
        category: row.category,
        badge: row.badge,
        desc: row.desc,
        available: true,
      });
    }
  }

  return actions;
}

export async function parseTextCommandWithAI(options: {
  text: string;
  apiKey: string;
  existingItems: MenuItem[];
  cookingServices: CookingService[];
}): Promise<BotTextAction[]> {
  const { text, apiKey, existingItems, cookingServices } = options;

  if (!apiKey) {
    return parseTextCommandOffline(text, existingItems);
  }

  const catalogSummary = existingItems
    .map(
      (it) =>
        `{id:"${it.id}", title:"${it.title}", price:"${it.price}", available:${it.available}}`
    )
    .join("\n");

  const servicesSummary = cookingServices
    .map((s) => `${s.title}: ${s.price}`)
    .join(" | ");

  const prompt =
    "أنت مساعد ذكي لإدارة منيو محل أسماك أبو عمار عبر تليجرام.\n" +
    "المستخدم سيبعت لك رسالة بالعامية المصرية لتعديل أسعار، إضافة صنف جديد، إخفاء/إظهار صنف، حذف صنف، أو تعديل سعر خدمة تسوية.\n\n" +
    "الأصناف الحالية في المنيو:\n" +
    catalogSummary +
    "\n\nخدمات التسوية الحالية:\n" +
    servicesSummary +
    "\n\nرسالة المستخدم:\n" +
    normalizeDigits(text) +
    "\n\nالقواعد:\n" +
    "- استخدم `upsert_item` لتعديل سعر صنف موجود (مع وضع `targetId` المطابق من القائمة) أو إضافة صنف جديد (بدون `targetId` ومع ملء `category` و`unit` و`badge` و`desc` مصري شهي).\n" +
    "- استخدم `toggle_item` لو طلب إخفاء/قفل/خلص أو إظهار/فتح صنف موجود.\n" +
    "- استخدم `delete_item` لو طلب حذف صنف نهائياً.\n" +
    "- استخدم `update_service` لو طلب تعديل سعر خدمة تسوية (مثل الشوي أو القلي أو الصواني).\n" +
    "- استخدم `set_hero_deal` لو طلب تعيين صنف كعرض اليوم الرئيسي.\n" +
    "- حوّل كل الأرقام للإنجليزية.";

  try {
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        signal: AbortSignal.timeout(30_000),
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            thinkingConfig: { thinkingBudget: 0 },
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                actions: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      type: {
                        type: "STRING",
                        enum: [
                          "upsert_item",
                          "toggle_item",
                          "delete_item",
                          "update_service",
                          "set_hero_deal",
                        ],
                      },
                      targetId: { type: "STRING" },
                      title: { type: "STRING" },
                      price: { type: "STRING" },
                      oldPrice: { type: "STRING" },
                      unit: { type: "STRING" },
                      category: {
                        type: "STRING",
                        enum: ALLOWED_CATEGORIES,
                      },
                      badge: { type: "STRING" },
                      desc: { type: "STRING" },
                      available: { type: "BOOLEAN" },
                    },
                    required: ["type", "title"],
                  },
                },
              },
              required: ["actions"],
            },
          },
        }),
      }
    );

    if (!res.ok) {
      return parseTextCommandOffline(text, existingItems);
    }

    const body = await res.json().catch(() => null);
    let rawOut = "";
    for (const part of body?.candidates?.[0]?.content?.parts || []) {
      if (!part?.thought && typeof part?.text === "string") {
        rawOut += part.text;
      }
    }
    const parsed = JSON.parse(
      rawOut.trim().replace(/^```(?:json)?\s*|\s*```$/gm, "")
    ) as { actions?: BotTextAction[] };

    if (!Array.isArray(parsed?.actions) || parsed.actions.length === 0) {
      return parseTextCommandOffline(text, existingItems);
    }

    const usedIds = new Set<string>();
    return parsed.actions.map((act) => {
      if (
        act.type === "upsert_item" ||
        act.type === "toggle_item" ||
        act.type === "delete_item" ||
        act.type === "set_hero_deal"
      ) {
        const hasValidId =
          Boolean(act.targetId) &&
          existingItems.some((ex) => ex.id === act.targetId);
        if (!hasValidId && act.title) {
          const matched = findBestExistingMatch(
            act.title,
            existingItems,
            usedIds
          );
          if (matched) {
            usedIds.add(matched.id);
            return { ...act, targetId: matched.id };
          }
        }
      }
      return act;
    });
  } catch {
    return parseTextCommandOffline(text, existingItems);
  }
}

const MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export async function tryGenerateStudioImageForItem(options: {
  title: string;
  category: string;
  desc?: string;
  apiKey: string;
}): Promise<string | null> {
  if (!options.apiKey || !options.title.trim()) return null;

  try {
    const prompt = buildSeafoodImagePrompt({
      title: options.title,
      category: options.category,
      desc: options.desc,
    });

    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent",
      {
        method: "POST",
        signal: AbortSignal.timeout(40_000),
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": options.apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ["IMAGE"] },
        }),
      }
    );

    if (!res.ok) return null;
    const body = await res.json().catch(() => null);
    for (const part of body?.candidates?.[0]?.content?.parts || []) {
      const inline = part?.inlineData || part?.inline_data;
      if (inline?.data) {
        const mime = String(inline.mimeType || inline.mime_type || "image/png");
        const ext = MIME_TO_EXT[mime] || "png";
        const filename = `ai-${crypto.randomUUID()}.${ext}`;
        return saveUploadedImage({
          filename,
          buffer: Buffer.from(String(inline.data), "base64"),
          contentType: mime,
        });
      }
    }
    return null;
  } catch {
    return null;
  }
}
