import { revalidatePath } from "next/cache";
import {
  deleteAppSetting,
  getAppSettingJson,
  getGeminiKeyInfo,
  getStorefrontData,
  getTelegramConfig,
  saveAdminData,
  setAppSettingJson,
} from "@/db/queries";
import {
  findBestExistingMatch,
  findCatalogMatch,
  formatWhatsAppMenuText,
  getDefaultImageForCategory,
  normalizeArabic,
  normalizeDigits,
} from "@/lib/arabic";
import {
  MenuAiError,
  parseMenuImageWithAI,
  parseTextCommandWithAI,
  tryGenerateStudioImageForItem,
} from "@/lib/menu-ai";
import { renderMenuPosterPng } from "@/lib/poster-renderer";
import type {
  CookingService,
  MenuItem,
  ParsedImportItem,
  PosterSettings,
  PosterTheme,
} from "@/lib/types";

export interface TelegramUpdate {
  update_id?: number;
  message?: {
    message_id?: number;
    chat?: { id?: number | string };
    text?: string;
    caption?: string;
    photo?: Array<{ file_id: string; file_size?: number }>;
    document?: { file_id: string; mime_type?: string };
  };
  callback_query?: {
    id: string;
    data?: string;
    message?: { chat?: { id?: number | string } };
  };
}

interface PendingImportSnapshot {
  createdAt: string;
  items: ParsedImportItem[];
  cookingServices: CookingService[];
  posterPatch: Partial<PosterSettings>;
}

interface MenuBackupSnapshot {
  savedAt: string;
  items: MenuItem[];
  cookingServices: CookingService[];
  heroDealId: string;
  posterSettings: PosterSettings;
}

const BACKUP_KEY = "telegram_last_backup";

function pendingKey(chatId: string) {
  return `telegram_pending_import:${chatId}`;
}

export async function telegramApi<T = unknown>(
  botToken: string,
  method: string,
  payload?: Record<string, unknown>
): Promise<{ ok: boolean; result?: T; description?: string }> {
  const res = await fetch(
    `https://api.telegram.org/bot${botToken}/${method}`,
    {
      method: "POST",
      signal: AbortSignal.timeout(25_000),
      headers: { "Content-Type": "application/json" },
      body: payload ? JSON.stringify(payload) : undefined,
    }
  );
  const data = (await res.json().catch(() => null)) as {
    ok?: boolean;
    result?: T;
    description?: string;
  } | null;
  return {
    ok: Boolean(data?.ok),
    result: data?.result,
    description: data?.description || (!res.ok ? `HTTP ${res.status}` : undefined),
  };
}

export async function sendTelegramMessage(
  botToken: string,
  chatId: string | number,
  text: string,
  replyMarkup?: Record<string, unknown>
): Promise<void> {
  const safeText =
    text.length > 4000 ? `${text.slice(0, 3985)}\n\n... (تم الاختصار)` : text;

  await telegramApi(botToken, "sendMessage", {
    chat_id: chatId,
    text: safeText,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export async function sendTelegramPhoto(
  botToken: string,
  chatId: string | number,
  pngBuffer: Buffer,
  caption: string,
  replyMarkup?: Record<string, unknown>
): Promise<void> {
  const form = new FormData();
  form.append("chat_id", String(chatId));
  form.append(
    "photo",
    new Blob([new Uint8Array(pngBuffer)], { type: "image/png" }),
    `menu-abu-ammar-${new Date().toISOString().slice(0, 10)}.png`
  );
  if (caption) {
    form.append(
      "caption",
      caption.length > 1000 ? `${caption.slice(0, 990)}...` : caption
    );
  }
  if (replyMarkup) {
    form.append("reply_markup", JSON.stringify(replyMarkup));
  }

  await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
    method: "POST",
    signal: AbortSignal.timeout(30_000),
    body: form,
  });
}

export async function sendTelegramChatAction(
  botToken: string,
  chatId: string | number,
  action: "typing" | "upload_photo"
): Promise<void> {
  await telegramApi(botToken, "sendChatAction", {
    chat_id: chatId,
    action,
  }).catch(() => undefined);
}

export async function answerCallbackQuery(
  botToken: string,
  callbackQueryId: string,
  text?: string
): Promise<void> {
  await telegramApi(botToken, "answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    ...(text ? { text } : {}),
  }).catch(() => undefined);
}

