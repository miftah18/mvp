// src/app/sessions/page.tsx
"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { formatIDR, formatDateTime } from "@/lib/utils";

export default function SessionsPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/sessions").then(r => r.json()).then(setSessions).finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-6">
        <h1 className="text-lg font-semibold text-text mb-6">📋 Riwayat Shift</h1>

        {loading ? (
          <div className="text-dim text-sm text-center mt-20">Memuat...</div>
        ) : (
          <div className="card p-0 overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border">
                  {["ID","Kasir","Buka","Tutup","Modal","Status"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-dim text-[10px] uppercase tracking-wider font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id} className="border-b border-border/50 hover:bg-muted/50 transition-colors">
                    <td className="px-4 py-3 text-accent font-medium">{s.id}</td>
                    <td className="px-4 py-3 text-text">{s.cashierName ?? s.cashierId}</td>
                    <td className="px-4 py-3 text-dim">{formatDateTime(s.openTime)}</td>
                    <td className="px-4 py-3 text-dim">{s.closeTime ? formatDateTime(s.closeTime) : "—"}</td>
                    <td className="px-4 py-3 text-text">{formatIDR(Number(s.openingCash))}</td>
                    <td className="px-4 py-3">
                      <span className={s.status === "open" ? "badge-success" : "badge-dim"}>
                        {s.status}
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
