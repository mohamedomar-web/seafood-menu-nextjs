import { NextRequest, NextResponse } from "next/server";
import { getTelegramConfig, saveTelegramConfig } from "@/db/queries";
import { getAdminSession } from "@/lib/auth";
import {
  registerTelegramCommands,
  sendRenderedMenuToChat,
  telegramApi,
} from "@/lib/telegram";
import type { PosterTheme } from "@/lib/types";

export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "غير مصرح." },
      { status: 401 }
    );
  }

  const config = await getTelegramConfig();
  const origin = (
    process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
  ).replace(/\/+$/, "");

  return NextResponse.json({
    success: true,
    config: {
      hasToken: Boolean(config.botToken),
      tokenSource: config.tokenSource,
      allowedChatIds: config.allowedChatIds,
      defaultPosterTheme: config.defaultPosterTheme,
      suggestedWebhookUrl: `${origin}/api/telegram/webhook`,
    },
  });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "غير مصرح." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const action = String(body?.action || "save");

    if (action === "save") {
      const botToken =
        typeof body?.botToken === "string" ? body.botToken.trim() : undefined;
      const allowedChatIds = Array.isArray(body?.allowedChatIds)
        ? body.allowedChatIds.map((v: unknown) => String(v))
        : typeof body?.allowedChatIds === "string"
          ? body.allowedChatIds.split(/[\s,]+/)
          : undefined;
      const defaultPosterTheme: PosterTheme | undefined =
        body?.defaultPosterTheme === "solid"
          ? "solid"
          : body?.defaultPosterTheme === "ocean"
            ? "ocean"
            : undefined;

      const updated = await saveTelegramConfig({
        botToken,
        allowedChatIds,
        defaultPosterTheme,
      });

      return NextResponse.json({
        success: true,
        message: "تم حفظ إعدادات بوت تليجرام بنجاح.",
        config: {
          hasToken: Boolean(updated.botToken),
          tokenSource: updated.tokenSource,
          allowedChatIds: updated.allowedChatIds,
          defaultPosterTheme: updated.defaultPosterTheme,
        },
      });
    }

    const config = await getTelegramConfig();
    if (!config.botToken) {
      return NextResponse.json(
        {
          success: false,
          message: "يرجى إدخال Bot Token وحفظه أولاً.",
        },
        { status: 400 }
      );
    }

    if (action === "test") {
      const me = await telegramApi<{ username?: string; first_name?: string }>(
        config.botToken,
        "getMe"
      );
      if (!me.ok) {
        return NextResponse.json(
          {
            success: false,
            message: `فشل الاتصال بتليجرام: ${me.description || "توكن غير صحيح"}`,
          },
          { status: 400 }
        );
      }
      await registerTelegramCommands(config.botToken);
      return NextResponse.json({
        success: true,
        message: `تم الاتصال بنجاح بالبوت @${me.result?.username || "bot"} وتم تسجيل جميع الأوامر!`,
      });
    }

    if (action === "setWebhook") {
      const webhookUrl = String(body?.webhookUrl || "").trim();
      if (!webhookUrl.startsWith("https://")) {
        return NextResponse.json(
          {
            success: false,
            message:
              "رابط Webhook يجب أن يبدأ بـ https:// (للتشغيل المحلي استخدم npm run bot).",
          },
          { status: 400 }
        );
      }

      const res = await telegramApi(config.botToken, "setWebhook", {
        url: webhookUrl,
        secret_token: config.webhookSecret,
      });
      if (!res.ok) {
        return NextResponse.json(
          {
            success: false,
            message: `فشل تفعيل Webhook: ${res.description || "خطأ غير معروف"}`,
          },
          { status: 400 }
        );
      }
      await registerTelegramCommands(config.botToken);
      return NextResponse.json({
        success: true,
        message: "تم تفعيل Webhook بنجاح! البوت جاهز للعمل على السيرفر.",
      });
    }

    if (action === "deleteWebhook") {
      await telegramApi(config.botToken, "deleteWebhook");
      return NextResponse.json({
        success: true,
        message: "تم إلغاء Webhook.",
      });
    }

    if (action === "sendTestMenu") {
      if (config.allowedChatIds.length === 0) {
        return NextResponse.json(
          {
            success: false,
            message: "أضف رقم Chat ID واحد على الأقل لإرسال صورة المنيو إليه.",
          },
          { status: 400 }
        );
      }
      const baseUrl = (
        process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
      ).replace(/\/+$/, "");

      await sendRenderedMenuToChat({
        botToken: config.botToken,
        chatId: config.allowedChatIds[0],
        baseUrl,
        theme: config.defaultPosterTheme,
      });

      return NextResponse.json({
        success: true,
        message: `تم إرسال صورة المنيو المحدثة إلى ${config.allowedChatIds[0]} بنجاح!`,
      });
    }

    return NextResponse.json(
      { success: false, message: "إجراء غير معروف." },
      { status: 400 }
    );
  } catch (err) {
    console.error("POST /api/admin/telegram error:", err);
    const message =
      err instanceof Error && err.message ? err.message : "حدث خطأ في الخادم.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "غير مصرح." },
      { status: 401 }
    );
  }

  await saveTelegramConfig({ clearBotToken: true });
  return NextResponse.json({
    success: true,
    message: "تم حذف توكن البوت المحفوظ.",
  });
}
