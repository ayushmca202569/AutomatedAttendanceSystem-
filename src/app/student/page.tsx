
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AttendanceChart from "@/components/student/AttendanceChart";
import styles from "./StudentDashboard.module.css";

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE";

type TrendPoint = {
  label: string;
  percentage: number;
};

type SubjectAttendance = {
  subjectId: string;
  subjectName: string;
  subjectCode?: string | null;
  present: number;
  late?: number;
  absent?: number;
  total: number;
  percentage: number;
};

type AttendanceRecord = {
  id: string;
  date: string;
  subjectName: string;
  subjectCode?: string | null;
  status: AttendanceStatus;
};

type StudentAttendanceData = {
  student: {
    name: string;
    rollNumber: string;
  };
  summary: {
    present: number;
    absent: number;
    late: number;
    total: number;
    attended: number;
    percentage: number;
    requiredPercentage: number;
    isBelowRequired: boolean;
  };
  monthlySummary: {
    present: number;
    absent: number;
    late: number;
    total: number;
    attended: number;
    percentage: number;
    requiredPercentage: number;
    isBelowRequired: boolean;
  };
  subjects: SubjectAttendance[];
  recent: AttendanceRecord[];
  trend: TrendPoint[];
  monthlyTrend: TrendPoint[];
};

const EMPTY_DATA: StudentAttendanceData = {
  student: {
    name: "",
    rollNumber: "",
  },
  summary: {
    present: 0,
    absent: 0,
    late: 0,
    total: 0,
    attended: 0,
    percentage: 0,
    requiredPercentage: 75,
    isBelowRequired: false,
  },
  monthlySummary: {
    present: 0,
    absent: 0,
    late: 0,
    total: 0,
    attended: 0,
    percentage: 0,
    requiredPercentage: 75,
    isBelowRequired: false,
  },
  subjects: [],
  recent: [],
  trend: [],
  monthlyTrend: [],
};

const navigation = [
  { label: "Dashboard", href: "/student", icon: "⌂" },
  { label: "Attendance", href: "/student/attendance", icon: "▣" },
  { label: "Subjects", href: "/subjects", icon: "▤" },
  { label: "Analytics", href: "/analytics", icon: "▥" },
  { label: "Notifications", href: "/notifications", icon: "♧" },
  { label: "Profile", href: "/profile", icon: "♙" },
];

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: AttendanceStatus }) {
  const statusClass =
    status === "PRESENT"
      ? styles.present
      : status === "ABSENT"
        ? styles.absent
        : styles.late;

  return (
    <span className={`${styles.statusBadge} ${statusClass}`}>
      {status}
    </span>
  );
}

function StatCard({
  label,
  value,
  subtitle,
  icon,
  variant,
}: {
  label: string;
  value: string | number;
  subtitle: string;
  icon: string;
  variant: "attendance" | "present" | "absent" | "total";
}) {
  return (
    <article className={`${styles.statCard} ${styles[variant]}`}>
      <div className={styles.statIcon}>{icon}</div>

      <div className={styles.statContent}>
        <p className={styles.statLabel}>{label}</p>
        <h2 className={styles.statValue}>{value}</h2>
        <p className={styles.statSubtitle}>{subtitle}</p>
      </div>
    </article>
  );
}

function SectionTitle({
  icon,
  title,
  subtitle,
}: {
  icon: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className={styles.sectionTitle}>
      <span className={styles.sectionIcon}>{icon}</span>

      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </div>
  );
}

