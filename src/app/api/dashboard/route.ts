// src/app/api/dashboard/route.ts
import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  dailySummaries, transactions, transactionItems,
  products, stockLevels, tenants, categories,
} from "@/db/schema";
import { eq, and, desc, sum, sql, inArray } from "drizzle-orm";
import { getAuthUser } from "@/lib/auth";
import { hasPermission } from "@/types";
import { calcStock } from "@/lib/utils";

export async function GET() {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "sales:report.view"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const tenantId = user.tenantId;

  const [tenant] = await db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1);

  // ── Daily summaries (30 hari terakhir)
  const summaries = await db
    .select()
    .from(dailySummaries)
    .where(eq(dailySummaries.tenantId, tenantId))
    .orderBy(desc(dailySummaries.date))
    .limit(30);

  // ── KPIs keseluruhan
  const kpis = summaries.reduce(
    (acc, d) => ({
      totalRevenue: acc.totalRevenue + Number(d.totalRevenue),
      txCount: acc.txCount + d.txCount,
      voidCount: acc.voidCount + d.voidCount,
    }),
    { totalRevenue: 0, txCount: 0, voidCount: 0 }
  );

  // ── Top produk berdasarkan qty
  const topRaw = await db
    .select({
      productId: transactionItems.productId,
      totalQty: sum(transactionItems.qty),
      totalRevenue: sum(transactionItems.subtotal),
    })
    .from(transactionItems)
    .leftJoin(transactions, eq(transactionItems.transactionId, transactions.id))
    .where(and(eq(transactions.tenantId, tenantId), eq(transactions.status, "completed")))
    .groupBy(transactionItems.productId)
    .orderBy(desc(sum(transactionItems.qty)))
    .limit(10);

  const prodIds = topRaw.map(r => r.productId);
  const prodNames = prodIds.length > 0
    ? await db
        .select({ id: products.id, name: products.name })
        .from(products)
        .where(inArray(products.id, prodIds))
    : [];

  const nameMap = new Map(prodNames.map(p => [p.id, p.name]));
  const topProducts = topRaw.map(r => ({
    productId: r.productId,
    name: nameMap.get(r.productId) ?? r.productId,
    totalQty: Number(r.totalQty ?? 0),
    totalRevenue: Number(r.totalRevenue ?? 0),
  }));

  // ── Low stock
  const stockRows = await db
    .select({
      id: products.id,
      name: products.name,
      categoryId: products.categoryId,
      stockOpening: stockLevels.stockOpening,
      stockIn: stockLevels.stockIn,
      stockOut: stockLevels.stockOut,
    })
    .from(products)
    .leftJoin(stockLevels, eq(products.id, stockLevels.productId))
    .where(and(eq(products.tenantId, tenantId), eq(products.status, "aktif")));

  const minAlert = tenant?.minStockAlert ?? 5;
  const lowStock = stockRows
    .map(r => ({
      id: r.id,
      name: r.name,
      stock: r.stockOpening !== null
        ? calcStock({ stockOpening: r.stockOpening!, stockIn: r.stockIn!, stockOut: r.stockOut! })
        : 0,
    }))
    .filter(r => r.stock <= minAlert);

  // ── Payment breakdown
  const paymentRaw = await db
    .select({
      method: transactions.paymentMethod,
      txCount: sql<number>`count(*)::int`,
      total: sum(transactions.total),
    })
    .from(transactions)
    .where(and(eq(transactions.tenantId, tenantId), eq(transactions.status, "completed")))
    .groupBy(transactions.paymentMethod);

  const totalPaid = paymentRaw.reduce((s, r) => s + Number(r.total ?? 0), 0);
  const paymentBreakdown = paymentRaw.map(r => ({
    method: r.method,
    count: r.txCount,
    total: Number(r.total ?? 0),
    share: totalPaid > 0 ? Number(r.total ?? 0) / totalPaid : 0,
  }));

  return NextResponse.json({
    kpis: {
      ...kpis,
      avgTxValue: kpis.txCount > 0 ? Math.round(kpis.totalRevenue / kpis.txCount) : 0,
    },
    dailySummaries: summaries.map(s => ({
      date: s.date,
      totalRevenue: Number(s.totalRevenue),
      totalDiscount: Number(s.totalDiscount),
      totalTax: Number(s.totalTax),
      txCount: s.txCount,
      voidCount: s.voidCount,
      avgTxValue: Number(s.avgTxValue),
      netRevenue: Number(s.netRevenue),
    })),
    topProducts,
    lowStock,
    paymentBreakdown,
  });
}
