import { prisma } from "@/lib/prisma";

const REQUIRED_ATTENDANCE = 75;
const TIME_ZONE = "Asia/Kolkata";

function getCurrentAcademicMonth() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "numeric",
  }).formatToParts(new Date());

  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);

  // Attendance dates are stored as UTC midnight calendar dates.
  return {
    year,
    month,
    start: new Date(Date.UTC(year, month - 1, 1)),
    end: new Date(Date.UTC(year, month, 1)),
  };
}

function isUniqueConstraintError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

/**
 * Sends one email the first time a student's current-month attendance
 * falls below 75%. A unique student/year/month row prevents repeat alerts.
 */
export async function sendMonthlyAttendanceAlert(studentId: string) {
  const period = getCurrentAcademicMonth();

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      user: { select: { name: true, email: true } },
    },
  });

  if (!student) return;

  const [total, attended] = await Promise.all([
    prisma.attendance.count({
      where: {
        studentId,
        date: { gte: period.start, lt: period.end },
      },
    }),
    prisma.attendance.count({
      where: {
        studentId,
        date: { gte: period.start, lt: period.end },
        status: { in: ["PRESENT", "LATE"] },
      },
    }),
  ]);

  if (total === 0) return;

  const percentage = Number(((attended / total) * 100).toFixed(2));
  if (percentage >= REQUIRED_ATTENDANCE) return;

  let shouldSend = false;

  try {
    await prisma.monthlyAttendanceAlert.create({
      data: {
        studentId,
        year: period.year,
        month: period.month,
        percentage,
        status: "PENDING",
      },
    });
    shouldSend = true;
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;

    const existing = await prisma.monthlyAttendanceAlert.findUnique({
      where: {
        studentId_year_month: {
          studentId,
          year: period.year,
          month: period.month,
        },
      },
      select: { status: true },
    });

    // Retry a previously failed delivery, but never resend a successful one.
    if (existing?.status === "FAILED") {
      const retry = await prisma.monthlyAttendanceAlert.updateMany({
        where: {
          studentId,
          year: period.year,
          month: period.month,
          status: "FAILED",
        },
        data: { status: "PENDING", percentage },
      });
      shouldSend = retry.count === 1;
    }
  }

  if (!shouldSend) return;

  try {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;

    if (!apiKey || !from) {
      throw new Error("RESEND_API_KEY and EMAIL_FROM must be configured to send attendance alerts.");
    }

    const monthLabel = new Intl.DateTimeFormat("en-IN", {
      month: "long",
      year: "numeric",
      timeZone: TIME_ZONE,
    }).format(new Date(Date.UTC(period.year, period.month - 1, 1)));

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [student.user.email],
        subject: `Attendance warning: ${percentage}% for ${monthLabel}`,
        text: [
          `Hello ${student.user.name},`,
          "",
          `Your attendance for ${monthLabel} has fallen to ${percentage}%.`,
          `You have attended ${attended} out of ${total} recorded classes.`,
          `The required attendance is ${REQUIRED_ATTENDANCE}%.`,
          "",
          "Please attend upcoming classes regularly and contact your faculty if you believe any record is incorrect.",
        ].join("\n"),
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Email provider returned ${response.status}: ${details}`);
    }

    await prisma.monthlyAttendanceAlert.update({
      where: {
        studentId_year_month: {
          studentId,
          year: period.year,
          month: period.month,
        },
      },
      data: { status: "SENT", sentAt: new Date(), percentage },
    });
  } catch (error) {
    await prisma.monthlyAttendanceAlert.update({
      where: {
        studentId_year_month: {
          studentId,
          year: period.year,
          month: period.month,
        },
      },
      data: { status: "FAILED", percentage },
    });
    throw error;
  }
}
