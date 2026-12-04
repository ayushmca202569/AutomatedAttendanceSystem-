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
  student: { name: string; rollNumber: string };
  summary: {
    present: number;
    absent: number;
    late: number;
    total: number;
    percentage: number;
  };
  subjects: SubjectAttendance[];
  recent: AttendanceRecord[];
  trend: { label: string; percentage: number }[];
  monthlyTrend: { label: string; percentage: number }[];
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
  summary: { present: 0, absent: 0, late: 0, total: 0, percentage: 0 },
  subjects: [],
  recent: [],
  trend: [],
  monthlyTrend: [],
  monthlySummary: {
    present: 0, late: 0, absent: 0, total: 0, attended: 0,
    percentage: 0, requiredPercentage: 75, isBelowRequired: false,
  },
};

function Icon({ name }: { name: "grid" | "chart" | "book" | "calendar" | "logout" | "clock" | "check" | "alert" }) {
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m7 14 4-4 4 3 6-7" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" /><path d="M4 5.5v16M8 7h8M8 11h8" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    alert: <><path d="M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></>,
  };

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function StatusBadge({ status }: { status: AttendanceStatus }) {
  const styles: Record<AttendanceStatus, string> = {
    PRESENT: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
    ABSENT: "bg-rose-50 text-rose-700 ring-rose-600/15",
    LATE: "bg-amber-50 text-amber-700 ring-amber-600/15",
    EXCUSED: "bg-sky-50 text-sky-700 ring-sky-600/15",
  };
  const dot: Record<AttendanceStatus, string> = {
    PRESENT: "bg-emerald-500", ABSENT: "bg-rose-500",
    LATE: "bg-amber-500", EXCUSED: "bg-sky-500",
  };

  return (
    <span className={"inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset " + styles[status]}>
      <span className={"h-1.5 w-1.5 rounded-full " + dot[status]} />
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}

function StatCard({
  label, value, helper, icon, tone,
}: {
  label: string; value: string | number; helper: string;
  icon: React.ReactNode; tone: "indigo" | "green" | "rose" | "slate";
}) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-600",
    green: "bg-emerald-50 text-emerald-600",
    rose: "bg-rose-50 text-rose-600",
    slate: "bg-slate-100 text-slate-600",
  };
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/40 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={"flex h-10 w-10 items-center justify-center rounded-xl " + tones[tone]}>{icon}</span>
      </div>
      <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{helper}</p>
    </article>
  );
}

