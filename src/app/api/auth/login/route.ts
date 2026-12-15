import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  deleteAppSetting,
  getAppSettingJson,
  setAppSettingJson,
} from "@/db/queries";
import {
  createSessionToken,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  verifyCredentials,
} from "@/lib/auth";
import { ADMIN_HINT_COOKIE } from "@/lib/storefront-utils";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function getClientIp(request: NextRequest): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "local";
}

function getRateLimitKey(ip: string): string {
  const hash = crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);
  return `login_attempts_${hash}`;
}

async function getRecentAttempts(key: string, now: number): Promise<number[]> {
  try {
    const list = (await getAppSettingJson<number[]>(key)) || [];
    return Array.isArray(list)
      ? list.filter((ts) => typeof ts === "number" && now - ts < WINDOW_MS)
      : [];
  } catch {
    return [];
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rateKey = getRateLimitKey(ip);
  const now = Date.now();
  const recent = await getRecentAttempts(rateKey, now);

  if (recent.length >= MAX_ATTEMPTS) {
    return NextResponse.json(
      {
        error:
          "تم تجاوز الحد المسموح لمحاولات الدخول. يرجى المحاولة بعد 15 دقيقة.",
      },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const username = String(body?.username || "");
    const password = String(body?.password || "");

    if (!verifyCredentials(username, password)) {
      recent.push(now);
      await setAppSettingJson(rateKey, recent).catch(() => {});
      return NextResponse.json(
        { error: "اسم المستخدم أو كلمة المرور غير صحيحة." },
        { status: 401 }
      );
    }

    await deleteAppSetting(rateKey).catch(() => {});
    const token = await createSessionToken(username.trim());
    const cookieOpts = getSessionCookieOptions();
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE_NAME, token, cookieOpts);
    response.cookies.set(ADMIN_HINT_COOKIE, "1", {
      ...cookieOpts,
      httpOnly: false,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "طلب غير صالح." }, { status: 400 });
  }
}