export async function downloadTelegramFile(
  botToken: string,
  fileId: string
): Promise<{ base64: string; mimeType: string }> {
  const info = await telegramApi<{ file_path?: string }>(botToken, "getFile", {
    file_id: fileId,
  });
  const filePath = info.result?.file_path;
  if (!info.ok || !filePath) {
    throw new Error("تعذر تحميل الصورة من سيرفر تليجرام.");
  }

  const fileRes = await fetch(
    `https://api.telegram.org/file/bot${botToken}/${filePath}`,
    { signal: AbortSignal.timeout(25_000) }
  );
  if (!fileRes.ok) {
    throw new Error("فشل تنزيل ملف الصورة من تليجرام.");
  }

  const arrayBuf = await fileRes.arrayBuffer();
  const ext = filePath.split(".").pop()?.toLowerCase();
  const mimeType =
    ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

  return {
    base64: Buffer.from(arrayBuf).toString("base64"),
    mimeType,
  };
}

export async function registerTelegramCommands(botToken: string): Promise<void> {
  await telegramApi(botToken, "setMyCommands", {
    commands: [
      { command: "menu", description: "صورة المنيو الرسمية المحدثة" },
      { command: "menu_solid", description: "صورة المنيو بخلفية كحلي هادئة" },
      { command: "whatsapp", description: "نص المنيو الجاهز لواتساب" },
      { command: "prices", description: "ملخص سريع للأسعار الحالية" },
      { command: "offers", description: "عرض الأصناف اللي عليها خصم" },
      { command: "hide", description: "إخفاء صنف (مثال: /hide البلطي)" },
      { command: "show", description: "إظهار صنف (مثال: /show البلطي)" },
      { command: "undo", description: "التراجع عن آخر تعديل" },
      { command: "myid", description: "معرفة رقم Chat ID الخاص بك" },
      { command: "help", description: "دليل الأوامر والاستخدام" },
    ],
  });
}

export async function sendRenderedMenuToChat(options: {
  botToken: string;
  chatId: string | number;
  baseUrl: string;
  theme: PosterTheme;
}): Promise<void> {
  const { botToken, chatId, baseUrl, theme } = options;
  await sendTelegramChatAction(botToken, chatId, "upload_photo");

  try {
    const pngBuffer = await renderMenuPosterPng({ baseUrl, theme });
    const otherTheme = theme === "ocean" ? "solid" : "ocean";
    const otherLabel =
      otherTheme === "solid" ? "🎨 نسخة كحلي هادئ" : "🌊 نسخة خلفية بحرية";

    await sendTelegramPhoto(
      botToken,
      chatId,
      pngBuffer,
      `🐟 منيو أسماك أبو عمار المحدّث (${new Date().toLocaleDateString("ar-EG")})`,
      {
        inline_keyboard: [
          [
            { text: otherLabel, callback_data: `menu:${otherTheme}` },
            { text: "💬 نص واتساب", callback_data: "whatsapp" },
          ],
        ],
      }
    );
  } catch (err) {
    const store = await getStorefrontData();
    const fallbackText = formatWhatsAppMenuText(
      store.items,
      store.cookingServices,
      store.posterSettings
    );
    const reason = err instanceof Error ? err.message : "خطأ غير متوقع";
    await sendTelegramMessage(
      botToken,
      chatId,
      `⚠️ تعذر توليد صورة البوستر الآن (${reason}).\n\nإليك المنيو النصي مؤقتاً:\n\n${fallbackText}`
    );
  }
}

async function saveBackupSnapshot(): Promise<void> {
  const current = await getStorefrontData();
  const backup: MenuBackupSnapshot = {
    savedAt: new Date().toISOString(),
    items: current.items,
    cookingServices: current.cookingServices,
    heroDealId: current.heroDealId,
    posterSettings: current.posterSettings,
  };
  await setAppSettingJson(BACKUP_KEY, backup);
}

