import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { API_BASE_URL, fetchStorefront } from "@/services/api";
import type { StorefrontResponse } from "@/types";
import { resolveRemoteImageUrl } from "@/utils/arabic";
import {
  hydrateOfflineImageCache,
  prefetchAndCacheImages,
} from "@/utils/imageCache";

interface StorefrontContextValue {
  data: StorefrontResponse | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  fromCache: boolean;
  updatedAt: string | null;
  refresh: () => Promise<void>;
}

const StorefrontContext = createContext<StorefrontContextValue | undefined>(
  undefined
);

export function StorefrontProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [data, setData] = useState<StorefrontResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState<boolean>(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      await hydrateOfflineImageCache();
      const res = await fetchStorefront();
      setData(res.data);
      setFromCache(res.fromCache);
      if (!res.fromCache && res.data.items?.length) {
        const urls = res.data.items.map((it) =>
          resolveRemoteImageUrl(it.image, API_BASE_URL)
        );
        prefetchAndCacheImages(urls).catch(() => {});
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "تعذر تحميل بيانات المنيو."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const refresh = useCallback(async () => {
    await load(true);
  }, [load]);

  return (
    <StorefrontContext.Provider
      value={{
        data,
        loading,
        refreshing,
        error,
        fromCache,
        updatedAt: data?.updatedAt || null,
        refresh,
      }}
    >
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error("useStorefront must be used within StorefrontProvider");
  }
  return ctx;
}