export default function StudentAttendancePage() {
  const router = useRouter();

  const [data, setData] =
    useState<StudentAttendanceData>(EMPTY_DATA);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadAttendance = useCallback(async () => {
    try {
      const response = await fetch("/api/student/attendance", {
        cache: "no-store",
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error(
            "You do not have permission to view this attendance."
          );
        }

        throw new Error(
          result.message || "Unable to load attendance."
        );
      }

      setData({
        ...EMPTY_DATA,
        ...result,
        student: {
          ...EMPTY_DATA.student,
          ...(result.student ?? {}),
        },
        summary: {
          ...EMPTY_DATA.summary,
          ...(result.summary ?? {}),
        },
        monthlySummary: {
          ...EMPTY_DATA.monthlySummary,
          ...(result.monthlySummary ?? {}),
        },
        subjects: Array.isArray(result.subjects)
          ? result.subjects
          : [],
        recent: Array.isArray(result.recent)
          ? result.recent
          : [],
        trend: Array.isArray(result.trend)
          ? result.trend
          : [],
        monthlyTrend: Array.isArray(result.monthlyTrend)
          ? result.monthlyTrend
          : [],
      });

      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Student attendance error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load attendance."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAttendance();

    const interval = window.setInterval(
      loadAttendance,
      20_000
    );

    return () => window.clearInterval(interval);
  }, [loadAttendance]);

  const summary = data.summary;
  const monthly = data.monthlySummary;

  const overallPercentage =
    summary.total > 0 ? summary.percentage : 0;

  const monthlyPercentage =
    monthly.total > 0 ? monthly.percentage : 0;

  const belowRequired =
    summary.total > 0 &&
    overallPercentage < summary.requiredPercentage;

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Unable to log out. Please try again.");
      }

      router.replace("/login");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to log out."
      );
    }
  };

  if (loading) {
    return (
      <main className={styles.loadingScreen}>
        <div className={styles.loader} />
        <p>Loading your attendance...</p>
      </main>
    );
  }

  return (
    <main className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <Link href="/student" className={styles.brand}>
          <div className={styles.brandLogo}>◆</div>

          <div>
            <h1>AttendWise</h1>
            <p>Student Portal</p>
          </div>
        </Link>

        <nav className={styles.sideNavigation}>
          <p className={styles.navCaption}>MENU</p>

          {navigation.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`${styles.navItem} ${
                item.label === "Attendance"
                  ? styles.activeNav
                  : ""
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className={styles.sidebarTip}>
          <div className={styles.tipIcon}>◎</div>
          <h3>Stay on track!</h3>
          <p>
            Maintain at least 75% attendance to stay on track
            with your academics.
          </p>
          <div className={styles.tipWave} />
        </div>
      </aside>

      <div className={styles.mainContent}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <div>
              <h2>My Attendance</h2>
              <p>View your attendance records and progress</p>
            </div>
          </div>

          <div className={styles.profileArea}>
            <div className={styles.avatar}>
              {data.student.name?.charAt(0).toUpperCase() || "S"}
            </div>

            <div className={styles.profileText}>
              <strong>{data.student.name || "Student"}</strong>
              <span>
                {data.student.rollNumber || "Student"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className={styles.topLogoutButton}
            >
              Logout
            </button>
          </div>
        </header>

        <div className={styles.pageContent}>
          {error && (
            <div className={styles.errorBanner}>
              <span>{error}</span>
              <button
                type="button"
                onClick={loadAttendance}
              >
                Retry
              </button>
            </div>
          )}

          <section className={styles.welcomeBanner}>
            <div className={styles.welcomeEmoji}>▣</div>

            <div className={styles.welcomeText}>
              <p>ATTENDANCE OVERVIEW</p>
              <h2>Your Attendance</h2>
              <span>
                Track your overall and subject-wise attendance.
              </span>
            </div>

            <div className={styles.rollNumber}>
              Roll No: {data.student.rollNumber || "—"}
            </div>
          </section>

          {belowRequired && (
            <section className={styles.warningBanner}>
              <span className={styles.warningIcon}>!</span>

              <div>
                <strong>Attendance shortage warning</strong>
                <p>
                  Your attendance is {overallPercentage.toFixed(1)}%,
                  below the required{" "}
                  {summary.requiredPercentage}%.
                  Attend upcoming classes regularly.
                </p>
              </div>
            </section>
          )}

          <section className={styles.statsGrid}>
            <StatCard
              label="Overall Attendance"
              value={
                summary.total > 0
                  ? `${overallPercentage.toFixed(1)}%`
                  : "No Data"
              }
              subtitle={
                summary.total === 0
                  ? "No attendance records"
                  : belowRequired
                    ? "Below required attendance"
                    : "Attendance on track"
              }
              icon="◉"
              variant="attendance"
            />

            <StatCard
              label="Classes Attended"
              value={summary.present + summary.late}
              subtitle="Present + Late"
              icon="✓"
              variant="present"
            />

            <StatCard
              label="Classes Absent"
              value={summary.absent}
              subtitle="Recorded absences"
              icon="×"
              variant="absent"
            />

            <StatCard
              label="Total Classes"
              value={summary.total}
              subtitle="Recorded attendance"
              icon="▥"
              variant="total"
            />
          </section>

          <section className={styles.chartGrid}>
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <SectionTitle
                  icon="↗"
                  title="Weekly Attendance"
                  subtitle="Your attendance over recent weeks"
                />

                <span className={styles.panelPill}>Weekly</span>
              </div>

              {data.trend.length > 0 ? (
                <AttendanceChart data={data.trend} />
              ) : (
                <div className={styles.emptyState}>
                  No weekly attendance data available.
                </div>
              )}
            </article>

            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <SectionTitle
                  icon="▦"
                  title="Monthly Attendance"
                  subtitle="Your monthly attendance trend"
                />

                <span className={styles.panelPill}>Monthly</span>
              </div>

              {data.monthlyTrend.length > 0 ? (
                <AttendanceChart data={data.monthlyTrend} />
              ) : (
                <div className={styles.emptyState}>
                  No monthly attendance data available.
                </div>
              )}
            </article>
          </section>

          <section className={styles.monthlyPanel}>
            <div className={styles.panelHeader}>
              <SectionTitle
                icon="◷"
                title="Current Month Tracker"
                subtitle="Your attendance progress this month"
              />

              <strong
                className={
                  monthly.total > 0 && monthly.isBelowRequired
                    ? styles.textWarning
                    : styles.textGood
                }
              >
                {monthly.total > 0
                  ? `${monthlyPercentage.toFixed(1)}%`
                  : "No Data"}
              </strong>
            </div>

            <div className={styles.progressHeader}>
              <span>Monthly attendance</span>
              <strong>
                Required {monthly.requiredPercentage}%
              </strong>
            </div>

            <div className={styles.progressTrack}>
              <div
                className={`${styles.progressFill} ${
                  monthly.isBelowRequired
                    ? styles.warningFill
                    : ""
                }`}
                style={{
                  width: `${Math.min(
                    Math.max(monthlyPercentage, 0),
                    100
                  )}%`,
                }}
              />

              <span
                className={styles.progressMarker}
                style={{
                  left: `${monthly.requiredPercentage}%`,
                }}
              />
            </div>

            <div className={styles.monthlyStats}>
              <div>
                <span>Present</span>
                <strong>{monthly.present}</strong>
              </div>

              <div>
                <span>Late</span>
                <strong>{monthly.late}</strong>
              </div>

              <div>
                <span>Absent</span>
                <strong>{monthly.absent}</strong>
              </div>

              <div>
                <span>Total</span>
                <strong>{monthly.total}</strong>
              </div>
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <SectionTitle
                icon="▤"
                title="Subject-wise Attendance"
                subtitle="Your attendance in each subject"
              />
            </div>

            {data.subjects.length === 0 ? (
              <div className={styles.emptyState}>
                No subject attendance records found.
              </div>
            ) : (
              <div className={styles.subjectGrid}>
                {data.subjects.map((subject) => {
                  const subjectAttended =
                    subject.present + (subject.late ?? 0);

                  const low =
                    subject.total > 0 &&
                    subject.percentage < 75;

                  return (
                    <div
                      key={subject.subjectId}
                      className={styles.subjectCard}
                    >
                      <div className={styles.subjectName}>
                        {subject.subjectName}
                      </div>

                      <p>
                        {subject.subjectCode || "Subject"}
                      </p>

                      <strong
                        className={
                          low
                            ? styles.textWarning
                            : styles.textGood
                        }
                      >
                        {subject.total > 0
                          ? `${subject.percentage.toFixed(1)}%`
                          : "No Data"}
                      </strong>

                      <p>
                        {subjectAttended} attended out of{" "}
                        {subject.total} classes
                      </p>

                      <div className={styles.subjectProgress}>
                        <div
                          className={
                            low ? styles.warningFill : ""
                          }
                          style={{
                            width: `${Math.min(
                              Math.max(subject.percentage, 0),
                              100
                            )}%`,
                          }}
                        />
                      </div>

                      <span
                        className={
                          low
                            ? styles.subjectWarning
                            : styles.subjectGood
                        }
                      >
                        {subject.total === 0
                          ? "No attendance records"
                          : low
                            ? "Below 75% requirement"
                            : "On Track"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <SectionTitle
                icon="◷"
                title="Recent Attendance History"
                subtitle="Your latest recorded attendance"
              />

              <span className={styles.panelPill}>
                {data.recent.length} records
              </span>
            </div>

            {data.recent.length === 0 ? (
              <div className={styles.emptyState}>
                No attendance records available yet.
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

                        <td>
                          {record.subjectCode || "—"}
                        </td>

                        <td>
                          <StatusBadge status={record.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <footer className={styles.footer}>
            <span>AttendWise · Student Portal</span>

            <span>
              {lastUpdated
                ? `Last updated ${lastUpdated.toLocaleTimeString("en-IN")}`
                : "Waiting for data"}
              {" · "}
              Refreshes every 20 seconds
            </span>
          </footer>
        </div>
      </div>
    </main>
  );
}
