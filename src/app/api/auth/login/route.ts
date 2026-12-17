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
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return "local";
}

function getRateLimitKey(prefix: string, value: string): string {
  const hash = crypto
    .createHash("sha256")
    .update(value)
    .digest("hex")
    .slice(0, 16);
  return `login_attempts_${prefix}_${hash}`;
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
  const ipRateKey = getRateLimitKey("ip", ip);
  const now = Date.now();

  try {
    const body = await request.json();
    const username = String(body?.username || "");
    const password = String(body?.password || "");
    const userRateKey = getRateLimitKey(
      "user",
      username.trim().toLowerCase() || "anonymous"
    );

    const [recentIp, recentUser] = await Promise.all([
      getRecentAttempts(ipRateKey, now),
      getRecentAttempts(userRateKey, now),
    ]);

    if (recentIp.length >= MAX_ATTEMPTS || recentUser.length >= MAX_ATTEMPTS) {
      const oldest = Math.min(
        recentIp[0] ?? now,
        recentUser[0] ?? now
      );
      const retryAfterSec = Math.max(
        1,
        Math.ceil((WINDOW_MS - (now - oldest)) / 1000)
      );
      return NextResponse.json(
        {
          error:
            "تم تجاوز الحد المسموح لمحاولات الدخول. يرجى المحاولة بعد 15 دقيقة.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfterSec) },
        }
      );
    }

    if (!verifyCredentials(username, password)) {
      recentIp.push(now);
      recentUser.push(now);
      await Promise.all([
        setAppSettingJson(ipRateKey, recentIp).catch(() => {}),
        setAppSettingJson(userRateKey, recentUser).catch(() => {}),
      ]);
      return NextResponse.json(
        { error: "اسم المستخدم أو كلمة المرور غير صحيحة." },
        { status: 401 }
      );
    }

    await Promise.all([
      deleteAppSetting(ipRateKey).catch(() => {}),
      deleteAppSetting(userRateKey).catch(() => {}),
    ]);
    const token = await createSessionToken(username.trim());
    const cookieOpts = getSessionCookieOptions();
    const response = NextResponse.json(
      body?.includeToken === true
        ? { ok: true, token, username: username.trim() }
        : { ok: true }
    );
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
