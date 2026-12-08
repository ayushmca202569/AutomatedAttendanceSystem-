
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import AttendanceChart from "@/components/student/AttendanceChart";
import styles from "../student/StudentDashboard.module.css";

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

type AnalyticsData = {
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
  subjects: SubjectAttendance[];
  trend: TrendPoint[];
  monthlyTrend: TrendPoint[];
};

export default function AnalyticsPage() {
  const router = useRouter();

  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    try {
      const response = await fetch("/api/student/attendance", {
        cache: "no-store",
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load attendance analytics.");
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message || "Unable to load analytics.");
      }

      setData(result);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading analytics."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAnalytics();

    const interval = setInterval(loadAnalytics, 20000);

    return () => clearInterval(interval);
  }, [loadAnalytics]);

  if (loading) {
    return (
      <main className={styles.loadingScreen}>
        <div className={styles.loader} />
        <p>Loading your attendance analytics...</p>
      </main>
    );
  }

  if (!data) {
    return (
      <main className={styles.loadingScreen}>
        <p>{error || "Unable to load analytics."}</p>
        <button onClick={loadAnalytics}>Retry</button>
        <Link href="/student">Back to Dashboard</Link>
      </main>
    );
  }

  const { summary } = data;
  const percentage = summary.total > 0 ? summary.percentage : 0;
  const belowRequired =
    summary.total > 0 &&
    percentage < summary.requiredPercentage;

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

          {[
            { label: "Dashboard", href: "/student", icon: "⌂" },
            { label: "Attendance", href: "/attendance", icon: "✓" },
            { label: "Subjects", href: "/subjects", icon: "▤" },
            { label: "Analytics", href: "/analytics", icon: "▥" },
            { label: "Notifications", href: "/notifications", icon: "♧" },
            { label: "Profile", href: "/profile", icon: "◉" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.navItem} ${
                item.href === "/analytics" ? styles.activeNav : ""
              }`}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className={styles.sidebarTip}>
          <div className={styles.tipIcon}>◎</div>
          <h3>Stay on track!</h3>
          <p>
            Monitor your attendance regularly and maintain at least 75%.
          </p>
          <div className={styles.tipWave} />
        </div>

        <Link href="/login" className={styles.logoutLink}>
          <span>⇥</span>
          Logout
        </Link>
      </aside>

      <div className={styles.mainContent}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <div>
              <strong>Attendance Analytics</strong>
              <p style={{ color: "#8491b6", fontSize: 11, marginTop: 4 }}>
                Your live attendance performance
              </p>
            </div>
          </div>

          <div className={styles.profileArea}>
            <div className={styles.avatar}>
              {data.student.name?.charAt(0).toUpperCase() || "S"}
            </div>
            <div className={styles.profileText}>
              <strong>{data.student.name}</strong>
              <span>Student</span>
            </div>
          </div>
        </header>

        <div className={styles.pageContent}>
          {error && (
            <div className={styles.errorBanner}>
              <span>{error}</span>
              <button onClick={loadAnalytics}>Retry</button>
            </div>
          )}

          <section className={styles.welcomeBanner}>
            <div className={styles.welcomeEmoji}>▥</div>
            <div className={styles.welcomeText}>
              <p>PERSONAL ANALYTICS</p>
              <h2>Your Attendance Insights</h2>
              <span>
                Track your progress and understand your attendance patterns.
              </span>
            </div>
            <div className={styles.rollNumber}>
              Roll No: {data.student.rollNumber}
            </div>
          </section>

          {belowRequired && (
            <section className={styles.warningBanner}>
              <span className={styles.warningIcon}>!</span>
              <div>
                <strong>Attendance below required threshold</strong>
                <p>
                  Your attendance is {percentage.toFixed(1)}%.
                  You need to maintain at least 75%.
                </p>
              </div>
            </section>
          )}

          <section className={styles.statsGrid}>
            <StatCard
              label="Overall Attendance"
              value={
                summary.total > 0
                  ? `${percentage.toFixed(1)}%`
                  : "No Data"
              }
              subtitle={
                summary.total === 0
                  ? "No attendance recorded"
                  : belowRequired
                    ? "Below 75% target"
                    : "Meeting the 75% target"
              }
              icon="◉"
              variant="attendance"
            />

            <StatCard
              label="Classes Attended"
              value={summary.attended}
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
                  title="Weekly Attendance Trend"
                  subtitle="Attendance percentage by week"
                />
                <span className={styles.panelPill}>Weekly</span>
              </div>

              {data.trend.length > 0 ? (
                <AttendanceChart data={data.trend} />
              ) : (
                <EmptyState />
              )}
            </article>

            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <SectionTitle
                  icon="▥"
                  title="Monthly Attendance Trend"
                  subtitle="Your month-by-month performance"
                />
                <span className={styles.panelPill}>Monthly</span>
              </div>

              {data.monthlyTrend.length > 0 ? (
                <AttendanceChart data={data.monthlyTrend} />
              ) : (
                <EmptyState />
              )}
            </article>
          </section>

          <section className={styles.monthlyPanel}>
            <div className={styles.panelHeader}>
              <SectionTitle
                icon="◎"
                title="75% Attendance Target"
                subtitle="Your current progress against the required percentage"
              />

              <strong
                className={
                  belowRequired
                    ? styles.textWarning
                    : styles.textGood
                }
              >
                {summary.total > 0
                  ? `${percentage.toFixed(1)}%`
                  : "No Data"}
              </strong>
            </div>

            <div className={styles.progressHeader}>
              <span>Current attendance</span>
              <strong>Required: 75%</strong>
            </div>

            <div className={styles.progressTrack}>
              <div
                className={`${styles.progressFill} ${
                  belowRequired ? styles.warningFill : ""
                }`}
                style={{
                  width: `${Math.min(percentage, 100)}%`,
                }}
              />
              <div
                className={styles.progressMarker}
                style={{ left: "75%" }}
              />
            </div>
          </section>

          <section className={styles.monthlyPanel}>
            <div className={styles.panelHeader}>
              <SectionTitle
                icon="▤"
                title="Subject-wise Attendance"
                subtitle="Understand your performance in each subject"
              />
              <span className={styles.panelPill}>
                {data.subjects.length} Subjects
              </span>
            </div>

            {data.subjects.length === 0 ? (
              <EmptyState />
            ) : (
              <div className={styles.subjectGrid}>
                {data.subjects.map((subject) => {
                  const isLow = subject.percentage < 75;

                  return (
                    <article
                      key={subject.subjectId}
                      className={styles.subjectCard}
                    >
                      <span className={styles.subjectName}>
                        {subject.subjectName}
                      </span>

                      <p>
                        {subject.subjectCode || "Subject"} ·{" "}
                        {subject.total} recorded classes
                      </p>

                      <strong
                        className={
                          isLow
                            ? styles.textWarning
                            : styles.textGood
                        }
                      >
                        {subject.percentage.toFixed(1)}%
                      </strong>

                      <div className={styles.subjectProgress}>
                        <div
                          className={isLow ? styles.warningFill : ""}
                          style={{
                            width: `${Math.min(
                              subject.percentage,
                              100
                            )}%`,
                          }}
                        />
                      </div>

                      <span
                        className={
                          isLow
                            ? styles.subjectWarning
                            : styles.subjectGood
                        }
                      >
                        {isLow
                          ? "Below 75% target"
                          : "Meeting attendance target"}
                      </span>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <footer className={styles.footer}>
            <span>AttendWise · Student Analytics</span>
            <span>Live refresh every 20 seconds</span>
          </footer>
        </div>
      </div>
    </main>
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
        <h3 className={styles.statValue}>{value}</h3>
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
  subtitle: string;
}) {
  return (
    <div className={styles.sectionTitle}>
      <span className={styles.sectionIcon}>{icon}</span>
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className={styles.emptyState}>
      Attendance data will appear here once classes are recorded.
    </div>
  );
}
