import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function loadTelegramSettingsFromDb() {
  const dataDir = path.join(process.cwd(), "data");
  const dbUrl =
    process.env.DATABASE_URL || `file:${path.join(dataDir, "abu-ammar.db")}`;
  const client = createClient({
    url: dbUrl,
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  });

  try {
    const res = await client.execute(
      "SELECT value FROM app_settings WHERE key = 'telegram_config' LIMIT 1"
    );
    const raw = res.rows?.[0]?.value;
    if (!raw || typeof raw !== "string") return {};
    return JSON.parse(raw);
  } catch {
    return {};
  } finally {
    client.close();
  }
}

async function tgCall(token, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  return res.json();
}

async function main() {
  loadEnvLocal();
  const dbCfg = await loadTelegramSettingsFromDb();

  const botToken = (
    process.env.TELEGRAM_BOT_TOKEN ||
    dbCfg.botToken ||
    ""
  ).trim();
  const webhookSecret = (
    process.env.TELEGRAM_WEBHOOK_SECRET ||
    dbCfg.webhookSecret ||
    ""
  ).trim();
  const targetUrl = (
    process.env.BOT_TARGET_URL || "http://localhost:3000/api/telegram/webhook"
  ).trim();

  if (!botToken) {
    console.error(
      "❌ لم يتم العثور على TELEGRAM_BOT_TOKEN في .env.local أو في قاعدة البيانات."
    );
    console.error(
      "   أضف توكن البوت من /admin -> إعدادات المحل -> بوت تليجرام، ثم أعد تشغيل npm run bot."
    );
    process.exit(1);
  }

  if (!webhookSecret) {
    console.error(
      "❌ لم يتم العثور على webhookSecret. افتح /admin مرة واحدة لتهيئة قاعدة البيانات ثم أعد المحاولة."
    );
    process.exit(1);
  }

  await tgCall(botToken, "deleteWebhook");
  const me = await tgCall(botToken, "getMe");
  if (!me?.ok) {
    console.error("❌ فشل الاتصال ببوت تليجرام:", me?.description || "Unknown error");
    process.exit(1);
  }

  await tgCall(botToken, "setMyCommands", {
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

  console.log(`✅ البوت شغال الآن محلياً: @${me.result.username}`);
  console.log(`➡️  يتم توجيه الرسائل إلى: ${targetUrl}`);
  console.log("   أرسل /myid للبوت لمعرفة Chat ID الخاص بك.");

  let running = true;
  process.on("SIGINT", () => {
    console.log("\n👋 تم إيقاف البوت.");
    running = false;
    process.exit(0);
  });

  let offset = 0;
  while (running) {
    try {
      const updates = await tgCall(botToken, "getUpdates", {
        offset,
        timeout: 25,
        allowed_updates: ["message", "callback_query"],
      });

      if (updates?.ok && Array.isArray(updates.result)) {
        for (const upd of updates.result) {
          offset = Math.max(offset, (upd.update_id || 0) + 1);
          const forwardRes = await fetch(targetUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-telegram-bot-api-secret-token": webhookSecret,
            },
            body: JSON.stringify(upd),
          });
          if (!forwardRes.ok) {
            console.error(
              `⚠️ فشل تمرير التحديث ${upd.update_id}: HTTP ${forwardRes.status}`
            );
          }
        }
      }
    } catch (err) {
      console.error("⚠️ خطأ مؤقت في الاتصال، إعادة المحاولة خلال 3 ثوانٍ:", err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

main();
