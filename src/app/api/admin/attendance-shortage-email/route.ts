
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const THRESHOLD = 75;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}

export async function POST(request: Request) {
  try {
    // 1. Verify admin session.
    const admin = await getSession();

    if (!admin) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    if (admin.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Only admins can send attendance warning emails." },
        { status: 403 }
      );
    }

    // 2. Validate student ID.
    const body = await request.json().catch(() => null);
    const studentId = body?.studentId;

    if (typeof studentId !== "string" || !studentId.trim()) {
      return NextResponse.json(
        { message: "Valid student ID is required." },
        { status: 400 }
      );
    }

    // 3. Fetch student and attendance from database.
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        rollNo: true,
        semester: true,
        department: true,
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        attendance: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!student) {
      return NextResponse.json(
        { message: "Student not found." },
        { status: 404 }
      );
    }

    if (!student.user.email) {
      return NextResponse.json(
        { message: "Student does not have a registered email." },
        { status: 400 }
      );
    }

    // 4. Calculate actual attendance.
    const totalClasses = student.attendance.length;

    if (totalClasses === 0) {
      return NextResponse.json(
        { message: "No attendance records are available." },
        { status: 400 }
      );
    }

    const attendedClasses = student.attendance.filter(
      (record) =>
        record.status === "PRESENT" ||
        record.status === "LATE"
    ).length;

    const percentage = (attendedClasses / totalClasses) * 100;
    const formattedPercentage = percentage.toFixed(2);

    if (percentage >= THRESHOLD) {
      return NextResponse.json(
        {
          message: "This student does not have an attendance shortage.",
          percentage: Number(formattedPercentage),
        },
        { status: 400 }
      );
    }

    // 5. Validate Gmail configuration.
    const gmailUser = process.env.GMAIL_USER;
    const gmailPassword = process.env.GMAIL_APP_PASSWORD;

    if (!gmailUser || !gmailPassword) {
      return NextResponse.json(
        { message: "Gmail SMTP is not configured." },
        { status: 500 }
      );
    }

    // 6. Configure Gmail SMTP.
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: gmailPassword.replace(/\s/g, ""),
      },
    });

    const safeName = escapeHtml(student.user.name);
    const safeRollNo = escapeHtml(student.rollNo);

    // 7. Send attendance warning email.
    const info = await transporter.sendMail({
      from: `"AttendWise Administration" <${gmailUser}>`,
      to: student.user.email,
      subject: "Attendance Shortage Warning - AttendWise",
      text: `
Hello ${student.user.name},

Your current attendance is below the required minimum of ${THRESHOLD}%.

Attendance Details:
Roll Number: ${student.rollNo}
Attendance: ${formattedPercentage}%
Classes Attended: ${attendedClasses}
Total Classes Recorded: ${totalClasses}

Please attend upcoming classes regularly and contact your faculty or administration if you need assistance.

Regards,
AttendWise Administration
      `,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; color: #222;">
          <h2>Attendance Shortage Warning</h2>

          <p>Hello ${safeName},</p>

          <p>
            Your current attendance is below the required
            minimum attendance percentage of ${THRESHOLD}%.
          </p>

          <div style="background: #fff3f3; padding: 16px; border-radius: 8px;">
            <p><strong>Roll Number:</strong> ${safeRollNo}</p>
            <p><strong>Attendance:</strong> ${formattedPercentage}%</p>
            <p><strong>Classes Attended:</strong> ${attendedClasses}</p>
            <p><strong>Total Classes Recorded:</strong> ${totalClasses}</p>
          </div>

          <p>
            Please attend upcoming classes regularly and contact
            your faculty or administration if you need assistance.
          </p>

          <p>Regards,<br />AttendWise Administration</p>
        </div>
      `,
    });

    console.log("Attendance warning email sent:", info.messageId);

    // 8. Create a separate in-app notification.
    try {
      await prisma.notification.create({
        data: {
          studentId: student.id,
          type: "ATTENDANCE_SHORTAGE",
          title: "Attendance Shortage Warning",
          message: `Your current attendance is ${formattedPercentage}%, which is below the required ${THRESHOLD}%. You have attended ${attendedClasses} out of ${totalClasses} recorded classes. Please attend upcoming lectures regularly.`,
        },
      });

      console.log(
        `In-app attendance notification created for student: ${student.id}`
      );

      return NextResponse.json({
        success: true,
        emailSent: true,
        notificationSaved: true,
        message: `Attendance warning email sent to ${student.user.email} and an in-app notification was created.`,
        percentage: Number(formattedPercentage),
      });
    } catch (notificationError) {
      // Email was already sent, so don't report the entire operation as failed.
      console.error(
        "Email sent, but notification creation failed:",
        notificationError
      );

      return NextResponse.json({
        success: true,
        emailSent: true,
        notificationSaved: false,
        message: "Email sent successfully, but the in-app notification could not be saved.",
        percentage: Number(formattedPercentage),
      });
    }
  } catch (error) {
    console.error("Attendance shortage email error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to send the email. Please check Gmail configuration and try again.",
      },
      { status: 500 }
    );
  }
}
