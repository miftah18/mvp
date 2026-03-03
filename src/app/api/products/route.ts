// src/app/api/products/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { products, categories, stockLevels } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getAuthUser } from "@/lib/auth";
import { calcStock } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      categoryId: products.categoryId,
      categoryName: categories.name,
      sellPrice: products.sellPrice,
      costPrice: products.costPrice,
      unit: products.unit,
      status: products.status,
      barcode: products.barcode,
      stockOpening: stockLevels.stockOpening,
      stockIn: stockLevels.stockIn,
      stockOut: stockLevels.stockOut,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(stockLevels, eq(products.id, stockLevels.productId))
    .where(and(eq(products.tenantId, user.tenantId), eq(products.status, "aktif")));

  const result = rows.map(r => ({
    id: r.id,
    name: r.name,
    categoryId: r.categoryId,
    categoryName: r.categoryName,
    sellPrice: Number(r.sellPrice),
    costPrice: Number(r.costPrice),
    unit: r.unit,
    status: r.status,
    barcode: r.barcode,
    stock: r.stockOpening !== null
      ? calcStock({ stockOpening: r.stockOpening!, stockIn: r.stockIn!, stockOut: r.stockOut! })
      : 0,
  }));

  return NextResponse.json(result);
}