function ProgressRing({ value }: { value: number }) {
  const safeValue = Math.max(0, Math.min(value, 100));
  const circumference = 2 * Math.PI * 43;
  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r="43" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="9" />
        <circle cx="50" cy="50" r="43" fill="none" stroke="currentColor" className="text-white" strokeWidth="9" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - safeValue / 100)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
        <span className="text-2xl font-bold">{value.toFixed(1)}%</span>
        <span className="text-[10px] uppercase tracking-widest text-indigo-100">Attendance</span>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const [data, setData] = useState<DashboardData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAttendance = useCallback(async () => {
    try {
      const response = await fetch("/api/student/attendance", { method: "GET", cache: "no-store" });
      if (!response.ok) {
        throw new Error(response.status === 401
          ? "Please log in again to view your attendance."
          : "Unable to load attendance records.");
      }
      const result: DashboardData = await response.json();
      setData(result);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAttendance();
    const interval = window.setInterval(loadAttendance, 20_000);
    return () => window.clearInterval(interval);
  }, [loadAttendance]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="rounded-2xl border border-slate-200 bg-white px-8 py-7 text-center shadow-sm">
          <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
          <p className="font-semibold text-slate-800">Preparing your dashboard</p>
          <p className="mt-1 text-sm text-slate-500">Fetching your latest attendance…</p>
        </div>
      </main>
    );
  }

  const percentage = data.summary.percentage;
  const monthly = data.monthlySummary;
  const isLowAttendance = data.summary.total > 0 && percentage < 75;
  const firstName = data.student.name.trim().split(/\s+/)[0] || "Student";
  const monthLabel = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(new Date());

  return (
    <main className="min-h-screen bg-[#f5f7fc] text-slate-800">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-64 shrink-0 flex-col bg-[#171b3b] px-5 py-7 text-white lg:flex">
          <Link href="/student" className="mb-12 flex items-center gap-3 px-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-400 to-violet-500 text-lg font-black shadow-lg shadow-indigo-950/30">A</span>
            <span><span className="block text-lg font-bold tracking-tight">AttendWise</span><span className="text-xs text-indigo-200">Student portal</span></span>
          </Link>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-indigo-300/70">Workspace</p>
          <nav className="space-y-2">
            <a href="#overview" className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-3 text-sm font-semibold text-white ring-1 ring-white/10"><Icon name="grid" /> Overview</a>
            <a href="#analytics" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-indigo-100/75 transition hover:bg-white/10 hover:text-white"><Icon name="chart" /> Attendance analytics</a>
            <a href="#subjects" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-indigo-100/75 transition hover:bg-white/10 hover:text-white"><Icon name="book" /> My subjects</a>
            <a href="#recent" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-indigo-100/75 transition hover:bg-white/10 hover:text-white"><Icon name="calendar" /> Recent activity</a>
          </nav>
          <div className="mt-auto rounded-2xl border border-white/10 bg-white/[.06] p-4">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-400/20 text-indigo-200"><Icon name="clock" /></div>
            <p className="text-sm font-semibold">Stay on track</p>
            <p className="mt-1 text-xs leading-5 text-indigo-100/65">Your attendance is refreshed automatically every 20 seconds.</p>
          </div>
          <Link href="/login" className="mt-5 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-indigo-100/75 transition hover:bg-white/10 hover:text-white"><Icon name="logout" /> Back to login</Link>
        </aside>

        <div className="min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
          <header id="overview" className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-indigo-600"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Student overview</div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Good to see you, {firstName} <span aria-hidden="true">✦</span></h1>
              <p className="mt-2 text-sm text-slate-500">Here’s how your attendance is looking today.</p>
            </div>
            <div className="flex items-center gap-3 self-start rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:self-auto">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">{firstName.slice(0, 1).toUpperCase()}</div>
              <div><p className="text-sm font-semibold text-slate-800">{data.student.name || "Student"}</p><p className="text-xs text-slate-500">Roll no. {data.student.rollNumber || "—"}</p></div>
            </div>
          </header>

          {error && (
            <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
              <span>{error}</span><button onClick={loadAttendance} className="font-semibold underline underline-offset-4">Try again</button>
            </div>
          )}

          {isLowAttendance && (
            <section role="alert" className="mb-6 flex items-start gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600"><Icon name="alert" /></span>
              <div><h2 className="font-bold text-rose-800">Your attendance needs attention</h2><p className="mt-1 text-sm leading-6 text-rose-700">You’re currently at {percentage.toFixed(1)}%, below the required 75%. Attend upcoming lectures regularly to improve your percentage.</p></div>
            </section>
          )}

          {data.summary.total === 0 && (
            <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">No attendance records are available yet. Your stats will appear here once attendance is recorded.</div>
          )}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Overall attendance" value={percentage.toFixed(1) + "%"} helper="Across all recorded classes" tone={isLowAttendance ? "rose" : "indigo"} icon={<Icon name="chart" />} />
            <StatCard label="Classes attended" value={data.summary.present} helper="Present attendance records" tone="green" icon={<Icon name="check" />} />
            <StatCard label="Classes absent" value={data.summary.absent} helper="Missed classes" tone="rose" icon={<Icon name="calendar" />} />
            <StatCard label="Total classes" value={data.summary.total} helper="All recorded sessions" tone="slate" icon={<Icon name="book" />} />
          </section>

          <section className="mt-6 overflow-hidden rounded-3xl bg-gradient-to-r from-[#3730a3] via-[#5145c7] to-[#7667e8] p-6 text-white shadow-xl shadow-indigo-200/60 sm:p-8">
            <div className="flex flex-col justify-between gap-7 md:flex-row md:items-center">
              <div className="max-w-xl">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-indigo-50"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> LIVE MONTHLY TRACKER</div>
                <p className="text-sm font-medium text-indigo-100">{monthLabel}</p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Your monthly progress</h2>
                <p className="mt-2 max-w-lg text-sm leading-6 text-indigo-100/85">Keep showing up and stay consistent. Your monthly attendance is measured against the 75% requirement.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <div className="rounded-xl bg-white/10 px-4 py-3"><p className="text-xs text-indigo-100">Attended</p><p className="mt-1 text-xl font-bold">{monthly.attended}</p></div>
                  <div className="rounded-xl bg-white/10 px-4 py-3"><p className="text-xs text-indigo-100">Absent</p><p className="mt-1 text-xl font-bold">{monthly.absent}</p></div>
                  <div className="rounded-xl bg-white/10 px-4 py-3"><p className="text-xs text-indigo-100">Total classes</p><p className="mt-1 text-xl font-bold">{monthly.total}</p></div>
                </div>
              </div>
              <div className="flex flex-col items-center gap-3 self-center md:mr-8">
                <ProgressRing value={monthly.percentage} />
                <span className={"rounded-full px-4 py-2 text-xs font-bold " + (monthly.isBelowRequired ? "bg-rose-400/20 text-rose-100" : "bg-emerald-300/20 text-emerald-100")}>{monthly.isBelowRequired ? "Below 75% requirement" : "On track · 75% required"}</span>
              </div>
            </div>
            {monthly.isBelowRequired && <p className="mt-5 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-indigo-50">You are below the required attendance for this month. Try not to miss your upcoming classes.</p>}
          </section>

          <section id="analytics" className="mt-8">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-xl font-bold text-slate-900">Attendance analytics</h2><p className="mt-1 text-sm text-slate-500">Track your progress over time.</p></div><span className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-500 ring-1 ring-slate-200">Live · 20 sec refresh</span></div>
            <div className="grid gap-5 xl:grid-cols-2">
              <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-4"><h3 className="font-bold text-slate-900">Weekly attendance trend</h3><p className="mt-1 text-xs text-slate-500">Your recent attendance pattern</p></div><AttendanceChart data={data.trend} /></article>
              <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-4"><h3 className="font-bold text-slate-900">Monthly attendance trend</h3><p className="mt-1 text-xs text-slate-500">Month-by-month performance</p></div><AttendanceChart data={data.monthlyTrend} /></article>
            </div>
          </section>

          <section id="subjects" className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-6"><h2 className="text-xl font-bold text-slate-900">Subject-wise attendance</h2><p className="mt-1 text-sm text-slate-500">See which subjects need a little more attention.</p></div>
            {data.subjects.length === 0 ? <p className="py-6 text-center text-sm text-slate-400">No subject records found.</p> : (
              <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
                {data.subjects.map((subject) => {
                  const low = subject.percentage < 75;
                  return (
                    <div key={subject.subjectId}>
                      <div className="mb-2 flex items-center justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{subject.subjectName}</p><p className="mt-0.5 text-xs text-slate-400">{subject.present} of {subject.total} classes attended</p></div><span className={"shrink-0 text-sm font-bold " + (low ? "text-rose-600" : "text-emerald-600")}>{subject.percentage.toFixed(1)}%</span></div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className={"h-full rounded-full transition-all " + (low ? "bg-rose-500" : "bg-emerald-500")} style={{ width: Math.min(Math.max(subject.percentage, 0), 100) + "%" }} /></div>
                      {low && <p className="mt-2 text-xs font-medium text-rose-600">Below the 75% attendance requirement</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section id="recent" className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-5 sm:px-6"><div><h2 className="text-xl font-bold text-slate-900">Recent attendance</h2><p className="mt-1 text-sm text-slate-500">Your latest recorded class activity.</p></div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{data.recent.length} records</span></div>
            {data.recent.length === 0 ? <p className="px-6 py-10 text-center text-sm text-slate-400">No recent attendance records.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400"><tr><th className="px-6 py-4 font-semibold">Date</th><th className="px-6 py-4 font-semibold">Subject</th><th className="px-6 py-4 font-semibold">Status</th></tr></thead>
                  <tbody>{data.recent.map((record) => (
                    <tr key={record.id} className="border-t border-slate-100 transition hover:bg-slate-50/80"><td className="whitespace-nowrap px-6 py-4 font-medium text-slate-600">{new Date(record.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</td><td className="px-6 py-4 font-semibold text-slate-800">{record.subjectName}</td><td className="px-6 py-4"><StatusBadge status={record.status} /></td></tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>

          <footer className="flex flex-col justify-between gap-2 py-8 text-xs text-slate-400 sm:flex-row"><p>© {new Date().getFullYear()} AttendWise · Student portal</p><p>Attendance data refreshes automatically every 20 seconds.</p></footer>
        </div>
      </div>
    </main>
  );
}
