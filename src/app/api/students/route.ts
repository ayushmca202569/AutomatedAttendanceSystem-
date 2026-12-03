
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";

import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    // Only admin can create student accounts
    const actor = await requireRole(["ADMIN"]);

    const body = await req.json();

    // Normalize input
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const rollNo = String(body.rollNo || "").trim();
    const department = String(body.department || "General").trim();
    const semester = Number(body.semester) || 1;

    // Validate required fields
    if (!name || !email || !rollNo) {
      return NextResponse.json(
        { error: "Name, email and roll number are required." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(semester) || semester < 1 || semester > 12) {
      return NextResponse.json(
        { error: "Semester must be between 1 and 12." },
        { status: 400 }
      );
    }

    // Check duplicate email
    const existingEmail = await prisma.user.findUnique({
      where: { email },
    });

    if (existingEmail) {
      return NextResponse.json(
        { error: "This email is already registered. Use another email." },
        { status: 409 }
      );
    }

    // Check duplicate roll number
    const existingRoll = await prisma.student.findUnique({
      where: { rollNo },
    });

    if (existingRoll) {
      return NextResponse.json(
        { error: "This roll number is already assigned to another student." },
        { status: 409 }
      );
    }

    // Generate password if admin leaves it empty
    const customPassword =
      typeof body.password === "string" &&
      body.password.trim().length > 0;

    const studentPassword = customPassword
      ? body.password.trim()
      : randomBytes(9).toString("base64url");

    if (studentPassword.length < 8) {
      return NextResponse.json(
        { error: "Password must contain at least 8 characters." },
        { status: 400 }
      );
    }

    // Hash password before saving
    const passwordHash = await bcrypt.hash(studentPassword, 12);

    // Create student and user together
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "STUDENT",
        mustChangePassword: !customPassword,

        student: {
          create: {
            rollNo,
            department,
            semester,
          },
        },
      },
    });

    // Record audit log
    await prisma.auditLog.create({
      data: {
        actorId: actor.id,
        action: "CREATE",
        entity: "STUDENT",
        entityId: user.id,
        details: {
          email: user.email,
          rollNo,
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        email: user.email,
        temporaryPassword: studentPassword,
        message: "Student account created successfully.",
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("STUDENT CREATION ERROR:", error);

    // Prisma unique constraint error
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const field = error.meta?.target;

      return NextResponse.json(
        {
          error: `Duplicate value detected: ${String(field || "email or roll number")}.`,
        },
        { status: 409 }
      );
    }

    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json(
        { error: "You are not authorized to create students." },
        { status: 403 }
      );
    }

    return NextResponse.json(
      {
        error: "Student creation failed. Check the server terminal for details.",
      },
      { status: 500 }
    );
  }
}
