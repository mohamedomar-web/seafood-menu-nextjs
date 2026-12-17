import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { CartItem, MenuItem } from "@/types";
import { parseNumericPrice } from "@/utils/arabic";
import { parseCookingPrice } from "@/utils/cooking";

const CART_STORAGE_KEY = "abu_ammar_cart_v1";

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  estimatedSubtotal: number;
  estimatedCookingTotal: number;
  estimatedGrandTotal: number;
  hasUnpricedItems: boolean;
  hasUnpricedCooking: boolean;
  getItemQuantity: (itemId: string) => number;
  addItem: (
    item: MenuItem,
    options?: {
      quantity?: number;
      cookingService?: string;
      cookingPrice?: string;
      notes?: string;
    }
  ) => void;
  incrementItemSimple: (item: MenuItem) => void;
  decrementItemSimple: (itemId: string) => void;
  updateQuantity: (cartKey: string, quantity: number) => void;
  updateCartItem: (
    oldCartKey: string,
    options: {
      quantity: number;
      cookingService?: string;
      cookingPrice?: string;
      notes?: string;
    }
  ) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function makeCartKey(
  itemId: string,
  cookingService?: string,
  notes?: string
): string {
  return `${itemId}::${cookingService || ""}::${(notes || "").trim()}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CART_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setItems(parsed);
        }
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items)).catch(
      () => {}
    );
  }, [items, hydrated]);

  const addItem = useCallback(
    (
      item: MenuItem,
      options?: {
        quantity?: number;
        cookingService?: string;
        cookingPrice?: string;
        notes?: string;
      }
    ) => {
      const qty = options?.quantity ?? 1;
      const cookingService = options?.cookingService;
      const cookingPrice = options?.cookingPrice;
      const notes = options?.notes?.trim() || undefined;
      const cartKey = makeCartKey(item.id, cookingService, notes);

      setItems((prev) => {
        const existingIdx = prev.findIndex((c) => c.cartKey === cartKey);
        if (existingIdx !== -1) {
          const next = [...prev];
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: Number((next[existingIdx].quantity + qty).toFixed(2)),
          };
          return next;
        }
        return [
          ...prev,
          {
            cartKey,
            item,
            quantity: qty,
            cookingService,
            cookingPrice,
            notes,
          },
        ];
      });
    },
    []
  );

  const incrementItemSimple = useCallback(
    (item: MenuItem) => {
      addItem(item, { quantity: 1 });
    },
    [addItem]
  );

  const decrementItemSimple = useCallback((itemId: string) => {
    setItems((prev) => {
      const idx = prev.findIndex((c) => c.item.id === itemId);
      if (idx === -1) return prev;
      const current = prev[idx];
      const nextQty = Number((current.quantity - 1).toFixed(2));
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== idx);
      }
      const next = [...prev];
      next[idx] = { ...current, quantity: nextQty };
      return next;
    });
  }, []);

  const updateQuantity = useCallback((cartKey: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((c) => c.cartKey !== cartKey);
      }
      return prev.map((c) =>
        c.cartKey === cartKey
          ? { ...c, quantity: Number(quantity.toFixed(2)) }
          : c
      );
    });
  }, []);

  const updateCartItem = useCallback(
    (
      oldCartKey: string,
      options: {
        quantity: number;
        cookingService?: string;
        cookingPrice?: string;
        notes?: string;
      }
    ) => {
      setItems((prev) => {
        const existingIdx = prev.findIndex((c) => c.cartKey === oldCartKey);
        if (existingIdx === -1) return prev;
        if (options.quantity <= 0) {
          return prev.filter((c) => c.cartKey !== oldCartKey);
        }

        const existing = prev[existingIdx];
        const notes = options.notes?.trim() || undefined;
        const newCartKey = makeCartKey(
          existing.item.id,
          options.cookingService,
          notes
        );

        if (newCartKey !== oldCartKey) {
          const mergeIdx = prev.findIndex((c) => c.cartKey === newCartKey);
          if (mergeIdx !== -1) {
            return prev
              .map((c, i) =>
                i === mergeIdx
                  ? {
                      ...c,
                      quantity: Number(
                        (c.quantity + options.quantity).toFixed(2)
                      ),
                    }
                  : c
              )
              .filter((c) => c.cartKey !== oldCartKey);
          }
        }

        return prev.map((c) =>
          c.cartKey === oldCartKey
            ? {
                ...c,
                cartKey: newCartKey,
                quantity: Number(options.quantity.toFixed(2)),
                cookingService: options.cookingService,
                cookingPrice: options.cookingPrice,
                notes,
              }
            : c
        );
      });
    },
    []
  );

  const removeItem = useCallback((cartKey: string) => {
    setItems((prev) => prev.filter((c) => c.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const getItemQuantity = useCallback(
    (itemId: string): number => {
      let total = 0;
      for (const c of items) {
        if (c.item.id === itemId) total += c.quantity;
      }
      return Number(total.toFixed(2));
    },
    [items]
  );

  const {
    totalCount,
    estimatedSubtotal,
    estimatedCookingTotal,
    estimatedGrandTotal,
    hasUnpricedItems,
    hasUnpricedCooking,
  } = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    let cookingTotal = 0;
    let unpriced = false;
    let unpricedCook = false;

    for (const entry of items) {
      count += 1;
      const num = parseNumericPrice(entry.item.price);
      if (num !== null) {
        subtotal += num * entry.quantity;
      } else {
        unpriced = true;
      }

      if (entry.cookingService) {
        const cookNum = parseCookingPrice(entry.cookingPrice);
        if (cookNum !== null) {
          cookingTotal += cookNum * entry.quantity;
        } else {
          unpricedCook = true;
        }
      }
    }

    return {
      totalCount: count,
      estimatedSubtotal: subtotal,
      estimatedCookingTotal: cookingTotal,
      estimatedGrandTotal: subtotal + cookingTotal,
      hasUnpricedItems: unpriced,
      hasUnpricedCooking: unpricedCook,
    };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        estimatedSubtotal,
        estimatedCookingTotal,
        estimatedGrandTotal,
        hasUnpricedItems,
        hasUnpricedCooking,
        getItemQuantity,
        addItem,
        incrementItemSimple,
        decrementItemSimple,
        updateQuantity,
        updateCartItem,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
