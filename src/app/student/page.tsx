
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AttendanceChart from "@/components/student/AttendanceChart";

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

type SubjectAttendance = {
  subjectId: string;
  subjectName: string;
  present: number;
  total: number;
  percentage: number;
};

type AttendanceRecord = {
  id: string;
  date: string;
  subjectName: string;
  status: AttendanceStatus;
};

type DashboardData = {
  student: {
    name: string;
    rollNumber: string;
  };
  summary: {
    present: number;
    absent: number;
    late: number;
    total: number;
    percentage: number;
  };
  subjects: SubjectAttendance[];
  recent: AttendanceRecord[];
  trend: {
    label: string;
    percentage: number;
  }[];
  monthlyTrend: {
    label: string;
    percentage: number;
  }[];
  monthlySummary: {
    present: number;
    late: number;
    absent: number;
    total: number;
    attended: number;
    percentage: number;
    requiredPercentage: number;
    isBelowRequired: boolean;
  };
};

const EMPTY_DATA: DashboardData = {
  student: { name: "", rollNumber: "" },
  summary: {
    present: 0,
    absent: 0,
    late: 0,
    total: 0,
    percentage: 0,
  },
  subjects: [],
  recent: [],
  trend: [],
  monthlyTrend: [],
  monthlySummary: {
    present: 0,
    late: 0,
    absent: 0,
    total: 0,
    attended: 0,
    percentage: 0,
    requiredPercentage: 75,
    isBelowRequired: false,
  },
};

