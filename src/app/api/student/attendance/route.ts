
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = ["PRESENT", "ABSENT", "LATE"] as const;

type AttendanceStatus = (typeof ALLOWED_STATUSES)[number];

function isAttendanceStatus(value: unknown): value is AttendanceStatus {
  return (
    typeof value === "string" &&
    ALLOWED_STATUSES.includes(value as AttendanceStatus)
  );
}

async function getAuthorizedUser() {
  const user = await getSession();

  if (!user) return null;

  if (user.role !== "ADMIN" && user.role !== "FACULTY") {
    return null;
  }

  return user;
}

// GET: Load subjects and students for attendance marking.
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthorizedUser();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized access." },
        { status: 401 }
      );
    }

    const subjectId = request.nextUrl.searchParams.get("subjectId");

    // Admin can see all subjects; faculty only their assigned subjects.
    const subjects = await prisma.subject.findMany({
      where:
        user.role === "FACULTY"
          ? { facultyId: user.faculty?.id ?? "__no_faculty__" }
          : {},
      select: {
        id: true,
        code: true,
        name: true,
        semester: true,
      },
      orderBy: { name: "asc" },
    });

    if (!subjectId) {
      return NextResponse.json({ subjects, students: [] });
    }

    const subject = subjects.find((item) => item.id === subjectId);

    if (!subject) {
      return NextResponse.json(
        { message: "Subject not found or access denied." },
        { status: 403 }
      );
    }

    // Load students belonging to the subject's semester.
    const students = await prisma.student.findMany({
      where: {
        semester: subject.semester,
      },
      select: {
        id: true,
        rollNo: true,
        user: {
          select: {
            name: true,
          },
        },
      },
      orderBy: { rollNo: "asc" },
    });

    return NextResponse.json({
      subjects,
      students: students.map((student) => ({
        id: student.id,
        rollNo: student.rollNo,
        name: student.user.name,
      })),
    });
  } catch (error) {
    console.error("Attendance GET error:", error);

    return NextResponse.json(
      { message: "Failed to load attendance data." },
      { status: 500 }
    );
  }
}

// POST: Save attendance for a subject and date.
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthorizedUser();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized access." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const { subjectId, date, records } = body;

    if (
      typeof subjectId !== "string" ||
      typeof date !== "string" ||
      !Array.isArray(records) ||
      records.length === 0
    ) {
      return NextResponse.json(
        { message: "Subject, date and attendance records are required." },
        { status: 400 }
      );
    }

    // Validate date format and reject invalid calendar dates.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { message: "Invalid attendance date." },
        { status: 400 }
      );
    }

    const attendanceDate = new Date(`${date}T00:00:00.000Z`);

    if (
      Number.isNaN(attendanceDate.getTime()) ||
      attendanceDate.toISOString().slice(0, 10) !== date
    ) {
      return NextResponse.json(
        { message: "Invalid attendance date." },
        { status: 400 }
      );
    }

    // Verify subject access.
    const subject = await prisma.subject.findFirst({
      where: {
        id: subjectId,
        ...(user.role === "FACULTY"
          ? { facultyId: user.faculty?.id ?? "__no_faculty__" }
          : {}),
      },
      select: {
        id: true,
        semester: true,
      },
    });

    if (!subject) {
      return NextResponse.json(
        { message: "Subject not found or access denied." },
        { status: 403 }
      );
    }

    // Validate all submitted records before writing anything.
    const seenStudentIds = new Set<string>();

    for (const record of records) {
      if (
        !record ||
        typeof record.studentId !== "string" ||
        !record.studentId ||
        !isAttendanceStatus(record.status)
      ) {
        return NextResponse.json(
          { message: "Invalid student attendance data." },
          { status: 400 }
        );
      }

      if (seenStudentIds.has(record.studentId)) {
        return NextResponse.json(
          { message: "Duplicate student entries found." },
          { status: 400 }
        );
      }

      seenStudentIds.add(record.studentId);
    }

    const studentIds = Array.from(seenStudentIds);

    // Ensure every submitted student belongs to this subject's semester.
    const validStudents = await prisma.student.findMany({
      where: {
        id: { in: studentIds },
        semester: subject.semester,
      },
      select: { id: true },
    });

    if (validStudents.length !== studentIds.length) {
      return NextResponse.json(
        { message: "One or more students are invalid for this subject." },
        { status: 400 }
      );
    }

    // Save all records atomically.
    await prisma.$transaction(async (tx) => {
      for (const record of records) {
        await tx.attendance.upsert({
          where: {
            studentId_subjectId_date: {
              studentId: record.studentId,
              subjectId,
              date: attendanceDate,
            },
          },
          create: {
            studentId: record.studentId,
            subjectId,
            date: attendanceDate,
            status: record.status,
            markedBy: user.id,
          },
          update: {
            status: record.status,
            markedBy: user.id,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "ATTENDANCE_MARKED",
          entity: "Attendance",
          entityId: subjectId,
          details: {
            subjectId,
            date,
            recordsCount: records.length,
          },
        },
      });
    });

    return NextResponse.json({
      success: true,
      message: "Attendance saved successfully.",
      savedCount: records.length,
    });
  } catch (error) {
    console.error("Attendance POST error:", error);

    return NextResponse.json(
      { message: "Failed to save attendance." },
      { status: 500 }
    );
  }
}
