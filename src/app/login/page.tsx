// src/app/login/page.tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePOSStore } from "@/hooks/useStore";
import { toast } from "sonner";

const USERS_PREVIEW = [
  { username: "budi",  name: "Budi Santoso",  role: "owner" },
  { username: "siti",  name: "Siti Rahayu",   role: "manager" },
  { username: "anton", name: "Anton Wijaya",  role: "cashier" },
  { username: "dewi",  name: "Dewi Lestari",  role: "cashier" },
];

export default function LoginPage() {
  const router = useRouter();
  const setUser = usePOSStore(s => s.setUser);
  const [selected, setSelected] = useState(USERS_PREVIEW[2]);
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);

  const handleKey = (k: string) => {
    if (k === "⌫") { setPin(p => p.slice(0, -1)); return; }
    if (k === "✓") { handleLogin(); return; }
    if (pin.length < 6) setPin(p => p + k);
  };

  const handleLogin = async () => {
    if (pin.length < 4) { toast.error("PIN minimal 4 digit"); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: selected.username, pin }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error ?? "Login gagal"); setPin(""); return; }
      setUser(data.user, data.token);
      toast.success(`Selamat datang, ${data.user.name}!`);
      router.push("/pos");
    } catch {
      toast.error("Koneksi gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="w-[400px] bg-surface border border-border rounded-2xl p-10 shadow-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">🏪</div>
          <div className="text-[10px] text-accent tracking-[0.25em] uppercase mb-1">SaaS POS</div>
          <div className="text-text text-lg">Toko Sumber Rejeki</div>
        </div>

        {/* User picker */}
        <div className="mb-6">
          <div className="text-[10px] text-dim uppercase tracking-widest mb-2">Pilih Pengguna</div>
          <div className="grid grid-cols-2 gap-2">
            {USERS_PREVIEW.map(u => (
              <button
                key={u.username}
                onClick={() => { setSelected(u); setPin(""); }}
                className={`p-3 rounded-xl border text-left transition-all ${
                  selected.username === u.username
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border bg-muted text-dim hover:border-dim"
                }`}
              >
                <div className="text-xs font-medium">{u.name.split(" ")[0]}</div>
                <div className="text-[10px] capitalize opacity-70 mt-0.5">{u.role}</div>
              </button>
            ))}
          </div>
        </div>

        {/* PIN pad */}
        <div className="mb-4">
          <div className="text-[10px] text-dim uppercase tracking-widest mb-2">PIN</div>
          <div className="grid grid-cols-3 gap-2 mb-3">
            {["1","2","3","4","5","6","7","8","9","⌫","0","✓"].map(k => (
              <button
                key={k}
                onClick={() => handleKey(k)}
                disabled={loading}
                className={`py-4 rounded-xl border text-base transition-all active:scale-95 ${
                  k === "✓"
                    ? "bg-accent border-accent text-bg font-bold hover:opacity-90"
                    : "bg-muted border-border text-text hover:border-dim"
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="text-center h-6 tracking-[0.4em] text-accent text-lg">
            {"●".repeat(pin.length)}
          </div>
        </div>

        <p className="text-center text-[10px] text-dim/50 mt-4">
          Demo: anton → 9012 | budi → 1234
        </p>
      </div>
    </div>
  );
}