async function applyPendingImport(options: {
  chatId: string;
  mode: "hide" | "keep";
  botToken: string;
  baseUrl: string;
  defaultTheme: PosterTheme;
}): Promise<void> {
  const { chatId, mode, botToken, baseUrl, defaultTheme } = options;
  const pending = await getAppSettingJson<PendingImportSnapshot>(
    pendingKey(chatId)
  );
  if (!pending || !Array.isArray(pending.items) || pending.items.length === 0) {
    await sendTelegramMessage(
      botToken,
      chatId,
      "⚠️ لا يوجد استيراد معلق حالياً. ابعت صورة جديدة لقائمة الأسعار."
    );
    return;
  }

  await saveBackupSnapshot();
  const current = await getStorefrontData();
  const geminiInfo = await getGeminiKeyInfo();
  let nextItems = [...current.items];
  const usedIds = new Set<string>();
  const matchedIds = new Set<string>();
  const addedIds = new Set<string>();
  let updatedCount = 0;
  let addedCount = 0;
  let hiddenCount = 0;
  let aiGeneratedImages = 0;

  for (const row of pending.items) {
    const match = findBestExistingMatch(row.title, nextItems, usedIds);
    if (match) {
      usedIds.add(match.id);
      matchedIds.add(match.id);
      nextItems = nextItems.map((it) => {
        if (it.id !== match.id) return it;
        const nextImg =
          it.image.startsWith("/api/uploads/") || it.image.startsWith("https://")
            ? it.image
            : row.image ||
              findCatalogMatch(row.title, row.category)?.file ||
              it.image;
        return {
          ...it,
          title: row.title.trim(),
          price: row.price.trim(),
          oldPrice: row.old_price.trim(),
          unit: row.unit || it.unit,
          badge: row.badge || it.badge,
          desc: row.desc || it.desc,
          category: row.category || it.category,
          image: nextImg,
          available: true,
        };
      });
      updatedCount++;
    } else {
      let chosenImage =
        row.image ||
        findCatalogMatch(row.title, row.category)?.file ||
        getDefaultImageForCategory(row.category);

      if (!row.catalogMatched && geminiInfo.key && aiGeneratedImages < 2) {
        const generated = await tryGenerateStudioImageForItem({
          title: row.title,
          category: row.category,
          desc: row.desc,
          apiKey: geminiInfo.key,
        });
        if (generated) {
          chosenImage = generated;
          aiGeneratedImages++;
        }
      }

      const newId = `tg_${Date.now()}_${addedCount}`;
      addedIds.add(newId);
      nextItems.push({
        id: newId,
        title: row.title.trim(),
        price: row.price.trim(),
        oldPrice: row.old_price.trim(),
        unit: row.unit || "ج.م / كيلو",
        desc: row.desc || "",
        badge: row.badge || "",
        category: row.category || "fish",
        image: chosenImage,
        available: true,
      });
      addedCount++;
    }
  }

  if (mode === "hide") {
    nextItems = nextItems.map((it) => {
      if (!matchedIds.has(it.id) && !addedIds.has(it.id) && it.available) {
        hiddenCount++;
        return { ...it, available: false };
      }
      return it;
    });
  }

  const nextServices =
    pending.cookingServices.length > 0
      ? pending.cookingServices
      : current.cookingServices;
  const nextPoster =
    pending.posterPatch && Object.keys(pending.posterPatch).length > 0
      ? { ...current.posterSettings, ...pending.posterPatch }
      : current.posterSettings;

  await saveAdminData({
    items: nextItems,
    cookingServices: nextServices,
    heroDealId: current.heroDealId,
    posterSettings: nextPoster,
  });
  revalidatePath("/");
  revalidatePath("/poster-render");
  revalidatePath("/admin");
  revalidatePath("/sitemap.xml");
  await deleteAppSetting(pendingKey(chatId));

  await sendTelegramMessage(
    botToken,
    chatId,
    `✅ تم تحديث المنيو والموقع بنجاح!\n` +
      `• تم تحديث: ${updatedCount} صنف\n` +
      `• تم إضافة: ${addedCount} صنف جديد\n` +
      (hiddenCount > 0 ? `• تم إخفاء: ${hiddenCount} صنف غير موجود\n` : "") +
      (aiGeneratedImages > 0
        ? `• تم توليد ${aiGeneratedImages} صورة استوديو جديدة بالـ AI\n`
        : "") +
      `\nجاري إرسال صورة المنيو المحدثة...`,
    {
      inline_keyboard: [[{ text: "↩️ تراجع عن التعديل", callback_data: "undo" }]],
    }
  );

  await sendRenderedMenuToChat({
    botToken,
    chatId,
    baseUrl,
    theme: defaultTheme,
  });
}

