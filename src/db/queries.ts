import crypto from "node:crypto";
import { asc, eq, max } from "drizzle-orm";
import { client, db } from "./index";
import { appSettings, cookingServices, menuItems } from "./schema";
import {
  DEFAULT_COOKING_SERVICES,
  DEFAULT_MENU_ITEMS,
  DEFAULT_POSTER_SETTINGS,
} from "@/lib/defaults";
import {
  isAllowedCategory,
  normalizeDigits,
  sortMenuItems,
} from "@/lib/arabic";
import { isValidEgyptMobile } from "@/lib/contact";
import type {
  AdminData,
  CookingService,
  GeminiKeySource,
  MenuItem,
  PosterSettings,
  PosterTheme,
  StorefrontData,
  TelegramConfig,
  TelegramTokenSource,
} from "@/lib/types";

let initPromise: Promise<void> | null = null;

export async function ensureDbReady(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await client.execute(`
        CREATE TABLE IF NOT EXISTS menu_items (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          price TEXT NOT NULL,
          old_price TEXT NOT NULL DEFAULT '',
          unit TEXT NOT NULL DEFAULT 'ج.م / كيلو',
          desc TEXT NOT NULL DEFAULT '',
          badge TEXT NOT NULL DEFAULT '',
          category TEXT NOT NULL DEFAULT 'fish',
          image TEXT NOT NULL DEFAULT 'shrimp.webp',
          available INTEGER NOT NULL DEFAULT 1,
          sort_order INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL DEFAULT ''
        )
      `);

      await client.execute(`
        CREATE TABLE IF NOT EXISTS cooking_services (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          price TEXT NOT NULL,
          sort_order INTEGER NOT NULL DEFAULT 0
        )
      `);

      await client.execute(`
        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        )
      `);

      const existing = await db.select({ id: menuItems.id }).from(menuItems).limit(1);
      if (existing.length === 0) {
        const now = new Date().toISOString();
        const sortedDefaults = sortMenuItems(DEFAULT_MENU_ITEMS);

        await db.insert(menuItems).values(
          sortedDefaults.map((item, idx) => ({
            id: item.id,
            title: item.title,
            price: item.price,
            oldPrice: item.oldPrice,
            unit: item.unit,
            desc: item.desc,
            badge: item.badge,
            category: item.category,
            image: item.image,
            available: item.available ? 1 : 0,
            sortOrder: idx,
            updatedAt: now,
          }))
        );

        await db.insert(cookingServices).values(
          DEFAULT_COOKING_SERVICES.map((srv, idx) => ({
            title: srv.title,
            price: srv.price,
            sortOrder: idx,
          }))
        );

        await db
          .insert(appSettings)
          .values([
            { key: "hero_deal_id", value: "shrimp_super" },
            {
              key: "poster_settings",
              value: JSON.stringify(DEFAULT_POSTER_SETTINGS),
            },
          ])
          .onConflictDoNothing();
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

function selectHeroDeal(items: MenuItem[], heroDealId: string): MenuItem | null {
  if (heroDealId) {
    const found = items.find((it) => it.id === heroDealId && it.available);
    if (found) return found;
  }
  const withOldPrice = items.find((it) => it.available && Boolean(it.oldPrice));
  if (withOldPrice) return withOldPrice;
  return items.find((it) => it.available) || null;
}

export async function getLatestMenuUpdatedAt(): Promise<Date> {
  try {
    await ensureDbReady();
    const rows = await db
      .select({ latest: max(menuItems.updatedAt) })
      .from(menuItems);
    const latest = rows[0]?.latest;
    if (latest) {
      const parsed = new Date(latest);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed;
      }
    }
  } catch {
    // Fallback to current date if DB is unavailable during build
  }
  return new Date();
}

export async function getStorefrontData(): Promise<StorefrontData> {
  await ensureDbReady();

  const [rawItems, rawServices, settingsRows] = await Promise.all([
    db.select().from(menuItems).orderBy(asc(menuItems.sortOrder)),
    db.select().from(cookingServices).orderBy(asc(cookingServices.sortOrder)),
    db.select().from(appSettings),
  ]);

  const settingsMap = new Map(settingsRows.map((r) => [r.key, r.value]));

  const items: MenuItem[] = sortMenuItems(
    rawItems.map((row) => ({
      id: row.id,
      title: row.title,
      price: row.price,
      oldPrice: row.oldPrice || "",
      unit: row.unit || "ج.م / كيلو",
      desc: row.desc || "",
      badge: row.badge || "",
      category: isAllowedCategory(row.category) ? row.category : "fish",
      image: row.image || "shrimp.webp",
      available: Boolean(row.available),
    }))
  );

  const services: CookingService[] = rawServices.map((s) => ({
    id: s.id,
    title: s.title,
    price: s.price,
  }));

  const heroDealId = settingsMap.get("hero_deal_id") || "shrimp_super";
  let posterSettings: PosterSettings = { ...DEFAULT_POSTER_SETTINGS };
  const rawPoster = settingsMap.get("poster_settings");
  if (rawPoster) {
    try {
      const parsed = JSON.parse(rawPoster);
      if (parsed && typeof parsed === "object") {
        posterSettings = { ...DEFAULT_POSTER_SETTINGS, ...parsed };
      }
    } catch {
      // keep defaults
    }
  }
  if (!isValidEgyptMobile(posterSettings.phone1)) {
    posterSettings.phone1 = DEFAULT_POSTER_SETTINGS.phone1;
  }
  if (!isValidEgyptMobile(posterSettings.phone2)) {
    posterSettings.phone2 = DEFAULT_POSTER_SETTINGS.phone2;
  }

  return {
    items,
    cookingServices: services,
    heroDealId,
    heroDeal: selectHeroDeal(items, heroDealId),
    posterSettings,
  };
}

export async function getGeminiKeyInfo(): Promise<{
  key: string;
  source: GeminiKeySource;
}> {
  const envKey = (process.env.GEMINI_API_KEY || "").trim();
  if (envKey) {
    return { key: envKey, source: "env" };
  }
  await ensureDbReady();
  const rows = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, "gemini_api_key"))
    .limit(1);
  const dbKey = (rows[0]?.value || "").trim();
  if (dbKey) {
    return { key: dbKey, source: "db" };
  }
  return { key: "", source: "none" };
}

