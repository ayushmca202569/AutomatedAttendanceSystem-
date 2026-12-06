
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AttendanceChart from "@/components/student/AttendanceChart";
import styles from "../StudentDashboard.module.css";

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE";

type AttendanceRecord = {
  id: string;
  date: string;
  subjectName: string;
  subjectCode?: string | null;
  status: AttendanceStatus;
};

type AttendanceSummary = {
  present: number;
  absent: number;
  late: number;
  total: number;
  attended: number;
  percentage: number;
  requiredPercentage: number;
  isBelowRequired: boolean;
};

type SubjectAttendance = {
  subjectId: string;
  subjectName: string;
  subjectCode?: string | null;
  present: number;
  late?: number;
  absent: number;
  total: number;
  percentage: number;
};

type TrendRecord = {
  label: string;
  percentage: number;
};

type AttendanceData = {
  student?: {
    name?: string;
    rollNo?: string;
    semester?: number | string;
    department?: string;
  };
  summary: AttendanceSummary;
  monthlySummary?: AttendanceSummary;
  subjects: SubjectAttendance[];
  recent: AttendanceRecord[];
  trend: TrendRecord[];
  monthlyTrend: TrendRecord[];
};

const EMPTY_SUMMARY: AttendanceSummary = {
  present: 0,
  absent: 0,
  late: 0,
  total: 0,
  attended: 0,
  percentage: 0,
  requiredPercentage: 75,
  isBelowRequired: false,
};

function formatDate(date: string) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getStatusClass(status: AttendanceStatus) {
  switch (status) {
    case "PRESENT":
      return `${styles.statusBadge} ${styles.present}`;

    case "ABSENT":
      return `${styles.statusBadge} ${styles.absent}`;

    case "LATE":
      return `${styles.statusBadge} ${styles.late}`;

    default:
      return styles.statusBadge;
  }
}

