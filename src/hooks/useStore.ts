// src/hooks/useStore.ts
"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User, CartItem, Session, Product } from "@/types";

interface POSStore {
  user: User | null;
  token: string | null;
  activeSession: Session | null;
  cart: CartItem[];
  paymentMethod: string;
  cashPaid: number;
  globalDiscountPct: number;
  activeTab: string;
  selectedCategory: string;
  searchQuery: string;

  setUser: (user: User | null, token?: string) => void;
  logout: () => void;
  setActiveSession: (session: Session | null) => void;
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  setPaymentMethod: (m: string) => void;
  setCashPaid: (n: number) => void;
  setGlobalDiscountPct: (pct: number) => void;
  setActiveTab: (t: string) => void;
  setSelectedCategory: (c: string) => void;
  setSearchQuery: (q: string) => void;
}

export const usePOSStore = create<POSStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      activeSession: null,
      cart: [],
      paymentMethod: "cash",
      cashPaid: 0,
      globalDiscountPct: 0,
      activeTab: "pos",
      selectedCategory: "ALL",
      searchQuery: "",

      setUser: (user, token) => set({ user, token: token ?? null }),
      logout: () => set({ user: null, token: null, activeSession: null, cart: [] }),
      setActiveSession: (s) => set({ activeSession: s }),

      addToCart: (product) => {
        const cart = get().cart;
        const existing = cart.find(i => i.productId === product.id);
        if (existing) {
          set({
            cart: cart.map(i =>
              i.productId === product.id
                ? { ...i, qty: i.qty + 1, subtotal: (i.qty + 1) * i.price - i.discount }
                : i
            ),
          });
        } else {
          set({
            cart: [...cart, {
              productId: product.id, name: product.name,
              price: product.sellPrice, qty: 1, discount: 0, subtotal: product.sellPrice,
            }],
          });
        }
      },

      removeFromCart: (productId) =>
        set({ cart: get().cart.filter(i => i.productId !== productId) }),

      updateQty: (productId, qty) => {
        if (qty <= 0) { get().removeFromCart(productId); return; }
        set({
          cart: get().cart.map(i =>
            i.productId === productId ? { ...i, qty, subtotal: qty * i.price - i.discount } : i
          ),
        });
      },

      clearCart: () => set({ cart: [], cashPaid: 0, globalDiscountPct: 0 }),
      setPaymentMethod: (m) => set({ paymentMethod: m }),
      setCashPaid: (n) => set({ cashPaid: n }),
      setGlobalDiscountPct: (pct) => set({ globalDiscountPct: pct }),
      setActiveTab: (t) => set({ activeTab: t }),
      setSelectedCategory: (c) => set({ selectedCategory: c }),
      setSearchQuery: (q) => set({ searchQuery: q }),
    }),
    {
      name: "pos-store",
      partialize: (s) => ({ user: s.user, token: s.token, activeSession: s.activeSession }),
    }
  )
);
