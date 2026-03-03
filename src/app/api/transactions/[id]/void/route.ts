// src/app/api/transactions/[id]/void/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { transactions, transactionItems, stockLevels, dailySummaries, auditEvents } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { getAuthUser } from "@/lib/auth";
import { hasPermission } from "@/types";

// POST: Void transaksi (append-only — tidak hapus baris, hanya update status)
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "pos:transaction.void"))
    return NextResponse.json({ error: "Forbidden: hanya manager/owner yang bisa void" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const reason = body.reason ?? "Tidak ada alasan";

  const [tx] = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.tenantId, user.tenantId)))
    .limit(1);

  if (!tx) return NextResponse.json({ error: "Transaksi tidak ditemukan" }, { status: 404 });
  if (tx.status === "voided") return NextResponse.json({ error: "Transaksi sudah di-void" }, { status: 400 });

  const items = await db
    .select()
    .from(transactionItems)
    .where(eq(transactionItems.transactionId, id));

  await db.transaction(async (trx) => {
    // Update status ke voided
    await trx.update(transactions).set({ status: "voided" }).where(eq(transactions.id, id));

    // Kembalikan stok
    for (const item of items) {
      await trx
        .update(stockLevels)
        .set({ stockOut: sql`${stockLevels.stockOut} - ${item.qty}`, updatedAt: new Date() })
        .where(eq(stockLevels.productId, item.productId));
    }

    // Update daily summary
    await trx
      .update(dailySummaries)
      .set({
        totalRevenue: sql`${dailySummaries.totalRevenue} - ${tx.total}`,
        txCount: sql`${dailySummaries.txCount} - 1`,
        voidCount: sql`${dailySummaries.voidCount} + 1`,
        updatedAt: new Date(),
      })
      .where(and(eq(dailySummaries.tenantId, user.tenantId), eq(dailySummaries.date, tx.date)));

    // Audit
    await trx.insert(auditEvents).values({
      tenantId: user.tenantId,
      userId: user.id,
      action: "pos.transaction.voided",
      entityType: "transaction",
      description: `${id} — VOID`,
      change: `alasan: ${reason}`,
    });
  });

  return NextResponse.json({ ok: true, id });
}
