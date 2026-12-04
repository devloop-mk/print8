"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  clearCartStorage,
  loadCartFromStorage,
  saveCartToStorage,
} from "@/lib/storage/cart-storage";
import type { CartItem } from "@/lib/cart/types";
import { CartRemovalUndoToast } from "@/components/cart/CartRemovalUndoToast";

export type { CartItem, CartItemType } from "@/lib/cart/types";

const CART_REMOVAL_UNDO_MS = 6000;

type PendingCartRemoval = {
  item: CartItem;
  index: number;
  timeoutId: ReturnType<typeof setTimeout>;
};

export type CartRemovalUndoNotice = {
  productName: string;
};

interface CartContextValue {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "id">) => void;
  updateItem: (id: string, updates: Partial<Omit<CartItem, "id">>) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  removalUndo: CartRemovalUndoNotice | null;
  undoCartRemoval: () => void;
  dismissCartRemovalUndo: () => void;
  total: number;
  itemCount: number;
  hydrated: boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [removalUndo, setRemovalUndo] = useState<CartRemovalUndoNotice | null>(
    null,
  );
  const preHydrationAdds = useRef<CartItem[]>([]);
  const pendingRemovalRef = useRef<PendingCartRemoval | null>(null);

  const dismissCartRemovalUndo = useCallback(() => {
    const pending = pendingRemovalRef.current;
    if (pending) {
      clearTimeout(pending.timeoutId);
      pendingRemovalRef.current = null;
    }
    setRemovalUndo(null);
  }, []);

  useEffect(() => {
    return () => {
      const pending = pendingRemovalRef.current;
      if (pending) clearTimeout(pending.timeoutId);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    loadCartFromStorage()
      .then((stored) => {
        if (cancelled) return;
        const extras = preHydrationAdds.current;
        preHydrationAdds.current = [];
        setItems([...(stored ?? []), ...extras]);
      })
      .catch(() => {
        if (cancelled) return;
        const extras = preHydrationAdds.current;
        preHydrationAdds.current = [];
        if (extras.length > 0) {
          setItems(extras);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setHydrated(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    void saveCartToStorage(items);
  }, [items, hydrated]);

  const addItem = useCallback(
    (item: Omit<CartItem, "id">) => {
      const next: CartItem = { ...item, id: crypto.randomUUID() };
      if (!hydrated) {
        preHydrationAdds.current.push(next);
      }
      setItems((prev) => [...prev, next]);
    },
    [hydrated],
  );

  const updateItem = useCallback(
    (id: string, updates: Partial<Omit<CartItem, "id">>) => {
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, ...updates } : i)),
      );
    },
    [],
  );

  const removeItem = useCallback(
    (id: string) => {
      const captured: { item: CartItem | null; index: number } = {
        item: null,
        index: -1,
      };

      setItems((prev) => {
        const index = prev.findIndex((i) => i.id === id);
        if (index === -1) return prev;
        captured.item = prev[index];
        captured.index = index;
        return prev.filter((i) => i.id !== id);
      });

      if (!captured.item) return;

      dismissCartRemovalUndo();

      const { item, index } = { item: captured.item, index: captured.index };
      const timeoutId = setTimeout(() => {
        pendingRemovalRef.current = null;
        setRemovalUndo(null);
      }, CART_REMOVAL_UNDO_MS);

      pendingRemovalRef.current = { item, index, timeoutId };
      setRemovalUndo({ productName: item.name });
    },
    [dismissCartRemovalUndo],
  );

  const undoCartRemoval = useCallback(() => {
    const pending = pendingRemovalRef.current;
    if (!pending) return;

    clearTimeout(pending.timeoutId);
    pendingRemovalRef.current = null;
    setRemovalUndo(null);

    setItems((prev) => {
      if (prev.some((i) => i.id === pending.item.id)) return prev;
      const next = [...prev];
      const insertAt = Math.min(Math.max(pending.index, 0), next.length);
      next.splice(insertAt, 0, pending.item);
      return next;
    });
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    if (quantity < 1) return;
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity } : i)),
    );
  }, []);

  const clearCart = useCallback(() => {
    dismissCartRemovalUndo();
    setItems([]);
    void clearCartStorage();
  }, [dismissCartRemovalUndo]);

  const total = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items],
  );

  const itemCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      addItem,
      updateItem,
      removeItem,
      updateQuantity,
      clearCart,
      removalUndo,
      undoCartRemoval,
      dismissCartRemovalUndo,
      total,
      itemCount,
      hydrated,
    }),
    [
      items,
      addItem,
      updateItem,
      removeItem,
      updateQuantity,
      clearCart,
      removalUndo,
      undoCartRemoval,
      dismissCartRemovalUndo,
      total,
      itemCount,
      hydrated,
    ],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <CartRemovalUndoToast />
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
