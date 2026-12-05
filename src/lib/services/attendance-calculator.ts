
import { AttendanceStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const ATTENDANCE_SHORTAGE_THRESHOLD = 75;

export type AttendanceHealth =
  | "GOOD"
  | "SHORTAGE"
  | "NO_RECORDS";

export interface AttendanceCalculation {
  totalClasses: number;
  attendedClasses: number;
  absentClasses: number;
  percentage: number | null;
  status: AttendanceHealth;
}

export interface SubjectAttendanceCalculation
  extends AttendanceCalculation {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
}

interface SubjectAccumulator {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  totalClasses: number;
  attendedClasses: number;
}

export interface StudentAttendanceSummary {
  studentId: string;
  overall: AttendanceCalculation;
  subjects: SubjectAttendanceCalculation[];
}

function isAttended(status: AttendanceStatus): boolean {
  return (
    status === AttendanceStatus.PRESENT ||
    status === AttendanceStatus.LATE
  );
}

function calculatePercentage(
  attendedClasses: number,
  totalClasses: number
): number | null {
  if (totalClasses === 0) {
    return null;
  }

  return Math.round(
    (attendedClasses / totalClasses) * 10000
  ) / 100;
}

function calculateHealth(
  attendedClasses: number,
  totalClasses: number
): AttendanceHealth {
  if (totalClasses === 0) {
    return "NO_RECORDS";
  }

  const percentage =
    (attendedClasses / totalClasses) * 100;

  return percentage < ATTENDANCE_SHORTAGE_THRESHOLD
    ? "SHORTAGE"
    : "GOOD";
}

function buildCalculation(
  attendedClasses: number,
  totalClasses: number
): AttendanceCalculation {
  return {
    totalClasses,
    attendedClasses,
    absentClasses: totalClasses - attendedClasses,
    percentage: calculatePercentage(
      attendedClasses,
      totalClasses
    ),
    status: calculateHealth(
      attendedClasses,
      totalClasses
    ),
  };
}

export async function getStudentAttendanceSummary(
  studentId: string
): Promise<StudentAttendanceSummary> {
  if (!studentId.trim()) {
    throw new Error("Student ID is required");
  }

  const records = await prisma.attendance.findMany({
    where: {
      studentId,
    },
    select: {
      status: true,
      subject: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
    },
  });

  let overallAttended = 0;

  const subjectMap = new Map<string, SubjectAccumulator>();

  for (const record of records) {
    const attended = isAttended(record.status);

    if (attended) {
      overallAttended++;
    }

    const subjectId = record.subject.id;

    if (!subjectMap.has(subjectId)) {
      subjectMap.set(subjectId, {
        subjectId,
        subjectCode: record.subject.code,
        subjectName: record.subject.name,
        totalClasses: 0,
        attendedClasses: 0,
      });
    }

    const subject = subjectMap.get(subjectId)!;

    subject.totalClasses++;

    if (attended) {
      subject.attendedClasses++;
    }
  }

  const overall = buildCalculation(
    overallAttended,
    records.length
  );

  const subjects: SubjectAttendanceCalculation[] =
    Array.from(subjectMap.values()).map((subject) => ({
      subjectId: subject.subjectId,
      subjectCode: subject.subjectCode,
      subjectName: subject.subjectName,
      ...buildCalculation(
        subject.attendedClasses,
        subject.totalClasses
      ),
    }));

  return {
    studentId,
    overall,
    subjects,
  };
}
