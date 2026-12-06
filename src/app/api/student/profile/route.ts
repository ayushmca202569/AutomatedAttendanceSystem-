import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { message: "Please log in to view your profile." },
        { status: 401 }
      );
    }

    if (user.role !== "STUDENT" || !user.student) {
      return NextResponse.json(
        { message: "This profile is available to student accounts only." },
        { status: 403 }
      );
    }

    return NextResponse.json(
      {
        student: {
          name: user.name,
          email: user.email,
          rollNo: user.student.rollNo,
          department: user.student.department,
          semester: user.student.semester,
          role: user.role,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Student profile API error:", error);

    return NextResponse.json(
      { message: "Unable to load student profile." },
      { status: 500 }
    );
  }
}