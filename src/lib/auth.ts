// src/lib/auth.ts
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { User } from "@/types";

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "dev-secret-min-32-chars-change-me!!"
);
const COOKIE_NAME = "pos_token";
const EXPIRES_IN = "12h";

export type JWTUser = Omit<User, "pin">;

export async function signToken(user: JWTUser): Promise<string> {
  return new SignJWT({ user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(EXPIRES_IN)
    .sign(SECRET);
}

export async function verifyToken(token: string): Promise<JWTUser | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return (payload as { user: JWTUser }).user;
  } catch {
    return null;
  }
}

export async function getAuthUser(): Promise<JWTUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export function cookieName() {
  return COOKIE_NAME;
}

export async function setAuthCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "strict",
    maxAge: 60 * 60 * 12,
    path: "/",
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