function buildHelpText(): string {
  return (
    "🐟 أهلاً بك في بوت إدارة منيو **أسماك أبو عمار**\n\n" +
    "📸 **ابعت صورة** (مكتوبة بخط اليد أو بوستر أو قائمة) وهقرأها بالـ AI وأملا كل البيانات وأجهزلك معاينة للتأكيد.\n\n" +
    "✍️ **أو اكتب رسالة عادية** لتعديل الأسعار فوراً، مثل:\n" +
    "• البلطي بقى 100 والبوري 180\n" +
    "• جمبري جامبو 700 بدل 850\n" +
    "• الشراغيش خلصت\n" +
    "• ضيف سمك موسى 420\n" +
    "• خلي الشوي حشو 35\n\n" +
    "⚡ **الأوامر السريعة:**\n" +
    "/menu — صورة المنيو الرسمية المحدثة\n" +
    "/menu_solid — صورة المنيو بخلفية كحلي هادئة\n" +
    "/whatsapp — نص المنيو الجاهز لواتساب\n" +
    "/prices — ملخص سريع للأسعار\n" +
    "/offers — العروض والخصومات الحالية\n" +
    "/hide اسم الصنف — إخفاء صنف\n" +
    "/show اسم الصنف — إظهار صنف\n" +
    "/undo — التراجع عن آخر تعديل\n" +
    "/myid — معرفة رقم Chat ID"
  );
}

