
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { sendMonthlyAttendanceAlert } from "@/lib/monthly-attendance-alert";

export const dynamic = "force-dynamic";

const VALID_STATUSES = ["PRESENT", "ABSENT", "LATE"] as const;

type AttendanceStatus = (typeof VALID_STATUSES)[number];

function isValidStatus(value: unknown): value is AttendanceStatus {
  return (
    typeof value === "string" &&
    VALID_STATUSES.includes(value as AttendanceStatus)
  );
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

async function authorize() {
  const user = await getSession();

  if (!user || !["ADMIN", "FACULTY"].includes(user.role)) {
    return null;
  }

  return user;
}

// GET: Load subjects and students
export async function GET(request: NextRequest) {
  try {
    const user = await authorize();

    if (!user) {
      return jsonError("Unauthorized access.", 401);
    }

    const subjectId = request.nextUrl.searchParams.get("subjectId");

    const subjects = await prisma.subject.findMany({
      where:
        user.role === "ADMIN"
          ? {}
          : { facultyId: user.faculty?.id ?? "__no_faculty__" },
      select: {
        id: true,
        code: true,
        name: true,
        semester: true,
      },
      orderBy: { name: "asc" },
    });

    if (!subjectId) {
      return NextResponse.json({
        success: true,
        subjects,
        students: [],
      });
    }

    const subject = subjects.find((item) => item.id === subjectId);

    if (!subject) {
      return jsonError("Subject not found or access denied.", 403);
    }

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
      success: true,
      subjects,
      students: students.map((student) => ({
        id: student.id,
        rollNo: student.rollNo,
        name: student.user.name,
      })),
    });
  } catch (error) {
    console.error("Attendance GET error:", error);

    return jsonError("Failed to load attendance data.", 500);
  }
}

// POST: Save attendance
export async function POST(request: NextRequest) {
  try {
    const user = await authorize();

    if (!user) {
      return jsonError("Unauthorized access.", 401);
    }

    const body = await request.json();

    const { subjectId, date, records } = body;

    if (
      typeof subjectId !== "string" ||
      typeof date !== "string" ||
      !Array.isArray(records) ||
      records.length === 0
    ) {
      return jsonError(
        "Subject, date and attendance records are required.",
        400
      );
    }

    // Validate date
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return jsonError("Invalid attendance date.", 400);
    }

    const attendanceDate = new Date(`${date}T00:00:00.000Z`);

    if (
      Number.isNaN(attendanceDate.getTime()) ||
      attendanceDate.toISOString().slice(0, 10) !== date
    ) {
      return jsonError("Invalid attendance date.", 400);
    }

    // Verify subject and permissions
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
      return jsonError("Subject not found or access denied.", 403);
    }

    // Validate records
    const studentIds = new Set<string>();

    for (const record of records) {
      if (
        !record ||
        typeof record.studentId !== "string" ||
        !record.studentId ||
        !isValidStatus(record.status)
      ) {
        return jsonError("Invalid attendance record.", 400);
      }

      if (studentIds.has(record.studentId)) {
        return jsonError("Duplicate student entries found.", 400);
      }

      studentIds.add(record.studentId);
    }

    // Ensure students belong to this subject's semester
    const validStudents = await prisma.student.findMany({
      where: {
        id: { in: [...studentIds] },
        semester: subject.semester,
      },
      select: { id: true },
    });

    if (validStudents.length !== studentIds.size) {
      return jsonError(
        "Some students do not belong to this subject's semester.",
        400
      );
    }

    // Save records atomically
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
            recordCount: records.length,
          },
        },
      });
    });

    // Trigger current-month shortage alerts immediately after records are committed.
    // Email failures are logged and do not roll back attendance marking.
    const alertResults = await Promise.allSettled(
      [...studentIds].map((studentId) => sendMonthlyAttendanceAlert(studentId))
    );
    alertResults.forEach((result) => {
      if (result.status === "rejected") {
        console.error("Monthly attendance alert delivery failed:", result.reason);
      }
    });

    return NextResponse.json({
      success: true,
      message: "Attendance saved successfully.",
      savedCount: records.length,
    });
  } catch (error) {
    console.error("Attendance POST error:", error);

    return jsonError("Failed to save attendance. Check server logs.", 500);
  }
}