export async function saveGeminiApiKey(key: string): Promise<void> {
  await ensureDbReady();
  await db
    .insert(appSettings)
    .values({ key: "gemini_api_key", value: key.trim() })
    .onConflictDoUpdate({
      target: appSettings.key,
      set: { value: key.trim() },
    });
}

export async function deleteGeminiApiKey(): Promise<void> {
  await ensureDbReady();
  await db.delete(appSettings).where(eq(appSettings.key, "gemini_api_key"));
}

export async function getAdminData(): Promise<AdminData> {
  const [storefront, keyInfo] = await Promise.all([
    getStorefrontData(),
    getGeminiKeyInfo(),
  ]);
  return {
    ...storefront,
    geminiKeySource: keyInfo.source,
  };
}

export async function saveAdminData(input: {
  items: MenuItem[];
  cookingServices: CookingService[];
  heroDealId: string;
  posterSettings: PosterSettings;
}): Promise<{ data: AdminData; message: string }> {
  await ensureDbReady();

  const cleanItems: MenuItem[] = [];
  const usedIds = new Set<string>();
  for (let i = 0; i < (input.items || []).length; i++) {
    const raw = input.items[i];
    const title = String(raw?.title || "").trim();
    if (!title) continue;

    const price = normalizeDigits(String(raw.price || "")).trim();
    let oldPrice = normalizeDigits(String(raw.oldPrice || "")).trim();
    if (oldPrice === price) oldPrice = "";

    const category = isAllowedCategory(String(raw.category || ""))
      ? raw.category
      : "fish";

    const baseId =
      String(raw.id || "")
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "_") || `item_${Date.now()}_${i}`;
    let id = baseId;
    let suffix = 1;
    while (usedIds.has(id)) {
      id = `${baseId}_${suffix++}`;
    }
    usedIds.add(id);

    cleanItems.push({
      id,
      title,
      price,
      oldPrice,
      unit: String(raw.unit || "ج.م / كيلو").trim() || "ج.م / كيلو",
      desc: String(raw.desc || "").trim(),
      badge: String(raw.badge || "").trim(),
      category,
      image: String(raw.image || "shrimp.webp").trim() || "shrimp.webp",
      available: Boolean(raw.available),
    });
  }

  const sortedItems = sortMenuItems(cleanItems);

  let heroDealId = String(input.heroDealId || "").trim();
  let heroFallback = "";
  const firstAvailable = sortedItems.find((it) => it.available)?.id || "";
  const firstAny = sortedItems[0]?.id || "shrimp_super";
  const heroIsValid = sortedItems.some(
    (it) => it.id === heroDealId && it.available
  );

  if (!heroIsValid && sortedItems.length > 0) {
    heroDealId = firstAvailable || firstAny;
    heroFallback =
      " (تم تحديث عرض الهيرو تلقائياً لأن الصنف المختار سابقاً محذوف أو مخفي)";
  }

  const cleanServices: CookingService[] = (input.cookingServices || [])
    .filter((s) => String(s?.title || "").trim() !== "")
    .map((s) => ({
      title: String(s.title).trim(),
      price: String(s.price || "").trim(),
    }));

  const cleanPoster: PosterSettings = { ...DEFAULT_POSTER_SETTINGS };
  (Object.keys(DEFAULT_POSTER_SETTINGS) as Array<keyof PosterSettings>).forEach(
    (key) => {
      if (input.posterSettings && typeof input.posterSettings[key] === "string") {
        cleanPoster[key] = input.posterSettings[key].trim();
      }
    }
  );
  if (!isValidEgyptMobile(cleanPoster.phone1)) {
    cleanPoster.phone1 = DEFAULT_POSTER_SETTINGS.phone1;
  }
  if (!isValidEgyptMobile(cleanPoster.phone2)) {
    cleanPoster.phone2 = DEFAULT_POSTER_SETTINGS.phone2;
  }

  const now = new Date().toISOString();

  await db.transaction(async (tx) => {
    await tx.delete(menuItems);
    if (sortedItems.length > 0) {
      await tx.insert(menuItems).values(
        sortedItems.map((item, idx) => ({
          id: item.id,
          title: item.title,
          price: item.price,
          oldPrice: item.oldPrice,
          unit: item.unit,
          desc: item.desc,
          badge: item.badge,
          category: item.category,
          image: item.image,
          available: item.available ? 1 : 0,
          sortOrder: idx,
          updatedAt: now,
        }))
      );
    }

    await tx.delete(cookingServices);
    if (cleanServices.length > 0) {
      await tx.insert(cookingServices).values(
        cleanServices.map((srv, idx) => ({
          title: srv.title,
          price: srv.price,
          sortOrder: idx,
        }))
      );
    }

    await tx
      .insert(appSettings)
      .values({ key: "hero_deal_id", value: heroDealId })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { value: heroDealId },
      });

    await tx
      .insert(appSettings)
      .values({ key: "poster_settings", value: JSON.stringify(cleanPoster) })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { value: JSON.stringify(cleanPoster) },
      });
  });

  const data = await getAdminData();
  return {
    data,
    message: `تم حفظ جميع الأسعار وتحديث المنيو بنجاح! تم تحديث الموقع مباشرة للزوار.${heroFallback}`,
  };
}

