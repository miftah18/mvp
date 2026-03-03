// src/app/audit/page.tsx
"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { formatDateTime } from "@/lib/utils";

const ACTION_COLORS: Record<string, string> = {
  "pos.transaction.completed": "text-success",
  "pos.transaction.voided":    "text-danger",
  "pos.session.opened":        "text-info",
  "pos.session.closed":        "text-accent",
  "auth.login":                "text-purple-400",
  "auth.logout":               "text-dim",
};

export default function AuditPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/audit?limit=200").then(r => r.json()).then(setLogs).finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-6">
        <h1 className="text-lg font-semibold text-text mb-6">🔍 Audit Log</h1>
        <div className="text-[10px] text-dim mb-4">
          Append-only — tidak bisa dihapus atau diubah
        </div>

        {loading ? (
          <div className="text-dim text-sm text-center mt-20">Memuat...</div>
        ) : logs.length === 0 ? (
          <div className="text-dim/50 text-sm text-center mt-20">Belum ada aktivitas</div>
        ) : (
          <div className="space-y-1.5">
            {logs.map(log => (
              <div key={log.id} className="flex gap-4 bg-surface border border-border rounded-lg px-4 py-3">
                <div className="text-[10px] text-dim shrink-0 pt-0.5 w-28">
                  {formatDateTime(log.timestamp)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`text-xs font-medium mb-0.5 ${ACTION_COLORS[log.action] ?? "text-dim"}`}>
                    {log.action}
                  </div>
                  <div className="text-xs text-text truncate">{log.description}</div>
                  {log.change && <div className="text-[10px] text-dim mt-0.5">{log.change}</div>}
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-text">{log.userName}</div>
                  <div className="text-[10px] text-dim capitalize">{log.userRole}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
