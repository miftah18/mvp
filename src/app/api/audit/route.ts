// src/app/api/audit/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { auditEvents, users } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getAuthUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const limit = parseInt(searchParams.get("limit") ?? "100");

  const rows = await db
    .select({
      id: auditEvents.id,
      timestamp: auditEvents.timestamp,
      userId: auditEvents.userId,
      userName: users.name,
      userRole: users.role,
      action: auditEvents.action,
      entityType: auditEvents.entityType,
      description: auditEvents.description,
      change: auditEvents.change,
    })
    .from(auditEvents)
    .leftJoin(users, eq(auditEvents.userId, users.id))
    .where(eq(auditEvents.tenantId, user.tenantId))
    .orderBy(desc(auditEvents.timestamp))
    .limit(limit);

  return NextResponse.json(rows);
}
