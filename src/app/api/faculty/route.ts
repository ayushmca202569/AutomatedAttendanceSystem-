import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function POST(req: Request) {
  try {
    const actor = await requireRole(["ADMIN"]);
    const body = await req.json();
    if (!body.name || !body.email || !body.employeeCode || !body.department) return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    const temporaryPassword = randomBytes(6).toString("base64url");
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);
    const user = await prisma.user.create({ data: { name: body.name, email: body.email, passwordHash, role: "FACULTY", mustChangePassword: true, faculty: { create: { employeeCode: body.employeeCode, department: body.department } } } });
    await prisma.auditLog.create({ data: { actorId: actor.id, action: "CREATE", entity: "FACULTY", entityId: user.id } });
    return NextResponse.json({ email: user.email, temporaryPassword }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create faculty" }, { status: 400 });
  }
}