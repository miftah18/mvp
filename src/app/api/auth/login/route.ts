// src/app/api/auth/login/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, auditEvents } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { compare } from "bcryptjs";
import { signToken, setAuthCookie } from "@/lib/auth";
import { z } from "zod";

const Schema = z.object({
  username: z.string().min(1),
  pin: z.string().min(4).max(6),
  tenantId: z.string().default("tenant-demo"),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
  }

  const { username, pin, tenantId } = parsed.data;

  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.username, username), eq(users.tenantId, tenantId), eq(users.status, "aktif")))
    .limit(1);

  if (!user) {
    return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });
  }

  const valid = await compare(pin, user.pin);
  if (!valid) {
    return NextResponse.json({ error: "PIN salah" }, { status: 401 });
  }

  const { pin: _, ...safeUser } = user;
  const token = await signToken(safeUser);

  await db.insert(auditEvents).values({
    tenantId: user.tenantId,
    userId: user.id,
    action: "auth.login",
    entityType: "user",
    description: `Login: ${user.name} (${user.role})`,
  });

  await setAuthCookie(token);

  return NextResponse.json({ user: safeUser, token });
}
