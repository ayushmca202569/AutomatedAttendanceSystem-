
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    if (session.role !== "STUDENT" || !session.student?.id) {
      return NextResponse.json(
        { message: "Only students can access notifications." },
        { status: 403 }
      );
    }

    const studentId = session.student.id;

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { studentId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.notification.count({
        where: {
          studentId,
          isRead: false,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error("Fetch student notifications error:", error);

    return NextResponse.json(
      { message: "Unable to fetch notifications." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    if (session.role !== "STUDENT" || !session.student?.id) {
      return NextResponse.json(
        { message: "Only students can update notifications." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const notificationId = body?.notificationId;

    if (
      typeof notificationId !== "string" ||
      !notificationId.trim()
    ) {
      return NextResponse.json(
        { message: "Valid notification ID is required." },
        { status: 400 }
      );
    }

    const result = await prisma.notification.updateMany({
      where: {
        id: notificationId,
        studentId: session.student.id,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    if (result.count === 0) {
      return NextResponse.json(
        { message: "Notification not found or already read." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Notification marked as read.",
    });
  } catch (error) {
    console.error("Update student notification error:", error);

    return NextResponse.json(
      { message: "Unable to update notification." },
      { status: 500 }
    );
  }
}
