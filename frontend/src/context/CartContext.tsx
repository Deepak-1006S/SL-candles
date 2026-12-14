import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CartItem } from '../types';

const STORAGE_KEY = 'slhc_cart_v1';

interface CartContextValue {
  items: CartItem[];
  addItem: (item: CartItem) => { ok: boolean; message?: string };
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => { ok: boolean; message?: string };
  clearCart: () => void;
  subtotal: number;
  totalQuantity: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => loadCart());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage failures (private browsing, quota, etc.)
    }
  }, [items]);

  const addItem: CartContextValue['addItem'] = (item) => {
    let result: { ok: boolean; message?: string } = { ok: true };

    setItems((prev) => {
      const existing = prev.find((i) => i.productId === item.productId);
      const currentQty = existing?.quantity || 0;
      const desiredQty = currentQty + item.quantity;

      if (desiredQty > item.stock) {
        result = {
          ok: false,
          message:
            currentQty > 0
              ? `You already have ${currentQty} in your cart. Only ${item.stock} available in total.`
              : `Only ${item.stock} unit(s) available.`,
        };
        if (currentQty >= item.stock) return prev;
        // Add as many as possible up to stock
        return prev.map((i) =>
          i.productId === item.productId ? { ...i, quantity: item.stock } : i
        );
      }

      if (existing) {
        return prev.map((i) =>
          i.productId === item.productId ? { ...i, quantity: desiredQty, stock: item.stock } : i
        );
      }
      return [...prev, { ...item, quantity: desiredQty }];
    });

    return result;
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const updateQuantity: CartContextValue['updateQuantity'] = (productId, quantity) => {
    let result: { ok: boolean; message?: string } = { ok: true };
    setItems((prev) =>
      prev.map((i) => {
        if (i.productId !== productId) return i;
        if (quantity > i.stock) {
          result = { ok: false, message: `Only ${i.stock} unit(s) available.` };
          return { ...i, quantity: i.stock };
        }
        if (quantity < 1) return i;
        return { ...i, quantity };
      })
    );
    return result;
  };

  const clearCart = () => setItems([]);

  const subtotal = useMemo(() => items.reduce((sum, i) => sum + i.price * i.quantity, 0), [items]);
  const totalQuantity = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);

  const value: CartContextValue = {
    items,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    subtotal,
    totalQuantity,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
