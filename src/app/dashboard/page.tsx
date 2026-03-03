// src/app/dashboard/page.tsx
"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { formatIDR, formatDate } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from "recharts";

const medals = ["🥇", "🥈", "🥉", "4.", "5.", "6.", "7.", "8.", "9.", "10."];

function KPICard({ icon, label, value, color = "text-accent" }: any) {
  return (
    <div className="card">
      <div className="text-2xl mb-3">{icon}</div>
      <div className={`text-xl font-bold ${color} mb-1`}>{value}</div>
      <div className="text-[10px] text-dim uppercase tracking-wider">{label}</div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard").then(r => r.json()).then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <AppShell><div className="flex items-center justify-center h-full text-dim">Memuat...</div></AppShell>;
  if (!data || data.error) return <AppShell><div className="flex items-center justify-center h-full text-danger">{data?.error ?? "Error"}</div></AppShell>;

  const { kpis, dailySummaries, topProducts, lowStock, paymentBreakdown } = data;

  const chartData = [...dailySummaries].reverse().map((d: any) => ({
    date: formatDate(d.date).slice(0, 6),
    omzet: d.totalRevenue,
    transaksi: d.txCount,
  }));

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-6 space-y-6">
        <h1 className="text-lg font-semibold text-text">📊 Dashboard</h1>

        {/* KPIs */}
        <div className="grid grid-cols-4 gap-4">
          <KPICard icon="💰" label="Total Omzet" value={formatIDR(kpis.totalRevenue)} />
          <KPICard icon="🧾" label="Total Transaksi" value={kpis.txCount} color="text-success" />
          <KPICard icon="📦" label="Rata-rata / Tx" value={formatIDR(kpis.avgTxValue)} color="text-info" />
          <KPICard icon="❌" label="Total Void" value={kpis.voidCount} color="text-danger" />
        </div>

        {/* Chart */}
        {chartData.length > 0 && (
          <div className="card">
            <div className="text-sm font-medium text-text mb-4">📅 Omzet Harian</div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2e" />
                <XAxis dataKey="date" tick={{ fill: "#9494a0", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#9494a0", fontSize: 11 }} axisLine={false} tickLine={false}
                  tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ background: "#17171a", border: "1px solid #2a2a2e", borderRadius: 8, fontFamily: "DM Mono" }}
                  labelStyle={{ color: "#e8e4dc", fontSize: 11 }}
                  formatter={(v: any) => [formatIDR(v), "Omzet"]}
                />
                <Bar dataKey="omzet" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="grid grid-cols-3 gap-4">
          {/* Top Products */}
          <div className="card col-span-1">
            <div className="text-sm font-medium text-text mb-4">🏆 Top Produk Terlaris</div>
            {topProducts.length === 0 ? (
              <div className="text-dim/50 text-xs">Belum ada data</div>
            ) : topProducts.map((p: any, i: number) => (
              <div key={p.productId} className="flex items-center justify-between py-2 border-b border-border/30 last:border-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm">{medals[i]}</span>
                  <div>
                    <div className="text-xs text-text leading-tight">{p.name}</div>
                    <div className="text-[10px] text-dim">{p.totalQty} terjual</div>
                  </div>
                </div>
                <div className="text-xs text-accent">{formatIDR(p.totalRevenue)}</div>
              </div>
            ))}
          </div>

          {/* Low Stock */}
          <div className="card col-span-1">
            <div className="text-sm font-medium text-text mb-4">⚠️ Stok Rendah (≤ 5)</div>
            {lowStock.length === 0 ? (
              <div className="text-success text-xs">✅ Semua stok aman</div>
            ) : lowStock.map((p: any) => (
              <div key={p.id} className="flex justify-between items-center py-2 border-b border-border/30 last:border-0">
                <span className="text-xs text-text leading-tight flex-1 mr-2">{p.name}</span>
                <span className="text-danger text-xs font-bold shrink-0">{p.stock} sisa</span>
              </div>
            ))}
          </div>

          {/* Payment breakdown */}
          <div className="card col-span-1">
            <div className="text-sm font-medium text-text mb-4">💳 Metode Pembayaran</div>
            {paymentBreakdown.map((p: any) => (
              <div key={p.method} className="mb-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-text uppercase">{p.method}</span>
                  <span className="text-dim">{(p.share * 100).toFixed(1)}%</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent rounded-full transition-all"
                    style={{ width: `${p.share * 100}%` }}
                  />
                </div>
                <div className="text-[10px] text-dim mt-0.5">{formatIDR(p.total)} • {p.count} tx</div>
              </div>
            ))}
          </div>
        </div>

        {/* Daily Summary Table */}
        {dailySummaries.length > 0 && (
          <div className="card p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-border text-sm font-medium text-text">📈 Ringkasan Harian</div>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border">
                  {["Tanggal","Omzet","Diskon","Pajak","Transaksi","Void","Rata-rata"].map(h => (
                    <th key={h} className="px-4 py-2 text-left text-dim text-[10px] uppercase tracking-wider font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dailySummaries.map((d: any) => (
                  <tr key={d.date} className="border-b border-border/30 hover:bg-muted/50">
                    <td className="px-4 py-2 text-text">{formatDate(d.date)}</td>
                    <td className="px-4 py-2 text-accent">{formatIDR(d.totalRevenue)}</td>
                    <td className="px-4 py-2 text-dim">({formatIDR(d.totalDiscount)})</td>
                    <td className="px-4 py-2 text-dim">{formatIDR(d.totalTax)}</td>
                    <td className="px-4 py-2 text-text">{d.txCount}</td>
                    <td className="px-4 py-2 text-danger">{d.voidCount}</td>
                    <td className="px-4 py-2 text-dim">{formatIDR(d.avgTxValue)}</td>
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