function StatusBadge({ status }: { status: AttendanceStatus }) {
  const styles: Record<AttendanceStatus, string> = {
    PRESENT: "bg-green-500/15 text-green-400",
    ABSENT: "bg-red-500/15 text-red-400",
    LATE: "bg-yellow-500/15 text-yellow-400",
    EXCUSED: "bg-blue-500/15 text-blue-400",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

export default function StudentDashboard() {
  const [data, setData] = useState<DashboardData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAttendance = useCallback(async () => {
    try {
      const response = await fetch("/api/student/attendance", {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(
          response.status === 401
            ? "Please log in again to view your attendance."
            : "Unable to load attendance records."
        );
      }

      const result: DashboardData = await response.json();

      setData(result);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAttendance();

    // Refresh attendance every 20 seconds.
    const interval = window.setInterval(loadAttendance, 20_000);

    return () => window.clearInterval(interval);
  }, [loadAttendance]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#0b0d14] p-8 text-white">
        Loading your attendance...
      </main>
    );
  }

  const percentage = data.summary.percentage;
  const isLowAttendance =
    data.summary.total > 0 && percentage < 75;

  return (
    <main className="min-h-screen bg-[#0b0d14] px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Back to Login Button */}
        <div>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-white transition duration-200 hover:border-slate-500 hover:bg-slate-800"
          >
            <span className="text-lg">←</span>
            Back to Login
          </Link>
        </div>

        {/* Student Header */}
        <header>
          <h1 className="text-3xl font-bold">
            Welcome, {data.student.name || "Student"}
          </h1>

          <p className="mt-2 text-slate-400">
            Roll no. {data.student.rollNumber || "—"}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Attendance refreshes automatically every 20 seconds.
          </p>
        </header>

        {/* Error Message */}
        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
            {error}

            <button
              onClick={loadAttendance}
              className="ml-3 underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Low Attendance Warning */}
        {isLowAttendance && (
          <section
            role="alert"
            className="rounded-xl border border-red-500/40 bg-red-500/10 p-5"
          >
            <h2 className="font-bold text-red-400">
              Low attendance warning
            </h2>

            <p className="mt-2 text-sm text-red-200">
              Your attendance is {percentage.toFixed(1)}%, below the
              required 75%. Please attend upcoming lectures regularly.
            </p>
          </section>
        )}

        {/* No Attendance */}
        {data.summary.total === 0 && (
          <div className="rounded-xl border border-slate-700 bg-slate-900 p-5 text-slate-300">
            No attendance records are available yet.
          </div>
        )}

        {/* Attendance Summary */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Overall attendance"
            value={`${percentage.toFixed(1)}%`}
            color={isLowAttendance ? "text-red-400" : "text-green-400"}
          />

          <StatCard
            label="Classes attended"
            value={data.summary.present}
            color="text-green-400"
          />

          <StatCard
            label="Classes absent"
            value={data.summary.absent}
            color="text-red-400"
          />

          <StatCard
            label="Total classes"
            value={data.summary.total}
            color="text-white"
          />
        </section>

        {/* Live current-month tracker */}
        <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Current month tracker</h2>
              <p className="mt-1 text-sm text-slate-400">
                Live month-to-date attendance · refreshes every 20 seconds
              </p>
            </div>
            <span className={`rounded-lg px-3 py-2 text-lg font-bold ${data.monthlySummary.isBelowRequired ? "bg-red-500/15 text-red-400" : "bg-green-500/15 text-green-400"}`}>
              {data.monthlySummary.percentage.toFixed(1)}%
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <div className="rounded-lg bg-slate-800/70 p-3">
              <p className="text-xs text-slate-400">Attended</p>
              <p className="mt-1 text-xl font-semibold text-green-400">{data.monthlySummary.attended}</p>
            </div>
            <div className="rounded-lg bg-slate-800/70 p-3">
              <p className="text-xs text-slate-400">Absent</p>
              <p className="mt-1 text-xl font-semibold text-red-400">{data.monthlySummary.absent}</p>
            </div>
            <div className="rounded-lg bg-slate-800/70 p-3">
              <p className="text-xs text-slate-400">Total classes</p>
              <p className="mt-1 text-xl font-semibold">{data.monthlySummary.total}</p>
            </div>
            <div className="rounded-lg bg-slate-800/70 p-3">
              <p className="text-xs text-slate-400">Required</p>
              <p className="mt-1 text-xl font-semibold">75%</p>
            </div>
          </div>
          {data.monthlySummary.isBelowRequired && (
            <p className="mt-3 text-sm text-red-300">
              Your current-month attendance is below the required 75%.
            </p>
          )}
        </section>

        {/* Weekly and monthly attendance graphs */}
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
            <h2 className="mb-5 text-xl font-bold">Weekly attendance trend</h2>
            <AttendanceChart data={data.trend} />
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
            <h2 className="mb-5 text-xl font-bold">Monthly attendance trend</h2>
            <AttendanceChart data={data.monthlyTrend} />
          </div>
        </section>

        {/* Subject-wise Attendance */}
        <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <h2 className="mb-5 text-xl font-bold">
            Subject-wise attendance
          </h2>

          {data.subjects.length === 0 ? (
            <p className="text-slate-400">
              No subject records found.
            </p>
          ) : (
            <div className="space-y-5">
              {data.subjects.map((subject) => {
                const low = subject.percentage < 75;

                return (
                  <div key={subject.subjectId}>
                    <div className="mb-2 flex flex-wrap justify-between gap-2">
                      <span className="font-medium">
                        {subject.subjectName}
                      </span>

                      <span
                        className={
                          low ? "text-red-400" : "text-green-400"
                        }
                      >
                        {subject.percentage.toFixed(1)}%
                        {" "}({subject.present}/{subject.total})
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-700">
                      <div
                        className={`h-full rounded-full ${
                          low ? "bg-red-500" : "bg-green-500"
                        }`}
                        style={{
                          width: `${Math.min(subject.percentage, 100)}%`,
                        }}
                      />
                    </div>

                    {low && (
                      <p className="mt-1 text-xs text-red-400">
                        Below 75% attendance requirement
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Attendance */}
        <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <h2 className="mb-5 text-xl font-bold">
            Recent attendance
          </h2>

          {data.recent.length === 0 ? (
            <p className="text-slate-400">
              No recent attendance records.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] text-left text-sm">
                <thead className="border-b border-slate-700 text-slate-400">
                  <tr>
                    <th className="px-3 py-3">Date</th>
                    <th className="px-3 py-3">Subject</th>
                    <th className="px-3 py-3">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {data.recent.map((record) => (
                    <tr
                      key={record.id}
                      className="border-b border-slate-800"
                    >
                      <td className="px-3 py-3">
                        {new Date(record.date).toLocaleDateString()}
                      </td>

                      <td className="px-3 py-3">
                        {record.subjectName}
                      </td>

                      <td className="px-3 py-3">
                        <StatusBadge status={record.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
