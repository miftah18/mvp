// src/app/transactions/page.tsx
"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { formatIDR, formatDateTime } from "@/lib/utils";
import { usePOSStore } from "@/hooks/useStore";
import { toast } from "sonner";

export default function TransactionsPage() {
  const user = usePOSStore(s => s.user);
  const [txs, setTxs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [items, setItems] = useState<Record<string, any[]>>({});

  const load = () => {
    setLoading(true);
    fetch("/api/transactions?limit=100")
      .then(r => r.json())
      .then(setTxs)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const toggleExpand = async (id: string) => {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    if (!items[id]) {
      const res = await fetch(`/api/transactions/${id}`);
      const data = await res.json();
      setItems(prev => ({ ...prev, [id]: data.items ?? [] }));
    }
  };

  const handleVoid = async (id: string) => {
    if (!confirm(`Void transaksi ${id}?`)) return;
    const res = await fetch(`/api/transactions/${id}/void`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Void oleh " + user?.name }),
    });
    const data = await res.json();
    if (!res.ok) { toast.error(data.error ?? "Gagal void"); return; }
    toast.success(`${id} berhasil di-void`);
    load();
  };

  const canVoid = user?.role === "owner" || user?.role === "manager";

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-6">
        <h1 className="text-lg font-semibold text-text mb-6">💰 Riwayat Transaksi</h1>

        {loading ? (
          <div className="text-dim text-sm text-center mt-20">Memuat...</div>
        ) : txs.length === 0 ? (
          <div className="text-dim/50 text-sm text-center mt-20">Belum ada transaksi</div>
        ) : (
          <div className="space-y-2">
            {txs.map(tx => (
              <div key={tx.id} className="card p-0 overflow-hidden">
                <div
                  className="flex items-center px-4 py-3 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => toggleExpand(tx.id)}
                >
                  <div className="flex-1">
                    <div className="text-sm font-medium text-text">{tx.id}</div>
                    <div className="text-[11px] text-dim mt-0.5">
                      {formatDateTime(tx.createdAt)} • {tx.cashierName ?? tx.cashierId} • {tx.paymentMethod?.toUpperCase()}
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <div>
                      <div className={`text-sm font-bold ${tx.status === "voided" ? "text-danger line-through" : "text-accent"}`}>
                        {formatIDR(Number(tx.total))}
                      </div>
                      <span className={tx.status === "completed" ? "badge-success" : "badge-danger"}>
                        {tx.status}
                      </span>
                    </div>
                    {canVoid && tx.status === "completed" && (
                      <button
                        onClick={e => { e.stopPropagation(); handleVoid(tx.id); }}
                        className="btn-danger text-xs py-1 px-2"
                      >Void</button>
                    )}
                  </div>
                </div>

                {expanded === tx.id && (
                  <div className="border-t border-border px-4 py-3 bg-bg/50">
                    {items[tx.id] ? (
                      <>
                        {items[tx.id].map((item: any) => (
                          <div key={item.id} className="flex justify-between text-xs text-dim py-1 border-b border-border/30 last:border-0">
                            <span>{item.nameSnapshot} × {item.qty}</span>
                            <span>{formatIDR(Number(item.subtotal))}</span>
                          </div>
                        ))}
                        <div className="mt-2 pt-2 border-t border-border space-y-1 text-[11px] text-dim">
                          <div className="flex justify-between"><span>Subtotal</span><span>{formatIDR(Number(tx.subtotal))}</span></div>
                          <div className="flex justify-between"><span>Diskon</span><span>({formatIDR(Number(tx.discount))})</span></div>
                          <div className="flex justify-between"><span>Pajak</span><span>{formatIDR(Number(tx.tax))}</span></div>
                        </div>
                      </>
                    ) : (
                      <div className="text-dim text-xs">Memuat...</div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
