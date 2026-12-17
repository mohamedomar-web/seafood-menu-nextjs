import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import type {
  AdminData,
  CookingService,
  MenuItem,
  ParsedMenuResult,
  PosterSettings,
  PosterTheme,
  StorefrontResponse,
  TelegramConfig,
} from "@/types";

const RAW_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ||
  "https://asmak-abuammar.vercel.app";

export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");

const TOKEN_KEY = "abu_ammar_admin_jwt";
const STOREFRONT_CACHE_KEY = "abu_ammar_storefront_cache";

export async function getStoredToken(): Promise<string | null> {
  try {
    if (Platform.OS === "web") {
      return await AsyncStorage.getItem(TOKEN_KEY);
    }
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setStoredToken(token: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearStoredToken(): Promise<void> {
  try {
    if (Platform.OS === "web") {
      await AsyncStorage.removeItem(TOKEN_KEY);
      return;
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // ignore
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = false, headers: customHeaders, ...rest } = options;
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(customHeaders as Record<string, string> | undefined),
  };

  if (auth) {
    const token = await getStoredToken();
    if (!token) {
      throw new ApiError("يرجى تسجيل الدخول أولاً.", 401);
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
  });

  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const msg =
      (typeof json?.error === "string" && json.error) ||
      (typeof json?.message === "string" && json.message) ||
      `خطأ في الاتصال بالخادم (${res.status})`;
    throw new ApiError(msg, res.status);
  }

  return (json ?? {}) as T;
}

export async function fetchStorefront(): Promise<{
  data: StorefrontResponse;
  fromCache: boolean;
}> {
  try {
    const data = await apiFetch<StorefrontResponse>("/api/storefront");
    await AsyncStorage.setItem(STOREFRONT_CACHE_KEY, JSON.stringify(data)).catch(
      () => {}
    );
    return { data, fromCache: false };
  } catch (err) {
    const cachedRaw = await AsyncStorage.getItem(STOREFRONT_CACHE_KEY).catch(
      () => null
    );
    if (cachedRaw) {
      try {
        const cached = JSON.parse(cachedRaw) as StorefrontResponse;
        return { data: cached, fromCache: true };
      } catch {
        // fall through
      }
    }
    throw err;
  }
}

export async function adminLogin(
  username: string,
  password: string
): Promise<{ ok: boolean; token: string; username: string }> {
  const res = await apiFetch<{ ok: boolean; token?: string; username?: string }>(
    "/api/auth/login",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, includeToken: true }),
    }
  );
  if (!res.token) {
    throw new ApiError("لم يتم استلام رمز الدخول من الخادم.", 500);
  }
  await setStoredToken(res.token);
  return {
    ok: true,
    token: res.token,
    username: res.username || username,
  };
}

export async function adminCheckSession(): Promise<boolean> {
  try {
    const res = await apiFetch<{ authenticated?: boolean }>("/api/auth/me", {
      auth: true,
    });
    return Boolean(res.authenticated);
  } catch {
    return false;
  }
}

export async function adminLogout(): Promise<void> {
  await clearStoredToken();
  await fetch(`${API_BASE_URL}/api/auth/logout`, { method: "POST" }).catch(
    () => {}
  );
}

export async function fetchAdminData(): Promise<AdminData> {
  return apiFetch<AdminData>("/api/admin/menu", { auth: true });
}

export async function saveAdminMenu(payload: {
  items: MenuItem[];
  cookingServices: CookingService[];
  heroDealId: string;
  posterSettings: PosterSettings;
}): Promise<{ data: AdminData; message: string }> {
  return apiFetch<{ data: AdminData; message: string }>("/api/admin/menu", {
    method: "PUT",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function resetAdminMenu(): Promise<{
  data: AdminData;
  message: string;
}> {
  return apiFetch<{ data: AdminData; message: string }>(
    "/api/admin/menu/reset",
    {
      method: "POST",
      auth: true,
    }
  );
}

export async function uploadAdminImage(
  uri: string,
  mimeType = "image/jpeg",
  fileName = "upload.jpg",
  blob?: Blob
): Promise<{ url: string }> {
  const token = await getStoredToken();
  if (!token) {
    throw new ApiError("يرجى تسجيل الدخول أولاً.", 401);
  }

  const formData = new FormData();
  if (Platform.OS === "web") {
    const fileBlob = blob ?? (await (await fetch(uri)).blob());
    formData.append("file", fileBlob, fileName);
  } else {
    formData.append("file", {
      uri,
      type: mimeType,
      name: fileName,
    } as unknown as Blob);
  }

  const res = await fetch(`${API_BASE_URL}/api/admin/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const json = (await res.json().catch(() => null)) as {
    url?: string;
    error?: string;
  } | null;

  if (!res.ok || !json?.url) {
    throw new ApiError(json?.error || "تعذر رفع الصورة.", res.status);
  }
  return { url: json.url };
}

export async function parseMenuImageWithAI(
  imageBase64: string,
  mimeType: string,
  apiKey?: string
): Promise<ParsedMenuResult> {
  const res = await apiFetch<
    ParsedMenuResult & { success?: boolean; message?: string }
  >("/api/admin/parse-image", {
    method: "POST",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageBase64, mimeType, apiKey }),
  });
  return {
    items: res.items || [],
    cookingServices: res.cookingServices || [],
    posterPatch: res.posterPatch || {},
  };
}

export async function generateAdminImage(payload: {
  title: string;
  category?: string;
  desc?: string;
  customPrompt?: string;
  apiKey?: string;
}): Promise<{ url: string }> {
  const res = await apiFetch<{
    success?: boolean;
    url?: string;
    message?: string;
  }>("/api/admin/generate-image", {
    method: "POST",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.url) {
    throw new ApiError(res.message || "تعذر توليد الصورة.", 500);
  }
  return { url: res.url };
}

export async function fetchTelegramConfig(): Promise<TelegramConfig> {
  const res = await apiFetch<{ config: TelegramConfig }>(
    "/api/admin/telegram",
    { auth: true }
  );
  return res.config;
}

export async function runTelegramAction(payload: {
  action: "save" | "test" | "sendTestMenu";
  botToken?: string;
  allowedChatIds?: string[];
  defaultPosterTheme?: PosterTheme;
}): Promise<{ success: boolean; message: string; config?: TelegramConfig }> {
  return apiFetch<{
    success: boolean;
    message: string;
    config?: TelegramConfig;
  }>("/api/admin/telegram", {
    method: "POST",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function getPosterEndpointUrl(theme: PosterTheme): string {
  return `${API_BASE_URL}/api/admin/poster?theme=${theme}&_t=${Date.now()}`;
}

export async function fetchPosterImageBlob(theme: PosterTheme): Promise<Blob> {
  const token = await getStoredToken();
  if (!token) {
    throw new ApiError("يرجى تسجيل الدخول أولاً.", 401);
  }
  const res = await fetch(getPosterEndpointUrl(theme), {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    let msg = `تعذر توليد صورة المنيو (${res.status})`;
    try {
      const json = (await res.json()) as { error?: string };
      if (json?.error) msg = json.error;
    } catch {
      // ignore
    }
    throw new ApiError(msg, res.status);
  }
  return res.blob();
}
