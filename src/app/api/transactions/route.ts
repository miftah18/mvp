// src/app/api/transactions/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import {
  transactions, transactionItems, products, stockLevels,
  sessions, tenants, dailySummaries, auditEvents,
} from "@/db/schema";
import { eq, and, gte, count, sql, inArray } from "drizzle-orm";
import { getAuthUser } from "@/lib/auth";
import { hasPermission } from "@/types";
import { calcStock, generateTxId } from "@/lib/utils";
import { z } from "zod";
import { format } from "date-fns";

const ItemSchema = z.object({
  productId: z.string(),
  qty: z.number().int().min(1),
  discount: z.number().min(0).default(0),
});

const Schema = z.object({
  sessionId: z.string(),
  items: z.array(ItemSchema).min(1),
  globalDiscount: z.number().min(0).default(0), // amount (bukan %)
  paymentMethod: z.enum(["cash", "qris", "debit", "kredit"]).default("cash"),
});

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser();
  if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(authUser.role, "pos:transaction.create"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { sessionId, items, globalDiscount, paymentMethod } = parsed.data;

  // Verifikasi sesi terbuka
  const [ses] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, sessionId), eq(sessions.tenantId, authUser.tenantId), eq(sessions.status, "open")))
    .limit(1);

  if (!ses) return NextResponse.json({ error: "Sesi tidak ditemukan atau sudah tutup" }, { status: 400 });

  // Ambil tenant config
  const [tenant] = await db.select().from(tenants).where(eq(tenants.id, authUser.tenantId)).limit(1);

  // Verifikasi produk & stok
  const productIds = items.map(i => i.productId);
  const prods = await db
    .select({ p: products, s: stockLevels })
    .from(products)
    .leftJoin(stockLevels, eq(products.id, stockLevels.productId))
    .where(and(
      eq(products.tenantId, authUser.tenantId),
      inArray(products.id, productIds)
    ));

  const prodMap = new Map(prods.map(r => [r.p.id, { product: r.p, stock: r.s }]));

  for (const item of items) {
    const row = prodMap.get(item.productId);
    if (!row) return NextResponse.json({ error: `Produk ${item.productId} tidak ditemukan` }, { status: 400 });

    const stock = row.stock
      ? calcStock({ stockOpening: row.stock.stockOpening, stockIn: row.stock.stockIn, stockOut: row.stock.stockOut })
      : 0;

    if (stock < item.qty && !tenant.allowNegStock) {
      return NextResponse.json({
        error: `Stok ${row.product.name} tidak cukup (tersedia: ${stock}, diminta: ${item.qty})`
      }, { status: 400 });
    }
  }

  // Hitung totals
  const now = new Date();
  const todayStr = format(now, "yyyy-MM-dd");

  // Generate TX ID
  const [{ cnt }] = await db
    .select({ cnt: count() })
    .from(transactions)
    .where(and(
      eq(transactions.tenantId, authUser.tenantId),
      gte(transactions.date, todayStr)
    ));
  const txId = generateTxId(tenant.invoicePrefix, now, Number(cnt) + 1);

  // Build line items
  const lineItems = items.map(item => {
    const row = prodMap.get(item.productId)!;
    const unitPrice = Number(row.product.sellPrice);
    const subtotal = unitPrice * item.qty - item.discount;
    return {
      productId: item.productId,
      nameSnapshot: row.product.name,
      qty: item.qty,
      unitPrice: unitPrice.toString(),
      discount: item.discount.toString(),
      subtotal: subtotal.toString(),
    };
  });

  const subtotal = lineItems.reduce((s, i) => s + Number(i.subtotal), 0);
  const taxRate = tenant.taxActive ? Number(tenant.taxRate) : 0;
  const tax = Math.round((subtotal - globalDiscount) * taxRate);
  const total = subtotal - globalDiscount + tax;

  // Atomic: insert tx + items + update stock + upsert daily summary
  await db.transaction(async (trx) => {
    // 1. Insert transaksi
    await trx.insert(transactions).values({
      id: txId,
      tenantId: authUser.tenantId,
      sessionId,
      cashierId: authUser.id,
      date: todayStr,
      subtotal: subtotal.toString(),
      discount: globalDiscount.toString(),
      tax: tax.toString(),
      total: total.toString(),
      paymentMethod,
      status: "completed",
    });

    // 2. Insert items
    await trx.insert(transactionItems).values(
      lineItems.map(i => ({ ...i, transactionId: txId }))
    );

    // 3. Update stok
    for (const item of items) {
      await trx
        .update(stockLevels)
        .set({ stockOut: sql`${stockLevels.stockOut} + ${item.qty}`, updatedAt: new Date() })
        .where(eq(stockLevels.productId, item.productId));
    }

    // 4. Upsert daily summary
    await trx
      .insert(dailySummaries)
      .values({
        tenantId: authUser.tenantId,
        date: todayStr,
        totalRevenue: total.toString(),
        totalDiscount: globalDiscount.toString(),
        totalTax: tax.toString(),
        txCount: 1,
        voidCount: 0,
        avgTxValue: total.toString(),
        netRevenue: total.toString(),
      })
      .onConflictDoUpdate({
        target: [dailySummaries.tenantId, dailySummaries.date],
        set: {
          totalRevenue: sql`${dailySummaries.totalRevenue} + ${total}`,
          totalDiscount: sql`${dailySummaries.totalDiscount} + ${globalDiscount}`,
          totalTax: sql`${dailySummaries.totalTax} + ${tax}`,
          txCount: sql`${dailySummaries.txCount} + 1`,
          updatedAt: new Date(),
        },
      });

    // 5. Audit log
    await trx.insert(auditEvents).values({
      tenantId: authUser.tenantId,
      userId: authUser.id,
      action: "pos.transaction.completed",
      entityType: "transaction",
      description: txId,
      change: `total: Rp ${total.toLocaleString("id-ID")}`,
    });
  });

  return NextResponse.json({ id: txId, total, tax, subtotal, discount: globalDiscount }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");
  const date = searchParams.get("date");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "50");

  const conditions = [eq(transactions.tenantId, user.tenantId)];
  if (sessionId) conditions.push(eq(transactions.sessionId, sessionId));
  if (date) conditions.push(eq(transactions.date, date));

  const rows = await db
    .select({
      id: transactions.id,
      sessionId: transactions.sessionId,
      cashierId: transactions.cashierId,
      cashierName: sql<string>`u.name`,
      date: transactions.date,
      subtotal: transactions.subtotal,
      discount: transactions.discount,
      tax: transactions.tax,
      total: transactions.total,
      paymentMethod: transactions.paymentMethod,
      status: transactions.status,
      createdAt: transactions.createdAt,
    })
    .from(transactions)
    .leftJoin(sql`users u`, sql`${transactions.cashierId} = u.id`)
    .where(and(...conditions))
    .orderBy(sql`${transactions.createdAt} DESC`)
    .limit(limit)
    .offset((page - 1) * limit);

  return NextResponse.json(rows);
}