export async function resetToDefaults(): Promise<AdminData> {
  await saveAdminData({
    items: DEFAULT_MENU_ITEMS,
    cookingServices: DEFAULT_COOKING_SERVICES,
    heroDealId: "shrimp_super",
    posterSettings: DEFAULT_POSTER_SETTINGS,
  });
  return getAdminData();
}

export async function getAppSettingJson<T>(key: string): Promise<T | null> {
  await ensureDbReady();
  const rows = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, key))
    .limit(1);
  const raw = rows[0]?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function setAppSettingJson(
  key: string,
  value: unknown
): Promise<void> {
  await ensureDbReady();
  await db
    .insert(appSettings)
    .values({ key, value: JSON.stringify(value) })
    .onConflictDoUpdate({
      target: appSettings.key,
      set: { value: JSON.stringify(value) },
    });
}

export async function deleteAppSetting(key: string): Promise<void> {
  await ensureDbReady();
  await db.delete(appSettings).where(eq(appSettings.key, key));
}

interface StoredTelegramConfig {
  botToken?: string;
  allowedChatIds?: string[];
  webhookSecret?: string;
  defaultPosterTheme?: PosterTheme;
}

function normalizeChatIdList(raw: unknown): string[] {
  const arr = Array.isArray(raw)
    ? raw.map((v) => String(v))
    : String(raw || "").split(/[\s,]+/);
  return Array.from(
    new Set(
      arr
        .map((s) => s.trim())
        .filter((s) => /^-?\d+$/.test(s))
    )
  );
}

