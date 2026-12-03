import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";
const secret = new TextEncoder().encode(process.env.JWT_SECRET || "development-only-secret-change-this-32chars");
export async function createSession(user: { id: string; role: string }) {
  const token = await new SignJWT({ role: user.role }).setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id).setIssuedAt().setExpirationTime("7d").sign(secret);
  (await cookies()).set("attendwise_session", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export async function getSession() {
  const token = (await cookies()).get("attendwise_session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.sub) return null;
    return prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, name: true, email: true, role: true, mustChangePassword: true, student: { select: { id: true, rollNo: true } }, faculty: { select: { id: true } } } });
  } catch { return null; }
}
export async function requireRole(roles: string[]) {
  const user = await getSession();
  if (!user || !roles.includes(user.role)) throw new Error("FORBIDDEN");
  return user;
}