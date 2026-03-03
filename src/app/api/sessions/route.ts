// src/app/api/sessions/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { sessions, users, auditEvents } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { getAuthUser } from "@/lib/auth";
import { hasPermission } from "@/types";

// POST: Buka shift baru
export async function POST(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "pos:session.open"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  // Cek jika user sudah punya sesi terbuka
  const [existing] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.cashierId, user.id), eq(sessions.tenantId, user.tenantId), eq(sessions.status, "open")))
    .limit(1);

  if (existing) {
    return NextResponse.json({ error: "Sesi sudah terbuka", session: existing }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const openingCash = body.openingCash ?? 500000;

  // Generate session ID
  const count = await db.$count(sessions, eq(sessions.tenantId, user.tenantId));
  const sesId = `SES-${String(count + 1).padStart(3, "0")}`;

  const [ses] = await db.insert(sessions).values({
    id: sesId,
    tenantId: user.tenantId,
    cashierId: user.id,
    openingCash: openingCash.toString(),
    status: "open",
  }).returning();

  await db.insert(auditEvents).values({
    tenantId: user.tenantId,
    userId: user.id,
    action: "pos.session.opened",
    entityType: "session",
    description: `Buka shift ${sesId}`,
    change: `modal: Rp ${openingCash.toLocaleString("id-ID")}`,
  });

  return NextResponse.json({ ...ses, cashierName: user.name }, { status: 201 });
}

// GET: List sesi
export async function GET() {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db
    .select({
      id: sessions.id,
      cashierId: sessions.cashierId,
      cashierName: users.name,
      openTime: sessions.openTime,
      closeTime: sessions.closeTime,
      openingCash: sessions.openingCash,
      status: sessions.status,
    })
    .from(sessions)
    .leftJoin(users, eq(sessions.cashierId, users.id))
    .where(eq(sessions.tenantId, user.tenantId))
    .orderBy(desc(sessions.openTime))
    .limit(50);

  return NextResponse.json(rows);
}