export async function handleTelegramUpdate(
  update: TelegramUpdate,
  options: { baseUrl: string }
): Promise<void> {
  const config = await getTelegramConfig();
  if (!config.botToken) return;

  const botToken = config.botToken;
  const baseUrl = options.baseUrl;

  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = String(cq.message?.chat?.id ?? "");
    const data = String(cq.data || "");

    if (!chatId) {
      await answerCallbackQuery(botToken, cq.id);
      return;
    }

    if (
      config.allowedChatIds.length === 0 ||
      !config.allowedChatIds.includes(chatId)
    ) {
      await answerCallbackQuery(botToken, cq.id, "غير مصرح لك.");
      return;
    }

    await answerCallbackQuery(botToken, cq.id);

    if (data === "menu:ocean") {
      await sendRenderedMenuToChat({
        botToken,
        chatId,
        baseUrl,
        theme: "ocean",
      });
      return;
    }
    if (data === "menu:solid") {
      await sendRenderedMenuToChat({
        botToken,
        chatId,
        baseUrl,
        theme: "solid",
      });
      return;
    }
    if (data === "whatsapp") {
      const store = await getStorefrontData();
      await sendTelegramMessage(
        botToken,
        chatId,
        formatWhatsAppMenuText(
          store.items,
          store.cookingServices,
          store.posterSettings
        )
      );
      return;
    }
    if (data === "import:hide") {
      await applyPendingImport({
        chatId,
        mode: "hide",
        botToken,
        baseUrl,
        defaultTheme: config.defaultPosterTheme,
      });
      return;
    }
    if (data === "import:keep") {
      await applyPendingImport({
        chatId,
        mode: "keep",
        botToken,
        baseUrl,
        defaultTheme: config.defaultPosterTheme,
      });
      return;
    }
    if (data === "import:cancel") {
      await deleteAppSetting(pendingKey(chatId));
      await sendTelegramMessage(botToken, chatId, "❌ تم إلغاء الاستيراد.");
      return;
    }
    if (data === "undo") {
      const backup = await getAppSettingJson<MenuBackupSnapshot>(BACKUP_KEY);
      if (!backup) {
        await sendTelegramMessage(
          botToken,
          chatId,
          "⚠️ لا توجد نسخة احتياطية سابقة للتراجع إليها."
        );
        return;
      }
      await saveAdminData({
        items: backup.items,
        cookingServices: backup.cookingServices,
        heroDealId: backup.heroDealId,
        posterSettings: backup.posterSettings,
      });
      revalidatePath("/");
  revalidatePath("/poster-render");
  revalidatePath("/admin");
  revalidatePath("/sitemap.xml");
      await deleteAppSetting(BACKUP_KEY);
      await sendTelegramMessage(
        botToken,
        chatId,
        "↩️ تم التراجع واستعادة حالة المنيو السابقة بنجاح!"
      );
      return;
    }
    return;
  }

  const msg = update.message;
  if (!msg?.chat?.id) return;
  const chatId = String(msg.chat.id);
  const text = String(msg.text || msg.caption || "").trim();

  if (text === "/myid" || text.startsWith("/myid@")) {
    await sendTelegramMessage(
      botToken,
      chatId,
      `🆔 رقم الـ Chat ID الخاص بك هو:\n${chatId}\n\nانسخه وضعه في خانة «أرقام الشات المصرح لها» داخل إعدادات الداشبورد.`
    );
    return;
  }

  if (config.allowedChatIds.length === 0) {
    await sendTelegramMessage(
      botToken,
      chatId,
      `⚠️ البوت غير مربوط بحساب مدير حتى الآن.\n\nرقم الـ Chat ID الخاص بك هو: ${chatId}\nأضفه في لوحة الإدارة (/admin ← إعدادات المحل ← بوت تليجرام) لتفعيل التحكم.`
    );
    return;
  }

  if (!config.allowedChatIds.includes(chatId)) {
    await sendTelegramMessage(
      botToken,
      chatId,
      "⛔ عذراً، هذا البوت خاص بإدارة محل أسماك أبو عمار فقط."
    );
    return;
  }

  const imageFileId =
    msg.photo && msg.photo.length > 0
      ? msg.photo[msg.photo.length - 1].file_id
      : msg.document?.mime_type?.startsWith("image/")
        ? msg.document.file_id
        : "";

  if (imageFileId) {
    await sendTelegramChatAction(botToken, chatId, "typing");
    const geminiInfo = await getGeminiKeyInfo();
    if (!geminiInfo.key) {
      await sendTelegramMessage(
        botToken,
        chatId,
        "⚠️ مفتاح Gemini API غير مضبوط. من فضلك أضفه في لوحة الإدارة أولاً لقراءة الصور."
      );
      return;
    }

    try {
      const downloaded = await downloadTelegramFile(botToken, imageFileId);
      const storefront = await getStorefrontData();
      const knownTitles = storefront.items.map((it) => it.title).filter(Boolean);

      const parsed = await parseMenuImageWithAI({
        imageBase64: downloaded.base64,
        mimeType: downloaded.mimeType,
        apiKey: geminiInfo.key,
        knownTitles,
      });

      await setAppSettingJson(pendingKey(chatId), {
        createdAt: new Date().toISOString(),
        items: parsed.items,
        cookingServices: parsed.cookingServices,
        posterPatch: parsed.posterPatch,
      } satisfies PendingImportSnapshot);

      const previewLines = parsed.items
        .slice(0, 22)
        .map(
          (it, idx) =>
            `${idx + 1}. ${it.title} — ${it.price} ج${
              it.old_price ? ` (بدل ${it.old_price})` : ""
            }`
        )
        .join("\n");
      const extraNote =
        parsed.items.length > 22
          ? `\n... و${parsed.items.length - 22} أصناف أخرى`
          : "";

      await sendTelegramMessage(
        botToken,
        chatId,
        `🔍 تم قراءة ${parsed.items.length} صنف من الصورة بالذكاء الاصطناعي:\n\n${previewLines}${extraNote}\n\nاختر طريقة التطبيق:`,
        {
          inline_keyboard: [
            [
              {
                text: "✅ اعتماد وتحديث (إخفاء غير الموجود)",
                callback_data: "import:hide",
              },
            ],
            [
              {
                text: "➕ تحديث وإضافة فقط (بدون إخفاء)",
                callback_data: "import:keep",
              },
            ],
            [{ text: "❌ إلغاء", callback_data: "import:cancel" }],
          ],
        }
      );
    } catch (err) {
      const reason =
        err instanceof MenuAiError || err instanceof Error
          ? err.message
          : "حدث خطأ أثناء قراءة الصورة.";
      await sendTelegramMessage(botToken, chatId, `❌ ${reason}`);
    }
    return;
  }

  if (!text) return;

  const cmd = text.split(/\s+/)[0].toLowerCase().split("@")[0];
  const arg = text.slice(text.split(/\s+/)[0].length).trim();

  if (cmd === "/start" || cmd === "/help") {
    await sendTelegramMessage(botToken, chatId, buildHelpText());
    return;
  }

  if (cmd === "/menu" || cmd === "/menu_ocean") {
    await sendRenderedMenuToChat({
      botToken,
      chatId,
      baseUrl,
      theme: cmd === "/menu_ocean" ? "ocean" : config.defaultPosterTheme,
    });
    return;
  }

  if (cmd === "/menu_solid") {
    await sendRenderedMenuToChat({
      botToken,
      chatId,
      baseUrl,
      theme: "solid",
    });
    return;
  }

  if (cmd === "/whatsapp") {
    const store = await getStorefrontData();
    await sendTelegramMessage(
      botToken,
      chatId,
      formatWhatsAppMenuText(
        store.items,
        store.cookingServices,
        store.posterSettings
      )
    );
    return;
  }

  if (cmd === "/prices" || cmd === "/list") {
    const store = await getStorefrontData();
    const active = store.items.filter((it) => it.available);
    const lines = active.map(
      (it) =>
        `• ${it.title}: ${it.price} ج${
          it.oldPrice ? ` (بدل ${it.oldPrice})` : ""
        }`
    );
    await sendTelegramMessage(
      botToken,
      chatId,
      `📋 الأصناف المتاحة حالياً (${active.length}):\n\n${lines.join("\n")}`
    );
    return;
  }

  if (cmd === "/offers") {
    const store = await getStorefrontData();
    const offers = store.items.filter(
      (it) =>
        it.available && (it.category.includes("offers") || Boolean(it.oldPrice))
    );
    if (offers.length === 0) {
      await sendTelegramMessage(
        botToken,
        chatId,
        "لا توجد عروض مفعلة حالياً."
      );
      return;
    }
    const lines = offers.map(
      (it) =>
        `🔥 ${it.title}: ${it.price} ج${
          it.oldPrice ? ` (بدل ${it.oldPrice})` : ""
        }${it.badge ? ` — ${it.badge}` : ""}`
    );
    await sendTelegramMessage(
      botToken,
      chatId,
      `🏷️ العروض الحالية (${offers.length}):\n\n${lines.join("\n")}`
    );
    return;
  }

  if (cmd === "/undo") {
    const backup = await getAppSettingJson<MenuBackupSnapshot>(BACKUP_KEY);
    if (!backup) {
      await sendTelegramMessage(
        botToken,
        chatId,
        "⚠️ لا توجد نسخة احتياطية سابقة للتراجع إليها."
      );
      return;
    }
    await saveAdminData({
      items: backup.items,
      cookingServices: backup.cookingServices,
      heroDealId: backup.heroDealId,
      posterSettings: backup.posterSettings,
    });
    revalidatePath("/");
  revalidatePath("/poster-render");
  revalidatePath("/admin");
  revalidatePath("/sitemap.xml");
    await deleteAppSetting(BACKUP_KEY);
    await sendTelegramMessage(
      botToken,
      chatId,
      "↩️ تم التراجع واستعادة حالة المنيو السابقة بنجاح!"
    );
    return;
  }

  // Convert /hide X or /show X to natural text, or handle any free-form Arabic text
  const effectiveText =
    cmd === "/hide" && arg
      ? `اخفي ${arg}`
      : cmd === "/show" && arg
        ? `اظهر ${arg}`
        : text;

  await sendTelegramChatAction(botToken, chatId, "typing");
  const current = await getStorefrontData();
  const geminiInfo = await getGeminiKeyInfo();

  const actions = await parseTextCommandWithAI({
    text: effectiveText,
    apiKey: geminiInfo.key,
    existingItems: current.items,
    cookingServices: current.cookingServices,
  });

  if (actions.length === 0) {
    await sendTelegramMessage(
      botToken,
      chatId,
      "🤔 لم أفهم المطلوب بدقة.\nجرب تكتب مثلاً:\n• البلطي بقى 100\n• الشراغيش خلصت\n• ضيف سمك موسى 420\nأو اكتب /help لعرض الأوامر."
    );
    return;
  }

  await saveBackupSnapshot();
  let nextItems = [...current.items];
  let nextServices = [...current.cookingServices];
  let nextHeroDealId = current.heroDealId;
  const summaryLines: string[] = [];

  for (const act of actions) {
    if (act.type === "upsert_item") {
      const target = act.targetId
        ? nextItems.find((it) => it.id === act.targetId)
        : nextItems.find(
            (it) => normalizeArabic(it.title) === normalizeArabic(act.title)
          );

      if (target) {
        const nextPrice = act.price
          ? normalizeDigits(act.price).trim()
          : target.price;
        const nextOldPrice =
          act.oldPrice !== undefined
            ? normalizeDigits(act.oldPrice).trim()
            : target.oldPrice;

        nextItems = nextItems.map((it) =>
          it.id === target.id
            ? {
                ...it,
                price: nextPrice,
                oldPrice: nextOldPrice === nextPrice ? "" : nextOldPrice,
                badge: act.badge || it.badge,
                desc: act.desc || it.desc,
                unit: act.unit || it.unit,
                category: act.category || it.category,
                available: act.available ?? true,
              }
            : it
        );
        summaryLines.push(
          `✏️ تم تحديث «${target.title}»: ${nextPrice} ج${
            nextOldPrice ? ` (بدل ${nextOldPrice})` : ""
          }`
        );
      } else if (act.price) {
        const category = act.category || "fish";
        const matched = findCatalogMatch(act.title, category);
        const newImg = matched
          ? matched.file
          : getDefaultImageForCategory(category);
        const newId = `tg_${Date.now()}_${summaryLines.length}`;
        nextItems.push({
          id: newId,
          title: act.title.trim(),
          price: normalizeDigits(act.price).trim(),
          oldPrice: act.oldPrice ? normalizeDigits(act.oldPrice).trim() : "",
          unit: act.unit || "ج.م / كيلو",
          desc: act.desc || `${act.title.trim()} طازج صيد اليوم`,
          badge: act.badge || "طازج يومياً",
          category,
          image: newImg,
          available: act.available ?? true,
        });
        summaryLines.push(
          `➕ تم إضافة «${act.title.trim()}»: ${act.price} ج`
        );
      }
    } else if (act.type === "toggle_item") {
      const target =
        nextItems.find((it) => it.id === act.targetId) ||
        findBestExistingMatch(act.title, nextItems, new Set());
      if (target) {
        nextItems = nextItems.map((it) =>
          it.id === target.id ? { ...it, available: act.available } : it
        );
        summaryLines.push(
          act.available
            ? `👁️ تم إظهار «${target.title}»`
            : `🙈 تم إخفاء «${target.title}»`
        );
      }
    } else if (act.type === "delete_item") {
      const target =
        nextItems.find((it) => it.id === act.targetId) ||
        findBestExistingMatch(act.title, nextItems, new Set());
      if (target) {
        nextItems = nextItems.filter((it) => it.id !== target.id);
        summaryLines.push(`🗑️ تم حذف «${target.title}»`);
      }
    } else if (act.type === "update_service") {
      const idx = nextServices.findIndex((s) =>
        normalizeArabic(s.title).includes(normalizeArabic(act.title))
      );
      const formattedPrice = act.price.includes("ج")
        ? act.price
        : `${act.price} ج.م`;
      if (idx !== -1) {
        nextServices = nextServices.map((s, i) =>
          i === idx ? { ...s, price: formattedPrice } : s
        );
        summaryLines.push(
          `🔥 تم تحديث خدمة «${nextServices[idx].title}»: ${formattedPrice}`
        );
      } else {
        nextServices.push({ title: act.title, price: formattedPrice });
        summaryLines.push(
          `🔥 تم إضافة خدمة «${act.title}»: ${formattedPrice}`
        );
      }
    } else if (act.type === "set_hero_deal") {
      const target = nextItems.find((it) => it.id === act.targetId);
      if (target) {
        nextHeroDealId = target.id;
        summaryLines.push(`⭐ تم تعيين «${target.title}» كعرض اليوم الرئيسي`);
      }
    }
  }

  if (summaryLines.length === 0) {
    await sendTelegramMessage(
      botToken,
      chatId,
      "⚠️ لم يتم تنفيذ أي تغيير. تأكد من اسم الصنف أو السعر."
    );
    return;
  }

  await saveAdminData({
    items: nextItems,
    cookingServices: nextServices,
    heroDealId: nextHeroDealId,
    posterSettings: current.posterSettings,
  });
  revalidatePath("/");
  revalidatePath("/poster-render");
  revalidatePath("/admin");
  revalidatePath("/sitemap.xml");

  await sendTelegramMessage(
    botToken,
    chatId,
    `✅ تم الحفظ وتحديث الموقع:\n\n${summaryLines.join("\n")}`,
    {
      inline_keyboard: [
        [
          {
            text: "🖼️ صورة المنيو المحدثة",
            callback_data: `menu:${config.defaultPosterTheme}`,
          },
          { text: "💬 نص واتساب", callback_data: "whatsapp" },
        ],
        [{ text: "↩️ تراجع عن التعديل", callback_data: "undo" }],
      ],
    }
  );
}
