// src/components/AppShell.tsx
"use client";
import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { usePOSStore } from "@/hooks/useStore";
import { toast } from "sonner";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ChartArea, LaptopMinimal, SearchCheck,NotepadText, Package2, ReceiptText } from "lucide-react"; 

const NAV = [
  { 
    href: "/pos", 
    icon: <LaptopMinimal size={20} strokeWidth={1.75} />, 
    label: "Kasir" 
  },
  { href: "/products",     icon: <Package2 size={20} strokeWidth={1.75} />,  label: "Produk" },
  { href: "/transactions", icon: <ReceiptText size={20} strokeWidth={1.75} />,  label: "Transaksi" },
  { href: "/dashboard",    icon: <ChartArea size={20} strokeWidth={1.75} />, label: "Dashboard" },
  { href: "/sessions",     icon: <NotepadText size={20}  strokeWidth={1.75} /> ,  label: "Shift" },
  { href: "/audit",        icon: <SearchCheck  size={20} strokeWidth={1.75} />,  label: "Audit" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, activeSession, setUser, setActiveSession, logout } = usePOSStore();

  useEffect(() => {
    if (!user) router.push("/login");
  }, [user, router]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    logout();
    toast.success("Berhasil keluar");
    router.push("/login");
  };

  const handleOpenSession = async () => {
    const res = await fetch("/api/sessions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ openingCash: 500000 }) });
    const data = await res.json();
    if (!res.ok) { toast.error(data.error ?? "Gagal buka sesi"); return; }
    setActiveSession({ id: data.id, cashierId: data.cashierId, cashierName: user?.name, openTime: data.openTime, openingCash: Number(data.openingCash), status: "open" });
    toast.success(`Shift dibuka: ${data.id}`);
  };

  const handleCloseSession = async () => {
    if (!activeSession) return;
    const res = await fetch(`/api/sessions/${activeSession.id}`, { method: "PATCH" });
    const data = await res.json();
    if (!res.ok) { toast.error(data.error ?? "Gagal tutup sesi"); return; }
    setActiveSession(null);
    toast.success("Shift ditutup");
  };

  if (!user) return null;

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 bg-surface border-r border-border flex flex-col shrink-0">
        {/* Brand */}
        <div className="px-4 py-5 border-b border-border">
          <div className="text-[10px] text-accent tracking-[0.2em] uppercase font-medium">SaaS POS</div>
          <div className="text-text text-sm mt-0.5 leading-tight">Toko Sumber Rejeki</div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-2 overflow-y-auto">
          {NAV.map(item => {
            const active = pathname === item.href;
            return (
              <Link key={item.href} href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm mb-0.5 transition-all",
                  active ? "bg-accent/15 text-accent" : "text-dim hover:text-text hover:bg-muted"
                )}>
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Session */}
        <div className="p-3 border-t border-border">
          <div className="text-[10px] text-dim uppercase tracking-widest mb-2">Shift</div>
          {activeSession ? (
            <>
              <div className="text-[11px] text-success mb-2">● {activeSession.id} aktif</div>
              <button onClick={handleCloseSession} className="btn-danger w-full text-xs py-1.5">
                Tutup Shift
              </button>
            </>
          ) : (
            <button onClick={handleOpenSession} className="btn-success w-full text-xs py-1.5">
              Buka Shift
            </button>
          )}
        </div>

        {/* User */}
        <div className="p-3 border-t border-border">
          <div className="text-xs text-text font-medium">{user.name}</div>
          <div className="text-[11px] text-dim capitalize mb-2">{user.role}</div>
          <button onClick={handleLogout} className="btn-ghost w-full text-xs py-1.5">
            Keluar
          </button>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-hidden">{children}</main>
    </div>
  );
}
