CREATE TYPE "MonthlyAttendanceAlertStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

CREATE TABLE "MonthlyAttendanceAlert" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "percentage" DOUBLE PRECISION NOT NULL,
    "status" "MonthlyAttendanceAlertStatus" NOT NULL DEFAULT 'PENDING',
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyAttendanceAlert_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MonthlyAttendanceAlert_studentId_year_month_key"
ON "MonthlyAttendanceAlert"("studentId", "year", "month");

CREATE INDEX "MonthlyAttendanceAlert_status_updatedAt_idx"
ON "MonthlyAttendanceAlert"("status", "updatedAt");

ALTER TABLE "MonthlyAttendanceAlert"
ADD CONSTRAINT "MonthlyAttendanceAlert_studentId_fkey"
FOREIGN KEY ("studentId") REFERENCES "Student"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
