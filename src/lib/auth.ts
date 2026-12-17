import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "abu_ammar_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const IS_PROD = process.env.NODE_ENV === "production";

function getSessionSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET?.trim();
  if (IS_PROD && (!secret || secret.length < 32)) {
    throw new Error(
      "SESSION_SECRET must be set (>= 32 chars) in production."
    );
  }
  return new TextEncoder().encode(
    secret || "abu-ammar-dev-secret-change-me-in-production-32chars"
  );
}

export function getAdminCredentials(): { username: string; password: string } {
  const password = IS_PROD
    ? process.env.ADMIN_PASSWORD || ""
    : process.env.ADMIN_PASSWORD || "abuammar2026";
  return {
    username: process.env.ADMIN_USERNAME || "admin",
    password,
  };
}

export function isDefaultPasswordActive(): boolean {
  const { password } = getAdminCredentials();
  return password === "abuammar2026";
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyCredentials(username: string, password: string): boolean {
  const expected = getAdminCredentials();
  if (!expected.password || !password) return false;
  return (
    timingSafeEqualStr(username.trim(), expected.username) &&
    timingSafeEqualStr(password, expected.password)
  );
}

export async function createSessionToken(username: string): Promise<string> {
  return new SignJWT({ sub: username, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSessionSecret());
}

export async function verifySessionToken(
  token: string | undefined
): Promise<{ username: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSessionSecret());
    if (payload.role !== "admin" || typeof payload.sub !== "string") {
      return null;
    }
    return { username: payload.sub };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<{ username: string } | null> {
  const headerStore = await headers();
  const authHeader = headerStore.get("authorization");
  if (authHeader) {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match?.[1]) {
      const session = await verifySessionToken(match[1].trim());
      if (session) return session;
    }
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getSessionCookieOptions() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure: Boolean(process.env.VERCEL) || siteUrl.startsWith("https://"),
  };
}
