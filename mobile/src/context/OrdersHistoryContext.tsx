import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { CartItem } from "@/types";

const PROFILE_KEY = "abu_ammar_customer_profile_v1";
const ORDERS_KEY = "abu_ammar_orders_history_v1";

export type OrderStatus = "sent" | "confirmed" | "delivered";

export interface CustomerProfile {
  name: string;
  phone: string;
  address: string;
  mode: "delivery" | "pickup";
  paymentMethod: "كاش عند الاستلام" | "فودافون كاش" | "أورانج كاش";
}

export interface PastOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  items: CartItem[];
  estimatedGrandTotal: number;
  mode: "delivery" | "pickup";
  status: OrderStatus;
  address?: string;
  paymentMethod?: string;
}

interface OrdersHistoryContextValue {
  profile: CustomerProfile;
  updateProfile: (patch: Partial<CustomerProfile>) => void;
  orders: PastOrder[];
  recordOrder: (
    order: Omit<PastOrder, "id" | "orderNumber" | "createdAt" | "status">
  ) => PastOrder;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  deleteOrder: (orderId: string) => void;
  clearOrders: () => void;
}

const DEFAULT_PROFILE: CustomerProfile = {
  name: "",
  phone: "",
  address: "",
  mode: "delivery",
  paymentMethod: "كاش عند الاستلام",
};

const OrdersHistoryContext = createContext<
  OrdersHistoryContextValue | undefined
>(undefined);

export function OrdersHistoryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [profile, setProfile] = useState<CustomerProfile>(DEFAULT_PROFILE);
  const [orders, setOrders] = useState<PastOrder[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const lastRecordedRef = useRef<{
    sig: string;
    time: number;
    order: PastOrder;
  } | null>(null);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(PROFILE_KEY).catch(() => null),
      AsyncStorage.getItem(ORDERS_KEY).catch(() => null),
    ])
      .then(([profRaw, ordRaw]) => {
        if (profRaw) {
          const parsed = JSON.parse(profRaw);
          if (parsed && typeof parsed === "object") {
            setProfile((prev) => ({ ...prev, ...parsed }));
          }
        }
        if (ordRaw) {
          const parsed = JSON.parse(ordRaw);
          if (Array.isArray(parsed)) {
            setOrders(
              parsed.map((o) => ({
                ...o,
                orderNumber:
                  o.orderNumber || `#${String(o.id || "").slice(-4) || "1001"}`,
                status: o.status || "sent",
              }))
            );
          }
        }
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile)).catch(
      () => {}
    );
  }, [profile, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(orders)).catch(() => {});
  }, [orders, hydrated]);

  const updateProfile = useCallback((patch: Partial<CustomerProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const recordOrder = useCallback(
    (
      order: Omit<PastOrder, "id" | "orderNumber" | "createdAt" | "status">
    ): PastOrder => {
      const now = Date.now();
      const sig = `${order.mode}|${order.estimatedGrandTotal}|${order.items
        .map((i) => `${i.cartKey}:${i.quantity}`)
        .sort()
        .join(",")}`;
      if (
        lastRecordedRef.current &&
        lastRecordedRef.current.sig === sig &&
        now - lastRecordedRef.current.time < 10_000
      ) {
        return lastRecordedRef.current.order;
      }

      const entry: PastOrder = {
        ...order,
        id: `ord_${now}`,
        orderNumber: `#${String(now).slice(-4)}`,
        createdAt: new Date(now).toISOString(),
        status: "sent",
      };
      lastRecordedRef.current = { sig, time: now, order: entry };
      setOrders((prev) => [entry, ...prev].slice(0, 20));
      return entry;
    },
    []
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
    },
    []
  );

  const deleteOrder = useCallback((orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
  }, []);

  const clearOrders = useCallback(() => {
    setOrders([]);
  }, []);

  return (
    <OrdersHistoryContext.Provider
      value={{
        profile,
        updateProfile,
        orders,
        recordOrder,
        updateOrderStatus,
        deleteOrder,
        clearOrders,
      }}
    >
      {children}
    </OrdersHistoryContext.Provider>
  );
}

export function useOrdersHistory() {
  const ctx = useContext(OrdersHistoryContext);
  if (!ctx) {
    throw new Error(
      "useOrdersHistory must be used within OrdersHistoryProvider"
    );
  }
  return ctx;
}
