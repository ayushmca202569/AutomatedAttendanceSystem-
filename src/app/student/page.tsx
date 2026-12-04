
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AttendanceChart from "@/components/student/AttendanceChart";
import styles from "./StudentDashboard.module.css";

type TrendPoint = {
  label: string;
  percentage: number;
};

type SubjectAttendance = {
  subjectId: string;
  subjectName: string;
  subjectCode?: string;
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
  status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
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
  subjects: SubjectAttendance[];
  recent: AttendanceRecord[];
  trend: TrendPoint[];
  monthlyTrend: TrendPoint[];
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
  subjects: [],
  recent: [],
  trend: [],
  monthlyTrend: [],
};

const navigation = [
  { label: "Dashboard", href: "/student", icon: "⌂" },
  { label: "Attendance", href: "/attendance", icon: "▣" },
  { label: "Subjects", href: "/subjects", icon: "▤" },
  { label: "Analytics", href: "/analytics", icon: "▥" },
  { label: "Notifications", href: "/notifications", icon: "♧" },
  { label: "Profile", href: "/profile", icon: "♙" },
];

function StatusBadge({ status }: { status: AttendanceRecord["status"] }) {
  const statusClass =
    status === "PRESENT"
      ? styles.present
      : status === "ABSENT"
        ? styles.absent
        : status === "LATE"
          ? styles.late
          : styles.excused;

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
  percentage,
}: {
  label: string;
  value: string | number;
  subtitle: string;
  icon: string;
  variant: "attendance" | "present" | "absent" | "total";
  percentage?: number;
}) {
  return (
    <article className={`${styles.statCard} ${styles[variant]}`}>
      <div className={styles.statIcon}>{icon}</div>

      <div className={styles.statContent}>
        <p className={styles.statLabel}>{label}</p>
        <h2 className={styles.statValue}>{value}</h2>
        <p className={styles.statSubtitle}>{subtitle}</p>
      </div>

      {percentage !== undefined && (
        <div
          className={styles.donut}
          style={{ "--progress": `${percentage}%` } as React.CSSProperties}
        >
          <span>{percentage.toFixed(1)}%</span>
        </div>
      )}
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

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function StudentDashboard() {
  const router = useRouter();

  const [data, setData] = useState<DashboardData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [search, setSearch] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  // Logout student and clear authentication cookie
  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setError("");

      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Unable to log out. Please try again.");
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to log out."
      );

      setLoggingOut(false);
    }
  };

  const loadAttendance = useCallback(async () => {
    try {
      const response = await fetch("/api/student/attendance", {
        cache: "no-store",
      });

      const text = await response.text();
      let result: DashboardData & { message?: string };

      try {
        result = JSON.parse(text);
      } catch {
        throw new Error("Invalid response received from attendance server.");
      }

      if (!response.ok) {
        throw new Error(result.message || "Unable to load attendance.");
      }

      setData({
        ...EMPTY_DATA,
        ...result,
        student: { ...EMPTY_DATA.student, ...result.student },
        summary: { ...EMPTY_DATA.summary, ...result.summary },
        monthlySummary: {
          ...EMPTY_DATA.monthlySummary,
          ...result.monthlySummary,
        },
        subjects: result.subjects ?? [],
        recent: result.recent ?? [],
        trend: result.trend ?? [],
        monthlyTrend: result.monthlyTrend ?? [],
      });

      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAttendance();

    const interval = window.setInterval(loadAttendance, 20_000);

    return () => window.clearInterval(interval);
  }, [loadAttendance]);

  const overallPercentage = data.summary.percentage;
  const monthly = data.monthlySummary;
  const monthlyPercentage = monthly.percentage;
  const belowRequired = overallPercentage < 75 && data.summary.total > 0;

  const filteredSubjects = data.subjects.filter((subject) =>
    subject.subjectName.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <main className={styles.loadingScreen}>
        <div className={styles.loader} />
        <p>Loading your AttendWise dashboard...</p>
      </main>
    );
  }

  return (
    <main className={styles.dashboard}>
      {/* Sidebar */}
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
                item.label === "Dashboard" ? styles.activeNav : ""
              }`}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span>{item.label}</span>

              {item.label === "Notifications" && (
                <span className={styles.notificationCount}>!</span>
              )}
            </Link>
          ))}
        </nav>

        <div className={styles.sidebarTip}>
          <div className={styles.tipIcon}>◎</div>
          <h3>Stay on track!</h3>
          <p>
            Maintaining at least 75% attendance helps keep your academic
            records healthy.
          </p>
          <div className={styles.tipWave} />
        </div>
      </aside>

      {/* Main content */}
      <div className={styles.mainContent}>
        {/* Topbar */}
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={styles.menuButton}
              aria-label="Menu"
            >
              ☰
            </button>

            <div className={styles.searchBox}>
              <span>⌕</span>
              <input
                type="search"
                placeholder="Search subjects..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          {/* Profile and Logout */}
          <div className={styles.profileArea}>
            <button
              type="button"
              className={styles.notificationButton}
              aria-label="Notifications"
            >
              ♧
              <span />
            </button>

            <div className={styles.avatar}>
              {data.student.name?.charAt(0).toUpperCase() || "S"}
            </div>

            <div className={styles.profileText}>
              <strong>{data.student.name || "Student"}</strong>
              <span>Student</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className={styles.topLogoutButton}
            >
              <span>{loggingOut ? "Logging out..." : "Logout"}</span>
              <span aria-hidden="true">↗</span>
            </button>
          </div>
        </header>

        <div className={styles.pageContent}>
          {error && (
            <div className={styles.errorBanner}>
              <span>{error}</span>
              <button onClick={loadAttendance}>Retry</button>
            </div>
          )}

          {/* Welcome banner */}
          <section className={styles.welcomeBanner}>
            <div className={styles.welcomeEmoji}>👋</div>

            <div className={styles.welcomeText}>
              <p>STUDENT DASHBOARD</p>
              <h2>Welcome, {data.student.name || "Student"}!</h2>
              <span>
                Here's your attendance overview for the current month.
              </span>
            </div>

            <div className={styles.rollNumber}>
              Roll No: {data.student.rollNumber || "—"}
            </div>
          </section>

          {/* Attendance warning */}
          {belowRequired && (
            <section className={styles.warningBanner}>
              <span className={styles.warningIcon}>!</span>
              <div>
                <strong>Low attendance warning</strong>
                <p>
                  Your overall attendance is {overallPercentage.toFixed(1)}%,
                  below the required 75%. Please attend upcoming classes
                  regularly.
                </p>
              </div>
            </section>
          )}

          {/* KPI cards */}
          <section className={styles.statsGrid}>
            <StatCard
              label="Overall Attendance"
              value={`${overallPercentage.toFixed(1)}%`}
              subtitle={belowRequired ? "Below required target" : "On track"}
              icon="◉"
              variant="attendance"
              percentage={overallPercentage}
            />

            <StatCard
              label="Classes Attended"
              value={data.summary.present}
              subtitle={`Out of ${data.summary.total} total classes`}
              icon="✓"
              variant="present"
            />

            <StatCard
              label="Classes Absent"
              value={data.summary.absent}
              subtitle="Keep attending!"
              icon="×"
              variant="absent"
            />

            <StatCard
              label="Total Classes"
              value={data.summary.total}
              subtitle="Recorded attendance"
              icon="▥"
              variant="total"
            />
          </section>

          {/* Charts */}
          <section className={styles.chartGrid}>
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <SectionTitle
                  icon="↗"
                  title="Weekly Attendance Trend"
                  subtitle="Your attendance over recent weeks"
                />
                <span className={styles.panelPill}>Weekly</span>
              </div>

              <AttendanceChart data={data.trend} />
            </article>

            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <SectionTitle
                  icon="▦"
                  title="Monthly Attendance Trend"
                  subtitle="Your monthly attendance performance"
                />
                <span className={styles.panelPill}>Monthly</span>
              </div>

              <AttendanceChart data={data.monthlyTrend} />
            </article>
          </section>

          {/* Monthly tracker */}
          <section className={styles.monthlyPanel}>
            <div className={styles.panelHeader}>
              <SectionTitle
                icon="◷"
                title="Current Month Tracker"
                subtitle="Your attendance progress this month"
              />

              <span
                className={`${styles.monthlyPercentage} ${
                  monthly.isBelowRequired ? styles.textWarning : styles.textGood
                }`}
              >
                {monthlyPercentage.toFixed(1)}%
              </span>
            </div>

            <div className={styles.progressHeader}>
              <span>Monthly attendance</span>
              <strong>Required {monthly.requiredPercentage}%</strong>
            </div>

            <div className={styles.progressTrack}>
              <div
                className={`${styles.progressFill} ${
                  monthly.isBelowRequired ? styles.warningFill : ""
                }`}
                style={{
                  width: `${Math.min(Math.max(monthlyPercentage, 0), 100)}%`,
                }}
              />

              <span
                className={styles.progressMarker}
                style={{ left: `${monthly.requiredPercentage}%` }}
              />
            </div>

            <div className={styles.monthlyStats}>
              <div>
                <span>Classes attended</span>
                <strong>{monthly.attended}</strong>
              </div>

              <div>
                <span>Classes absent</span>
                <strong>{monthly.absent}</strong>
              </div>

              <div>
                <span>Total classes</span>
                <strong>{monthly.total}</strong>
              </div>

              <div>
                <span>Required attendance</span>
                <strong>{monthly.requiredPercentage}%</strong>
              </div>
            </div>
          </section>

          {/* Bottom content */}
          <section className={styles.bottomGrid}>
            {/* Subject-wise */}
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <SectionTitle
                  icon="▤"
                  title="Subject-wise Attendance"
                  subtitle="Your performance in each subject"
                />
              </div>

              {filteredSubjects.length === 0 ? (
                <div className={styles.emptyState}>
                  No subject attendance records found.
                </div>
              ) : (
                <div className={styles.subjectGrid}>
                  {filteredSubjects.map((subject) => {
                    const low = subject.percentage < 75;

                    return (
                      <div
                        key={subject.subjectId}
                        className={styles.subjectCard}
                      >
                        <div className={styles.subjectName}>
                          {subject.subjectName}
                        </div>

                        <p>
                          {subject.present} attended out of {subject.total}{" "}
                          records
                        </p>

                        <strong
                          className={
                            low ? styles.textWarning : styles.textGood
                          }
                        >
                          {subject.percentage.toFixed(1)}%
                        </strong>

                        <div className={styles.subjectProgress}>
                          <div
                            className={low ? styles.warningFill : ""}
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
                            low ? styles.subjectWarning : styles.subjectGood
                          }
                        >
                          {low
                            ? "⚠ Below 75% requirement"
                            : "✓ On Track"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>

            {/* Recent attendance */}
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <SectionTitle
                  icon="◷"
                  title="Recent Attendance"
                  subtitle="Your latest attendance records"
                />

                <span className={styles.panelPill}>
                  {data.recent.length} records
                </span>
              </div>

              {data.recent.length === 0 ? (
                <div className={styles.emptyState}>
                  No recent attendance records.
                </div>
              ) : (
                <div className={styles.tableWrapper}>
                  <table className={styles.attendanceTable}>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Subject</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {data.recent.slice(0, 8).map((record) => (
                        <tr key={record.id}>
                          <td>{formatDate(record.date)}</td>
                          <td>{record.subjectName}</td>
                          <td>
                            <StatusBadge status={record.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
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
