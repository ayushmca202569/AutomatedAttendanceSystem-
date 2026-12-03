
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const REQUIRED_ATTENDANCE = 75;

export async function GET() {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { message: "Your session has expired. Please log in again." },
        { status: 401 }
      );
    }

    if (user.role !== "STUDENT") {
      return NextResponse.json(
        { message: "Student access only." },
        { status: 403 }
      );
    }

    if (!user.student) {
      return NextResponse.json(
        { message: "Student profile not found for this account." },
        { status: 404 }
      );
    }

    const studentId = user.student.id;

    const records = await prisma.attendance.findMany({
      where: { studentId },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
      orderBy: [
        { date: "desc" },
        { createdAt: "desc" },
      ],
    });

    const total = records.length;

    const present = records.filter(
      (record) => record.status === "PRESENT"
    ).length;

    const absent = records.filter(
      (record) => record.status === "ABSENT"
    ).length;

    const late = records.filter(
      (record) => record.status === "LATE"
    ).length;

    // Policy used here: PRESENT and LATE count as attended.
    const attended = present + late;

    const percentage =
      total > 0
        ? Number(((attended / total) * 100).toFixed(2))
        : 0;

    // Current academic month is determined in India time; attendance dates
    // themselves are stored as UTC-midnight calendar dates.
    const monthParts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "numeric",
    }).formatToParts(new Date());
    const currentYear = Number(monthParts.find((part) => part.type === "year")?.value);
    const currentMonth = Number(monthParts.find((part) => part.type === "month")?.value);
    const monthStart = new Date(Date.UTC(currentYear, currentMonth - 1, 1));
    const nextMonthStart = new Date(Date.UTC(currentYear, currentMonth, 1));
    const currentMonthRecords = records.filter(
      (record) => record.date >= monthStart && record.date < nextMonthStart
    );
    const currentMonthAttended = currentMonthRecords.filter(
      (record) => record.status === "PRESENT" || record.status === "LATE"
    ).length;
    const currentMonthPercentage = currentMonthRecords.length
      ? Number(((currentMonthAttended / currentMonthRecords.length) * 100).toFixed(2))
      : 0;

    // Subject-wise attendance
    const subjectMap = new Map<
      string,
      {
        subjectId: string;
        subjectName: string;
        subjectCode: string;
        present: number;
        late: number;
        absent: number;
        total: number;
      }
    >();

    for (const record of records) {
      const subjectId = record.subjectId;

      if (!subjectMap.has(subjectId)) {
        subjectMap.set(subjectId, {
          subjectId,
          subjectName: record.subject.name,
          subjectCode: record.subject.code,
          present: 0,
          late: 0,
          absent: 0,
          total: 0,
        });
      }

      const subject = subjectMap.get(subjectId)!;

      subject.total += 1;

      if (record.status === "PRESENT") subject.present += 1;
      if (record.status === "LATE") subject.late += 1;
      if (record.status === "ABSENT") subject.absent += 1;
    }

    const subjects = Array.from(subjectMap.values()).map((subject) => {
      const subjectAttended = subject.present + subject.late;

      return {
        ...subject,
        percentage:
          subject.total > 0
            ? Number(
                ((subjectAttended / subject.total) * 100).toFixed(2)
              )
            : 0,
      };
    });

    // Weekly attendance trend
    const weeklyMap = new Map<
      string,
      { attended: number; total: number; timestamp: number }
    >();

    for (const record of records) {
      const date = new Date(record.date);

      const monday = new Date(date);
      monday.setUTCHours(0, 0, 0, 0);
      monday.setUTCDate(
        monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7)
      );

      const key = monday.toISOString().slice(0, 10);

      if (!weeklyMap.has(key)) {
        weeklyMap.set(key, {
          attended: 0,
          total: 0,
          timestamp: monday.getTime(),
        });
      }

      const week = weeklyMap.get(key)!;

      week.total += 1;

      if (
        record.status === "PRESENT" ||
        record.status === "LATE"
      ) {
        week.attended += 1;
      }
    }

    const trend = Array.from(weeklyMap.entries())
      .sort((a, b) => a[1].timestamp - b[1].timestamp)
      .map(([key, value]) => ({
        label: new Date(`${key}T00:00:00.000Z`).toLocaleDateString(
          "en-IN",
          {
            day: "2-digit",
            month: "short",
            timeZone: "UTC",
          }
        ),
        percentage:
          value.total > 0
            ? Number(
                ((value.attended / value.total) * 100).toFixed(2)
              )
            : 0,
      }));

    // Month-by-month trend for the latest six calendar months with records.
    const monthlyMap = new Map<
      string,
      { attended: number; total: number; timestamp: number }
    >();

    for (const record of records) {
      const date = new Date(record.date);
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
      if (!monthlyMap.has(key)) {
        monthlyMap.set(key, {
          attended: 0,
          total: 0,
          timestamp: Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1),
        });
      }
      const month = monthlyMap.get(key)!;
      month.total += 1;
      if (record.status === "PRESENT" || record.status === "LATE") {
        month.attended += 1;
      }
    }

    const monthlyTrend = Array.from(monthlyMap.entries())
      .sort((a, b) => a[1].timestamp - b[1].timestamp)
      .slice(-6)
      .map(([key, value]) => ({
        label: new Date(`${key}-01T00:00:00.000Z`).toLocaleDateString("en-IN", {
          month: "short",
          year: "2-digit",
          timeZone: "UTC",
        }),
        percentage: Number(((value.attended / value.total) * 100).toFixed(2)),
      }));

    const recent = records.slice(0, 10).map((record) => ({
      id: record.id,
      date: record.date,
      subjectName: record.subject.name,
      subjectCode: record.subject.code,
      status: record.status,
    }));

    return NextResponse.json(
      {
        success: true,
        student: {
          id: user.student.id,
          name: user.name,
          rollNumber: user.student.rollNo,
          semester: user.student.semester,
          department: user.student.department,
        },
        summary: {
          present,
          absent,
          late,
          total,
          attended,
          percentage,
          requiredPercentage: REQUIRED_ATTENDANCE,
          isBelowRequired:
            total > 0 && percentage < REQUIRED_ATTENDANCE,
        },
        subjects,
        recent,
        trend,
        monthlySummary: {
          present: currentMonthRecords.filter((record) => record.status === "PRESENT").length,
          late: currentMonthRecords.filter((record) => record.status === "LATE").length,
          absent: currentMonthRecords.filter((record) => record.status === "ABSENT").length,
          total: currentMonthRecords.length,
          attended: currentMonthAttended,
          percentage: currentMonthPercentage,
          requiredPercentage: REQUIRED_ATTENDANCE,
          isBelowRequired: currentMonthRecords.length > 0 && currentMonthPercentage < REQUIRED_ATTENDANCE,
        },
        monthlyTrend,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Student attendance API error:", error);

    return NextResponse.json(
      { message: "Failed to load student attendance." },
      { status: 500 }
    );
  }
}
