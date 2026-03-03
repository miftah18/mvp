// src/app/products/page.tsx
"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { formatIDR } from "@/lib/utils";

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/products").then(r => r.json()).then(setProducts).finally(() => setLoading(false));
  }, []);

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) || p.id.includes(search)
  );

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-semibold text-text">📦 Daftar Produk</h1>
          <input
            className="input w-60 text-xs"
            placeholder="Cari produk..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="text-dim text-sm text-center mt-20">Memuat...</div>
        ) : (
          <div className="card p-0 overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border">
                  {["ID","Nama","Kategori","Harga Jual","Harga Beli","Margin","Stok","Satuan","Status"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-dim text-[10px] uppercase tracking-wider font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p, i) => (
                  <tr key={p.id} className={`border-b border-border/50 hover:bg-muted transition-colors ${i % 2 === 0 ? "" : "bg-muted/30"}`}>
                    <td className="px-4 py-3 text-dim">{p.id}</td>
                    <td className="px-4 py-3 text-text font-medium">{p.name}</td>
                    <td className="px-4 py-3 text-dim">{p.categoryName}</td>
                    <td className="px-4 py-3 text-accent">{formatIDR(p.sellPrice)}</td>
                    <td className="px-4 py-3 text-dim">{formatIDR(p.costPrice)}</td>
                    <td className="px-4 py-3 text-success">{formatIDR(p.sellPrice - p.costPrice)}</td>
                    <td className={`px-4 py-3 font-medium ${p.stock <= 5 ? "text-danger" : "text-text"}`}>
                      {p.stock}
                    </td>
                    <td className="px-4 py-3 text-dim">{p.unit}</td>
                    <td className="px-4 py-3">
                      <span className={p.status === "aktif" ? "badge-success" : "badge-danger"}>
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
