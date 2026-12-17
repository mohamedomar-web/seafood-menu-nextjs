import { NextRequest, NextResponse } from "next/server";
import { getTelegramConfig } from "@/db/queries";
import { timingSafeEqualStr } from "@/lib/auth";
import { handleTelegramUpdate, type TelegramUpdate } from "@/lib/telegram";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const config = await getTelegramConfig();
    const secretHeader =
      request.headers.get("x-telegram-bot-api-secret-token") || "";

    if (
      !config.webhookSecret ||
      !timingSafeEqualStr(secretHeader, config.webhookSecret)
    ) {
      return NextResponse.json(
        { ok: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const update = (await request.json().catch(() => null)) as TelegramUpdate | null;
    if (!update || typeof update !== "object") {
      return NextResponse.json({ ok: true });
    }

    const baseUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
    ).replace(/\/+$/, "");

    await handleTelegramUpdate(update, { baseUrl });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/telegram/webhook error:", err);
    return NextResponse.json({ ok: true });
  }
}
