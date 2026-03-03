// src/app/pos/page.tsx
"use client";
import { useEffect, useState } from "react";
import { usePOSStore } from "@/hooks/useStore";
import AppShell from "@/components/AppShell";
import { formatIDR } from "@/lib/utils";
import { toast } from "sonner";
import type { Product, Category } from "@/types";
import { TriangleAlert } from "lucide-react";

export default function POSPage() {
  const { user, activeSession, cart, addToCart, removeFromCart, updateQty, clearCart,
    paymentMethod, setPaymentMethod, cashPaid, setCashPaid,
    globalDiscountPct, setGlobalDiscountPct,
    selectedCategory, setSelectedCategory, searchQuery, setSearchQuery } = usePOSStore();

  const [products, setProducts] = useState<(Product & { stock: number; categoryName?: string })[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    fetch("/api/products")
      .then(r => r.json())
      .then(data => {
        setProducts(data);
        const cats = [...new Map(data.map((p: any) => [p.categoryId, { id: p.categoryId, name: p.categoryName }])).values()] as Category[];
        setCategories(cats as any);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredProducts = products.filter(p => {
    const matchCat = selectedCategory === "ALL" || p.categoryId === selectedCategory;
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.barcode?.includes(searchQuery);
    return matchCat && matchSearch && p.status === "aktif";
  });

  const subtotal = cart.reduce((s, i) => s + i.subtotal, 0);
  const discountAmt = Math.round(subtotal * globalDiscountPct / 100);
  const taxAmt = Math.round((subtotal - discountAmt) * 0.11);
  const total = subtotal - discountAmt + taxAmt;
  const change = cashPaid > 0 ? Math.max(0, cashPaid - total) : 0;

  const maxDisc = user?.role === "owner" ? 100 : user?.role === "manager" ? 50 : 10;

  const handleCheckout = async () => {
    if (!activeSession) { toast.error("Buka shift terlebih dahulu!"); return; }
    if (cart.length === 0) { toast.error("Keranjang kosong!"); return; }
    if (paymentMethod === "cash" && cashPaid > 0 && cashPaid < total) { toast.error("Uang kurang!"); return; }

    setChecking(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSession.id,
          items: cart.map(i => ({ productId: i.productId, qty: i.qty, discount: i.discount })),
          globalDiscount: discountAmt,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error ?? "Transaksi gagal"); return; }

      toast.success(`✅ ${data.id} — ${formatIDR(data.total)}`);
      clearCart();

      // Refresh stok
      fetch("/api/products").then(r => r.json()).then(setProducts);
    } catch {
      toast.error("Koneksi gagal");
    } finally {
      setChecking(false);
    }
  };

  return (
    <AppShell>
      <div className="flex h-screen overflow-hidden">
        {/* Product panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 border-b border-border bg-surface shrink-0">
            {!activeSession && (
              <div className="bg-accent/10 border border-accent/30 rounded-lg px-3 py-2 text-xs text-accent mb-3">
                <TriangleAlert size={18} strokeWidth={1.75} /> Buka shift terlebih dahulu untuk mulai transaksi
              </div>
            )}
            <input
              className="input mb-3"
              placeholder="Cari produk atau scan barcode..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setSelectedCategory("ALL")}
                className={`text-xs px-3 py-1 rounded-full border transition-all ${
                  selectedCategory === "ALL" ? "border-accent text-accent bg-accent/10" : "border-border text-dim"
                }`}
              >Semua</button>
              {categories.map(c => (
                <button key={c.id}
                  onClick={() => setSelectedCategory(c.id)}
                  className={`text-xs px-3 py-1 rounded-full border transition-all ${
                    selectedCategory === c.id ? "border-accent text-accent bg-accent/10" : "border-border text-dim"
                  }`}
                >{(c as any).name || c.id}</button>
              ))}
            </div>
          </div>

          {/* Grid */}
          <div className="flex-1 overflow-y-auto p-4">
            {loading ? (
              <div className="text-center text-dim text-sm mt-20">Memuat produk...</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {filteredProducts.map(p => {
                  const outOfStock = p.stock <= 0;
                  return (
                    <button
                      key={p.id}
                      onClick={() => !outOfStock && addToCart(p as any)}
                      disabled={outOfStock}
                      className={`bg-surface border rounded-xl p-3 text-left transition-all hover:border-accent/50 active:scale-95 ${
                        outOfStock ? "opacity-40 cursor-not-allowed border-border" : "border-border cursor-pointer"
                      }`}
                    >
                      <div className="text-[10px] text-dim mb-1">{p.id}</div>
                      <div className="text-xs text-text font-medium leading-tight mb-2 line-clamp-2">{p.name}</div>
                      <div className="text-accent text-sm font-bold">{formatIDR(p.sellPrice)}</div>
                      <div className={`text-[10px] mt-1 ${p.stock <= 5 ? "text-danger" : "text-dim"}`}>
                        Stok: {p.stock}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Cart panel */}
        <div className="w-80 bg-surface border-l border-border flex flex-col shrink-0">
          <div className="p-4 border-b border-border">
            <div className="text-sm font-medium text-text">🛒 Keranjang ({cart.length})</div>
            {activeSession && <div className="text-[10px] text-dim mt-0.5">{activeSession.id} • {user?.name}</div>}
          </div>

          {/* Items */}
          <div className="flex-1 overflow-y-auto p-3">
            {cart.length === 0 ? (
              <div className="text-center text-dim/50 text-xs mt-12">Belum ada produk ditambahkan</div>
            ) : cart.map(item => (
              <div key={item.productId} className="bg-muted rounded-lg p-3 mb-2">
                <div className="flex justify-between items-start mb-2">
                  <div className="text-xs text-text flex-1 mr-2 leading-tight">{item.name}</div>
                  <button onClick={() => removeFromCart(item.productId)} className="text-dim hover:text-danger text-xs">✕</button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQty(item.productId, item.qty - 1)}
                      className="w-6 h-6 bg-border rounded text-text text-sm hover:bg-dim/30">−</button>
                    <span className="text-xs min-w-[20px] text-center">{item.qty}</span>
                    <button onClick={() => updateQty(item.productId, item.qty + 1)}
                      className="w-6 h-6 bg-border rounded text-text text-sm hover:bg-dim/30">+</button>
                  </div>
                  <div className="text-accent text-xs font-medium">{formatIDR(item.subtotal)}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary & Payment */}
          <div className="p-3 border-t border-border shrink-0">
            <div className="space-y-1.5 mb-3 text-xs">
              <div className="flex justify-between text-dim">
                <span>Subtotal</span><span>{formatIDR(subtotal)}</span>
              </div>
              <div className="flex justify-between items-center text-dim">
                <span>Diskon</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number" min={0} max={maxDisc} value={globalDiscountPct}
                    onChange={e => setGlobalDiscountPct(Math.min(Number(e.target.value), maxDisc))}
                    className="w-12 bg-bg border border-border rounded px-1.5 py-0.5 text-text text-right text-xs"
                  />
                  <span>% = {formatIDR(discountAmt)}</span>
                </div>
              </div>
              <div className="flex justify-between text-dim">
                <span>Pajak 11%</span><span>{formatIDR(taxAmt)}</span>
              </div>
              <div className="flex justify-between text-accent font-bold text-sm pt-1.5 border-t border-border">
                <span>TOTAL</span><span>{formatIDR(total)}</span>
              </div>
            </div>

            {/* Payment method */}
            <div className="grid grid-cols-4 gap-1 mb-2">
              {(["cash","qris","debit","kredit"] as const).map(m => (
                <button key={m} onClick={() => setPaymentMethod(m)}
                  className={`py-1.5 rounded-lg border text-[10px] uppercase transition-all ${
                    paymentMethod === m ? "border-accent bg-accent/15 text-accent" : "border-border text-dim"
                  }`}>{m}</button>
              ))}
            </div>

            {paymentMethod === "cash" && (
              <div className="mb-2">
                <input
                  type="number" placeholder="Nominal bayar..."
                  value={cashPaid || ""}
                  onChange={e => setCashPaid(Number(e.target.value))}
                  className="input text-xs py-1.5"
                />
                {cashPaid > 0 && (
                  <div className="text-success text-xs mt-1">Kembalian: {formatIDR(change)}</div>
                )}
              </div>
            )}

            <button
              onClick={handleCheckout}
              disabled={cart.length === 0 || !activeSession || checking}
              className={`w-full py-3 rounded-xl text-sm font-bold transition-all ${
                cart.length > 0 && activeSession
                  ? "bg-accent text-bg hover:opacity-90 active:scale-95"
                  : "bg-muted text-dim cursor-not-allowed"
              }`}
            >
              {checking ? "Memproses..." : `BAYAR ${total > 0 ? formatIDR(total) : ""}`}
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