export async function getTelegramConfig(): Promise<TelegramConfig> {
  const stored =
    (await getAppSettingJson<StoredTelegramConfig>("telegram_config")) || {};

  const envToken = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const dbToken = (stored.botToken || "").trim();

  let botToken = "";
  let tokenSource: TelegramTokenSource = "none";
  if (envToken) {
    botToken = envToken;
    tokenSource = "env";
  } else if (dbToken) {
    botToken = dbToken;
    tokenSource = "db";
  }

  const envChatIds = normalizeChatIdList(process.env.TELEGRAM_ALLOWED_CHAT_IDS);
  const allowedChatIds =
    envChatIds.length > 0
      ? envChatIds
      : normalizeChatIdList(stored.allowedChatIds);

  let webhookSecret =
    (process.env.TELEGRAM_WEBHOOK_SECRET || "").trim() ||
    (stored.webhookSecret || "").trim();

  if (!webhookSecret) {
    webhookSecret = crypto.randomBytes(20).toString("hex");
    await setAppSettingJson("telegram_config", {
      ...stored,
      webhookSecret,
    });
  }

  const defaultPosterTheme: PosterTheme =
    stored.defaultPosterTheme === "solid" ? "solid" : "ocean";

  return {
    botToken,
    tokenSource,
    allowedChatIds,
    webhookSecret,
    defaultPosterTheme,
  };
}

export async function saveTelegramConfig(patch: {
  botToken?: string;
  clearBotToken?: boolean;
  allowedChatIds?: string[];
  defaultPosterTheme?: PosterTheme;
}): Promise<TelegramConfig> {
  const current =
    (await getAppSettingJson<StoredTelegramConfig>("telegram_config")) || {};

  const next: StoredTelegramConfig = { ...current };

  if (patch.clearBotToken) {
    delete next.botToken;
  } else if (typeof patch.botToken === "string" && patch.botToken.trim()) {
    next.botToken = patch.botToken.trim();
  }

  if (patch.allowedChatIds !== undefined) {
    next.allowedChatIds = normalizeChatIdList(patch.allowedChatIds);
  }

  if (
    patch.defaultPosterTheme === "ocean" ||
    patch.defaultPosterTheme === "solid"
  ) {
    next.defaultPosterTheme = patch.defaultPosterTheme;
  }

  if (!next.webhookSecret) {
    next.webhookSecret = crypto.randomBytes(20).toString("hex");
  }

  await setAppSettingJson("telegram_config", next);
  return getTelegramConfig();
}
