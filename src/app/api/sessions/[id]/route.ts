// src/app/api/sessions/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { sessions, transactions, auditEvents } from "@/db/schema";
import { eq, and, sum } from "drizzle-orm";
import { getAuthUser } from "@/lib/auth";
import { hasPermission } from "@/types";

// PATCH: Tutup sesi
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "pos:session.close"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;

  const [ses] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, id), eq(sessions.tenantId, user.tenantId)))
    .limit(1);

  if (!ses) return NextResponse.json({ error: "Sesi tidak ditemukan" }, { status: 404 });
  if (ses.status === "closed") return NextResponse.json({ error: "Sesi sudah ditutup" }, { status: 400 });

  // Hitung total transaksi sesi ini
  const [totals] = await db
    .select({ total: sum(transactions.total) })
    .from(transactions)
    .where(and(eq(transactions.sessionId, id), eq(transactions.status, "completed")));

  const sessionTotal = Number(totals?.total ?? 0);

  const [updated] = await db
    .update(sessions)
    .set({ status: "closed", closeTime: new Date() })
    .where(eq(sessions.id, id))
    .returning();

  await db.insert(auditEvents).values({
    tenantId: user.tenantId,
    userId: user.id,
    action: "pos.session.closed",
    entityType: "session",
    description: `Tutup shift ${id}`,
    change: `total shift: Rp ${sessionTotal.toLocaleString("id-ID")}`,
  });

  return NextResponse.json(updated);
}