function getPercentage(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

function StatCard({
  title,
  value,
  subtitle,
  variant,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  variant: "attendance" | "present" | "absent" | "total";
}) {
  const iconMap = {
    attendance: "%",
    present: "✓",
    absent: "✕",
    total: "#",
  };

  const classMap = {
    attendance: styles.attendance,
    present: styles.present,
    absent: styles.absent,
    total: styles.total,
  };

  return (
    <div className={styles.statCard}>
      <div className={`${styles.statIcon} ${classMap[variant]}`}>
        {iconMap[variant]}
      </div>

      <div className={styles.statContent}>
        <p className={styles.statLabel}>{title}</p>
        <h3 className={styles.statValue}>{value}</h3>
        <p className={styles.statSubtitle}>{subtitle}</p>
      </div>
    </div>
  );
}

export default function StudentAttendancePage() {
  const router = useRouter();

  const [data, setData] = useState<AttendanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAttendance = useCallback(async () => {
    try {
      setError("");

      const response = await fetch("/api/student/attendance", {
        method: "GET",
        cache: "no-store",
        credentials: "include",
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        setError("You do not have permission to view this attendance.");
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to fetch attendance information.");
      }

      const result = await response.json();

      setData({
        student: result.student ?? {},
        summary: result.summary ?? EMPTY_SUMMARY,
        monthlySummary: result.monthlySummary ?? EMPTY_SUMMARY,
        subjects: Array.isArray(result.subjects) ? result.subjects : [],
        recent: Array.isArray(result.recent) ? result.recent : [],
        trend: Array.isArray(result.trend) ? result.trend : [],
        monthlyTrend: Array.isArray(result.monthlyTrend)
          ? result.monthlyTrend
          : [],
      });
    } catch (err) {
      console.error("Student attendance error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading attendance."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  if (loading) {
    return (
      <div className={styles.loadingScreen}>
        <div className={styles.loader} />
        <p>Loading attendance...</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className={styles.loadingScreen}>
        <div className={styles.errorBanner}>{error}</div>
        <button onClick={() => fetchAttendance()}>Try again</button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={styles.loadingScreen}>
        <p>No attendance information available.</p>
      </div>
    );
  }

  const summary = data.summary;
  const monthly = data.monthlySummary ?? EMPTY_SUMMARY;

  const hasAttendance = summary.total > 0;
  const hasMonthlyAttendance = monthly.total > 0;

  const attendancePercentage = getPercentage(summary.percentage);
  const monthlyPercentage = getPercentage(monthly.percentage);

  const isBelowRequired =
    hasAttendance &&
    attendancePercentage < summary.requiredPercentage;

  return (
    <div className={styles.dashboard}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <div className={styles.brandLogo}>A</div>
          <h2>AttendWise</h2>
        </div>

        <nav className={styles.sideNavigation}>
          <p className={styles.navCaption}>STUDENT MENU</p>

          <Link href="/student" className={styles.navItem}>
            <span>⌂</span>
            Dashboard
          </Link>

          <Link
            href="/student/attendance"
            className={`${styles.navItem} ${styles.activeNav}`}
          >
            <span>▤</span>
            Attendance
          </Link>

          <Link href="/subjects" className={styles.navItem}>
            <span>▦</span>
            Subjects
          </Link>

          <Link href="/analytics" className={styles.navItem}>
            <span>▥</span>
            Analytics
          </Link>

          <Link href="/notifications" className={styles.navItem}>
            <span>♧</span>
            Notifications
          </Link>

          <Link href="/profile" className={styles.navItem}>
            <span>◉</span>
            Profile
          </Link>
        </nav>

        <div className={styles.sidebarTip}>
          <div className={styles.tipIcon}>!</div>
          <p>Maintain at least 75% attendance to stay on track.</p>
        </div>
      </aside>

      {/* Main content */}
      <main className={styles.mainContent}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <h2>My Attendance</h2>
            <p>Track your attendance and subject-wise performance.</p>
          </div>

          <div className={styles.profileArea}>
            <div className={styles.avatar}>
              {(data.student?.name || "S").charAt(0).toUpperCase()}
            </div>

            <div className={styles.profileText}>
              <strong>{data.student?.name || "Student"}</strong>
              <span>{data.student?.rollNo || "Student Account"}</span>
            </div>

            <button
              className={styles.topLogoutButton}
              onClick={() => router.push("/login")}
              type="button"
            >
              Logout
            </button>
          </div>
        </header>

        <div className={styles.pageContent}>
          {error && (
            <div className={styles.errorBanner}>
              {error}
            </div>
          )}

          {/* Welcome section */}
          <section className={styles.welcomeBanner}>
            <div className={styles.welcomeEmoji}>▤</div>

            <div className={styles.welcomeText}>
              <h1>Attendance Overview</h1>
              <p>
                Here is your attendance performance across all recorded
                classes.
              </p>

              {data.student?.rollNo && (
                <span className={styles.rollNumber}>
                  Roll Number: {data.student.rollNo}
                </span>
              )}
            </div>
          </section>

          {/* Shortage warning */}
          {isBelowRequired && (
            <section className={styles.warningBanner}>
              <div className={styles.warningIcon}>!</div>
              <div>
                <strong>Attendance shortage warning</strong>
                <p>
                  Your attendance is {attendancePercentage.toFixed(1)}%.
                  You need to maintain at least{" "}
                  {summary.requiredPercentage}% attendance.
                </p>
              </div>
            </section>
          )}

          {/* Overall statistics */}
          <section className={styles.statsGrid}>
            <StatCard
              title="Overall Attendance"
              value={
                hasAttendance
                  ? `${attendancePercentage.toFixed(1)}%`
                  : "—"
              }
              subtitle={
                hasAttendance
                  ? `Required: ${summary.requiredPercentage}%`
                  : "No attendance data"
              }
              variant="attendance"
            />

            <StatCard
              title="Present"
              value={summary.present}
              subtitle="Classes attended"
              variant="present"
            />

            <StatCard
              title="Absent"
              value={summary.absent}
              subtitle="Classes missed"
              variant="absent"
            />

            <StatCard
              title="Total Classes"
              value={summary.total}
              subtitle="Recorded classes"
              variant="total"
            />
          </section>

          {/* Overall attendance progress */}
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <h3 className={styles.sectionTitle}>
                Overall Attendance Progress
              </h3>

              <span className={styles.panelPill}>
                Required: {summary.requiredPercentage}%
              </span>
            </div>

            {!hasAttendance ? (
              <div className={styles.emptyState}>
                No attendance records available yet.
              </div>
            ) : (
              <>
                <div className={styles.progressHeader}>
                  <span>Your attendance</span>
                  <strong>{attendancePercentage.toFixed(1)}%</strong>
                </div>

                <div className={styles.progressTrack}>
                  <div
                    className={`${styles.progressFill} ${
                      isBelowRequired ? styles.warningFill : ""
                    }`}
                    style={{ width: `${attendancePercentage}%` }}
                  />
                  <div
                    className={styles.progressMarker}
                    style={{
                      left: `${summary.requiredPercentage}%`,
                    }}
                    title={`${summary.requiredPercentage}% required`}
                  />
                </div>

                <div className={styles.monthlyStats}>
                  <span>
                    Attended: {summary.present + summary.late}
                  </span>
                  <span>Absent: {summary.absent}</span>
                  <span>
                    Required: {summary.requiredPercentage}%
                  </span>
                </div>

                <p
                  className={
                    isBelowRequired
                      ? styles.textWarning
                      : styles.textGood
                  }
                >
                  {isBelowRequired
                    ? "Your attendance is below the required percentage."
                    : "Your attendance is meeting the required percentage."}
                </p>
              </>
            )}
          </section>

          {/* Attendance charts */}
          <section className={styles.chartGrid}>
            <div className={styles.panel}>
              <div className={styles.panelHeader}>
                <h3 className={styles.sectionTitle}>
                  Weekly Attendance Trend
                </h3>
              </div>

              {data.trend.length > 0 ? (
                <AttendanceChart data={data.trend} />
              ) : (
                <div className={styles.emptyState}>
                  No weekly attendance data available.
                </div>
              )}
            </div>

            <div className={`${styles.panel} ${styles.monthlyPanel}`}>
              <div className={styles.panelHeader}>
                <h3 className={styles.sectionTitle}>
                  Monthly Attendance Trend
                </h3>
              </div>

              {data.monthlyTrend.length > 0 ? (
                <AttendanceChart data={data.monthlyTrend} />
              ) : (
                <div className={styles.emptyState}>
                  No monthly attendance data available.
                </div>
              )}
            </div>
          </section>

          {/* Monthly summary */}
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <h3 className={styles.sectionTitle}>
                Current Month Summary
              </h3>

              <span className={styles.panelPill}>
                {new Date().toLocaleDateString("en-IN", {
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </div>

            {!hasMonthlyAttendance ? (
              <div className={styles.emptyState}>
                No attendance records for this month.
              </div>
            ) : (
              <>
                <div className={styles.progressHeader}>
                  <span>Monthly attendance</span>
                  <strong>{monthlyPercentage.toFixed(1)}%</strong>
                </div>

                <div className={styles.progressTrack}>
                  <div
                    className={`${styles.progressFill} ${
                      monthlyPercentage < monthly.requiredPercentage
                        ? styles.warningFill
                        : ""
                    }`}
                    style={{ width: `${monthlyPercentage}%` }}
                  />
                </div>

                <div className={styles.monthlyStats}>
                  <span>Present: {monthly.present}</span>
                  <span>Late: {monthly.late}</span>
                  <span>Absent: {monthly.absent}</span>
                  <span>Total: {monthly.total}</span>
                </div>
              </>
            )}
          </section>

          {/* Subject-wise attendance */}
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <h3 className={styles.sectionTitle}>
                Subject-wise Attendance
              </h3>
            </div>

            {data.subjects.length === 0 ? (
              <div className={styles.emptyState}>
                No subject-wise attendance records available.
              </div>
            ) : (
              <div className={styles.subjectGrid}>
                {data.subjects.map((subject) => {
                  const percentage = getPercentage(subject.percentage);
                  const belowRequired =
                    subject.total > 0 &&
                    percentage < summary.requiredPercentage;

                  return (
                    <div
                      className={styles.subjectCard}
                      key={subject.subjectId}
                    >
                      <div className={styles.subjectName}>
                        <div>
                          <h4>{subject.subjectName}</h4>
                          <span>{subject.subjectCode || "—"}</span>
                        </div>

                        <strong
                          className={
                            belowRequired
                              ? styles.subjectWarning
                              : styles.subjectGood
                          }
                        >
                          {percentage.toFixed(1)}%
                        </strong>
                      </div>

                      <div className={styles.subjectProgress}>
                        <div
                          className={`${styles.progressFill} ${
                            belowRequired ? styles.warningFill : ""
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>

                      <div className={styles.monthlyStats}>
                        <span>
                          Present: {subject.present}
                        </span>
                        <span>
                          Late: {subject.late ?? 0}
                        </span>
                        <span>
                          Absent: {subject.absent}
                        </span>
                        <span>
                          Total: {subject.total}
                        </span>
                      </div>

                      {belowRequired && (
                        <p className={styles.textWarning}>
                          Below required attendance
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent attendance */}
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <h3 className={styles.sectionTitle}>
                Recent Attendance
              </h3>

              <span className={styles.panelPill}>
                Latest 10 records
              </span>
            </div>

            {data.recent.length === 0 ? (
              <div className={styles.emptyState}>
                No attendance records available.
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.attendanceTable}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Subject</th>
                      <th>Subject Code</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.recent.map((record) => (
                      <tr key={record.id}>
                        <td>{formatDate(record.date)}</td>

                        <td>
                          {record.subjectName || "Unknown Subject"}
                        </td>

                        <td>{record.subjectCode || "—"}</td>

                        <td>
                          <span className={getStatusClass(record.status)}>
                            {record.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <footer className={styles.footer}>
            AttendWise — Student Attendance Portal
          </footer>
        </div>
      </main>
    </div>
  );
}
