
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireRole(["ADMIN"]);
    const { id } = await params;
    const body = await req.json();

    const password = body.password?.trim();

    if (!password || password.length < 8) {
      return NextResponse.json(
        { error: "Password must contain at least 8 characters." },
        { status: 400 }
      );
    }

    const student = await prisma.student.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });

    if (!student) {
      return NextResponse.json(
        { error: "Student not found." },
        { status: 404 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.user.update({
      where: { id: student.userId },
      data: {
        passwordHash,
        mustChangePassword: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: actor.id,
        action: "PASSWORD_RESET",
        entity: "STUDENT",
        entityId: student.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Student password updated successfully.",
    });

  } catch (error) {
    console.error("Password update error:", error);

    return NextResponse.json(
      { error: "Could not update student password." },
      { status: 500 }
    );
  }
}
