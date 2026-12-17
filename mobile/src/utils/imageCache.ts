import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import { Image as ExpoImage } from "expo-image";

const CACHE_INDEX_KEY = "abu_ammar_offline_images_v1";
const WEB_CACHE_NAME = "abu-ammar-images-v1";
const NATIVE_DIR = `${FileSystem.documentDirectory ?? ""}offline-images/`;
const MAX_CACHED_IMAGES = 60;
const CONCURRENCY = 4;

const memoryMap = new Map<string, string>();

function setMemoryCacheEntry(key: string, value: string) {
  if (memoryMap.has(key)) {
    memoryMap.delete(key);
  }
  memoryMap.set(key, value);
  while (memoryMap.size > MAX_CACHED_IMAGES) {
    const oldestKey = memoryMap.keys().next().value;
    if (!oldestKey) break;
    const oldestVal = memoryMap.get(oldestKey);
    memoryMap.delete(oldestKey);
    if (
      Platform.OS === "web" &&
      typeof oldestVal === "string" &&
      oldestVal.startsWith("blob:") &&
      typeof URL !== "undefined"
    ) {
      try {
        URL.revokeObjectURL(oldestVal);
      } catch {
        // ignore
      }
    }
  }
}
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore
    }
  });
}

export function subscribeImageCache(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCachedImageUri(remoteUrl: string): string {
  return memoryMap.get(remoteUrl) || remoteUrl;
}

function hashUrl(url: string): string {
  let hash = 5381;
  for (let i = 0; i < url.length; i++) {
    hash = (hash * 33) ^ url.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

function getExtFromUrl(url: string): string {
  const clean = url.split("?")[0].split("#")[0];
  const match = clean.match(/\.(webp|png|jpg|jpeg|avif)$/i);
  return match ? `.${match[1].toLowerCase()}` : ".webp";
}

export async function hydrateOfflineImageCache(): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof caches === "undefined") return;
    try {
      const cache = await caches.open(WEB_CACHE_NAME);
      const keys = await cache.keys();
      let changed = false;
      for (const req of keys.slice(0, MAX_CACHED_IMAGES)) {
        if (memoryMap.has(req.url)) continue;
        const res = await cache.match(req);
        if (res) {
          const blob = await res.blob();
          const objUrl = URL.createObjectURL(blob);
          setMemoryCacheEntry(req.url, objUrl);
          changed = true;
        }
      }
      if (changed) notifyListeners();
    } catch {
      // ignore
    }
    return;
  }

  try {
    const raw = await AsyncStorage.getItem(CACHE_INDEX_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (!parsed || typeof parsed !== "object") return;
    let changed = false;
    for (const [remoteUrl, localUri] of Object.entries(parsed)) {
      if (typeof localUri === "string" && localUri) {
        memoryMap.set(remoteUrl, localUri);
        changed = true;
      }
    }
    if (changed) notifyListeners();
  } catch {
    // ignore
  }
}

export async function prefetchAndCacheImages(urls: string[]): Promise<void> {
  const uniqueUrls = Array.from(
    new Set(
      urls.filter(
        (u) =>
          typeof u === "string" &&
          (u.startsWith("http://") || u.startsWith("https://"))
      )
    )
  );
  if (uniqueUrls.length === 0) return;

  ExpoImage.prefetch(uniqueUrls, "disk").catch(() => {});

  if (Platform.OS === "web") {
    if (typeof caches === "undefined") return;
    try {
      const cache = await caches.open(WEB_CACHE_NAME);
      const pending = uniqueUrls.filter((u) => !memoryMap.has(u));
      let changed = false;

      for (let i = 0; i < pending.length; i += CONCURRENCY) {
        const batch = pending.slice(i, i + CONCURRENCY);
        await Promise.allSettled(
          batch.map(async (url) => {
            let res = await cache.match(url);
            if (!res) {
              const fetched = await fetch(url, { mode: "cors" });
              if (!fetched.ok) return;
              await cache.put(url, fetched.clone());
              res = fetched;
            }
            const blob = await res.blob();
            setMemoryCacheEntry(url, URL.createObjectURL(blob));
            changed = true;
          })
        );
      }

      if (changed) notifyListeners();
    } catch {
      // ignore
    }
    return;
  }

  if (!FileSystem.documentDirectory) return;

  try {
    await FileSystem.makeDirectoryAsync(NATIVE_DIR, { intermediates: true });
    let changed = false;
    const BATCH_SIZE = 4;

    for (let i = 0; i < uniqueUrls.length; i += BATCH_SIZE) {
      const batch = uniqueUrls.slice(i, i + BATCH_SIZE);
      await Promise.all(
        batch.map(async (url) => {
          const destUri = `${NATIVE_DIR}${hashUrl(url)}${getExtFromUrl(url)}`;
          try {
            const info = await FileSystem.getInfoAsync(destUri);
            if (info.exists) {
              if (memoryMap.get(url) !== destUri) {
                memoryMap.set(url, destUri);
                changed = true;
              }
              return;
            }
            const res = await FileSystem.downloadAsync(url, destUri);
            if (res.status >= 200 && res.status < 300) {
              memoryMap.set(url, res.uri);
              changed = true;
            }
          } catch {
            // ignore individual download failure
          }
        })
      );
    }

    if (changed) {
      const obj: Record<string, string> = {};
      memoryMap.forEach((v, k) => {
        obj[k] = v;
      });
      await AsyncStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(obj)).catch(
        () => {}
      );
      notifyListeners();
    }
  } catch {
    // ignore
  }
}
