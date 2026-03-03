// src/app/api/transactions/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { transactions, transactionItems } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getAuthUser } from "@/lib/auth";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const [tx] = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.tenantId, user.tenantId)))
    .limit(1);

  if (!tx) return NextResponse.json({ error: "Tidak ditemukan" }, { status: 404 });

  const items = await db
    .select()
    .from(transactionItems)
    .where(eq(transactionItems.transactionId, id));

  return NextResponse.json({ ...tx, items });
}
