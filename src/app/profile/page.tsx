"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "../student/StudentDashboard.module.css";
import profileStyles from "./Profile.module.css";

type StudentProfile = {
  name: string;
  email: string;
  rollNo: string;
  department: string | null;
  semester: number | null;
  role: string;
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

type AttendanceSummary = {
  present: number;
  late: number;
  absent: number;
  total: number;
  percentage: number;
};

type ProfileResponse = {
  student: StudentProfile;
  message?: string;
};

type AttendanceResponse = {
  summary: AttendanceSummary;
  subjects: SubjectAttendance[];
  message?: string;
};

const navigation = [
  { label: "Dashboard", href: "/student", icon: "⌂" },
  { label: "Attendance", href: "/attendance", icon: "▣" },
  { label: "Subjects", href: "/subjects", icon: "▤" },
  { label: "Analytics", href: "/analytics", icon: "▥" },
  { label: "Notifications", href: "/notifications", icon: "♧" },
  { label: "Profile", href: "/profile", icon: "♙" },
];

function InfoItem({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className={profileStyles.infoItem}>
      <span>{label}</span>
      <strong>{value || "—"}</strong>
    </div>
  );
}

export default function StudentProfilePage() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [subjects, setSubjects] = useState<SubjectAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        setError("");

        const [profileResponse, attendanceResponse] = await Promise.all([
          fetch("/api/student/profile", { cache: "no-store" }),
          fetch("/api/student/attendance", { cache: "no-store" }),
        ]);

        const profileResult: ProfileResponse =
          await profileResponse.json();

        const attendanceResult: AttendanceResponse =
          await attendanceResponse.json();

        if (!profileResponse.ok) {
          throw new Error(
            profileResult.message || "Unable to load profile."
          );
        }

        if (!attendanceResponse.ok) {
          throw new Error(
            attendanceResult.message || "Unable to load attendance."
          );
        }

        if (!active) return;

        setProfile(profileResult.student);
        setSummary(attendanceResult.summary);
        setSubjects(attendanceResult.subjects ?? []);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading your profile."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <main className={styles.loadingScreen}>
        <div className={styles.loader} />
        <p>Loading your profile...</p>
      </main>
    );
  }

  if (error || !profile || !summary) {
    return (
      <main className={styles.loadingScreen}>
        <p>{error || "Unable to load your profile."}</p>
        <Link href="/student" className={profileStyles.backLink}>
          Back to Dashboard
        </Link>
      </main>
    );
  }

  const attendedClasses = summary.present + summary.late;
  const attendancePercentage = summary.percentage;
  const isBelowRequired =
    summary.total > 0 && attendancePercentage < 75;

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
              key={item.href}
              href={item.href}
              className={`${styles.navItem} ${
                item.href === "/profile" ? styles.activeNav : ""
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
            Keep your profile information updated and monitor your
            attendance regularly.
          </p>
          <div className={styles.tipWave} />
        </div>
      </aside>

      {/* Main content */}
      <div className={styles.mainContent}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <div className={styles.menuButton}>☰</div>
            <div className={styles.searchBox}>
              <span>⌕</span>
              <span>Student Profile</span>
            </div>
          </div>

          <div className={styles.profileArea}>
            <div className={styles.avatar}>
              {profile.name.charAt(0).toUpperCase()}
            </div>
            <div className={styles.profileText}>
              <strong>{profile.name}</strong>
              <span>Student</span>
            </div>
          </div>
        </header>

        <div className={styles.pageContent}>
          {/* Page heading */}
          <section className={styles.welcomeBanner}>
            <div className={styles.welcomeEmoji}>♙</div>

            <div className={styles.welcomeText}>
              <p>STUDENT ACCOUNT</p>
              <h2>My Profile</h2>
              <span>View your personal and academic information.</span>
            </div>

            <div className={styles.rollNumber}>
              Roll No: {profile.rollNo}
            </div>
          </section>

          {/* Personal information */}
          <section className={`${styles.panel} ${profileStyles.profilePanel}`}>
            <div className={styles.panelHeader}>
              <div className={styles.sectionTitle}>
                <span className={styles.sectionIcon}>♙</span>
                <div>
                  <h2>Personal Information</h2>
                  <p>Your registered account details</p>
                </div>
              </div>
              <span className={styles.panelPill}>Student</span>
            </div>

            <div className={profileStyles.infoGrid}>
              <InfoItem label="Full Name" value={profile.name} />
              <InfoItem label="Email Address" value={profile.email} />
              <InfoItem label="Roll Number" value={profile.rollNo} />
              <InfoItem
                label="Department"
                value={profile.department || "Not assigned"}
              />
              <InfoItem
                label="Semester"
                value={
                  profile.semester
                    ? `Semester ${profile.semester}`
                    : "Not assigned"
                }
              />
              <InfoItem label="Account Role" value={profile.role} />
            </div>
          </section>

          {/* Attendance summary */}
          <section className={styles.statsGrid}>
            <article className={`${styles.statCard} ${styles.attendance}`}>
              <div className={styles.statIcon}>◉</div>
              <div className={styles.statContent}>
                <p className={styles.statLabel}>Overall Attendance</p>
                <h2 className={styles.statValue}>
                  {summary.total > 0
                    ? `${attendancePercentage.toFixed(1)}%`
                    : "—"}
                </h2>
                <p className={styles.statSubtitle}>
                  {summary.total === 0
                    ? "No attendance records"
                    : isBelowRequired
                      ? "Below 75% requirement"
                      : "Meeting attendance requirement"}
                </p>
              </div>
            </article>

            <article className={`${styles.statCard} ${styles.present}`}>
              <div className={styles.statIcon}>✓</div>
              <div className={styles.statContent}>
                <p className={styles.statLabel}>Classes Attended</p>
                <h2 className={styles.statValue}>{attendedClasses}</h2>
                <p className={styles.statSubtitle}>
                  Present + Late
                </p>
              </div>
            </article>

            <article className={`${styles.statCard} ${styles.absent}`}>
              <div className={styles.statIcon}>×</div>
              <div className={styles.statContent}>
                <p className={styles.statLabel}>Classes Absent</p>
                <h2 className={styles.statValue}>{summary.absent}</h2>
                <p className={styles.statSubtitle}>Recorded absences</p>
              </div>
            </article>

            <article className={`${styles.statCard} ${styles.total}`}>
              <div className={styles.statIcon}>▤</div>
              <div className={styles.statContent}>
                <p className={styles.statLabel}>Total Classes</p>
                <h2 className={styles.statValue}>{summary.total}</h2>
                <p className={styles.statSubtitle}>
                  Recorded attendance entries
                </p>
              </div>
            </article>
          </section>

          {/* Subject-wise attendance */}
          <section
            className={`${styles.panel} ${profileStyles.subjectPanel}`}
          >
            <div className={styles.panelHeader}>
              <div className={styles.sectionTitle}>
                <span className={styles.sectionIcon}>▤</span>
                <div>
                  <h2>Enrolled Subjects</h2>
                  <p>Attendance details for each subject</p>
                </div>
              </div>

              <span className={styles.panelPill}>
                {subjects.length} subjects
              </span>
            </div>

            {subjects.length === 0 ? (
              <div className={styles.emptyState}>
                No subject attendance records found.
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.attendanceTable}>
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Classes Attended</th>
                      <th>Total Classes</th>
                      <th>Attendance</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {subjects.map((subject) => {
                      const subjectAttended =
                        subject.present + (subject.late ?? 0);

                      const hasRecords = subject.total > 0;
                      const belowTarget =
                        hasRecords && subject.percentage < 75;

                      return (
                        <tr key={subject.subjectId}>
                          <td>
                            <strong>{subject.subjectName}</strong>
                            {subject.subjectCode && (
                              <small className={profileStyles.subjectCode}>
                                {subject.subjectCode}
                              </small>
                            )}
                          </td>

                          <td>{subjectAttended}</td>
                          <td>{subject.total}</td>

                          <td>
                            {hasRecords
                              ? `${subject.percentage.toFixed(1)}%`
                              : "—"}
                          </td>

                          <td>
                            <span
                              className={`${profileStyles.subjectStatus} ${
                                !hasRecords
                                  ? profileStyles.noRecords
                                  : belowTarget
                                    ? profileStyles.lowStatus
                                    : profileStyles.goodStatus
                              }`}
                            >
                              {!hasRecords
                                ? "No records"
                                : belowTarget
                                  ? "Below 75%"
                                  : "On track"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <footer className={styles.footer}>
            <span>AttendWise · Student Portal</span>
            <span>Personal and academic overview</span>
          </footer>
        </div>
      </div>
    </main>
  );
}