
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import styles from "./AdminDashboard.module.css";
export const dynamic = "force-dynamic";
const managementItems = [
  {
    title: "Student accounts",
    description: "Create student users and manage temporary passwords.",
    href: "/students",
    icon: "♙",
    label: "STUDENTS",
  },
  {
    title: "Faculty management",
    description: "Create faculty accounts and manage staff records.",
    href: "/faculty",
    icon: "♟",
    label: "FACULTY",
  },
  {
    title: "Subjects & faculty",
    description: "Manage your course catalogue and faculty assignments.",
    href: "/subjects",
    icon: "▤",
    label: "ACADEMICS",
  },
  {
    title: "Timetable",
    description: "Create and edit the weekly lecture schedule.",
    href: "/timetable",
    icon: "▦",
    label: "SCHEDULING",
  },
  {
    title: "Mark attendance",
    description: "Record, review and correct daily attendance.",
    href: "/attendance",
    icon: "✓",
    label: "ATTENDANCE",
  },
  {
    title: "Reports & risk",
    description: "Review attendance percentages and shortage alerts.",
    href: "/reports",
    icon: "▥",
    label: "ANALYTICS",
  },
  {
    title: "Audit logs",
    description: "Review important account and attendance changes.",
    href: "/audit",
    icon: "◷",
    label: "ACTIVITY",
  },
];

const navigationItems = [
  { label: "Dashboard", href: "/dashboard", icon: "⌂" },
  { label: "Students", href: "/students", icon: "♙" },
  { label: "Faculty", href: "/faculty", icon: "♟" },
  { label: "Subjects", href: "/subjects", icon: "▤" },
  { label: "Timetable", href: "/timetable", icon: "▦" },
  { label: "Attendance", href: "/attendance", icon: "✓" },
  { label: "Reports", href: "/reports", icon: "▥" },
  { label: "Audit logs", href: "/audit", icon: "◷" },
];

export default async function Dashboard() {
  const user = await requireRole(["ADMIN", "FACULTY"]);

  const [students, subjects, attendance, logs] = await Promise.all([
    prisma.student.count(),
    prisma.subject.count(),
    prisma.attendance.count(),
    prisma.auditLog.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { actor: true },
    }),
  ]);

  const isAdmin = user.role === "ADMIN";

  const stats = [
    {
      label: "Registered Students",
      value: students,
      description: "Student accounts in AttendWise",
      icon: "♙",
      variant: "students",
    },
    {
      label: "Active Subjects",
      value: subjects,
      description: "Subjects in the course catalogue",
      icon: "▤",
      variant: "subjects",
    },
    {
      label: "Attendance Records",
      value: attendance,
      description: "Recorded attendance entries",
      icon: "✓",
      variant: "attendance",
    },
  ];

  return (
    <main className={styles.dashboard}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <Link href="/dashboard" className={styles.brand}>
          <div className={styles.brandLogo}>◆</div>

          <div>
            <h1>AttendWise</h1>
            <p>{isAdmin ? "Admin Portal" : "Faculty Portal"}</p>
          </div>
        </Link>

        <div className={styles.navigation}>
          <p className={styles.navCaption}>WORKSPACE</p>

          {navigationItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.navItem} ${
                item.href === "/dashboard" ? styles.activeNav : ""
              }`}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </div>

        <div className={styles.sidebarTip}>
          <div className={styles.tipIcon}>✦</div>
          <h3>Manage smarter!</h3>
          <p>
            Keep student records, attendance and academic activities
            organized in one place.
          </p>
          <div className={styles.tipDecoration} />
        </div>

        <div className={styles.sidebarFooter}>
          <span>AttendWise</span>
          <span>Attendance Management</span>
        </div>
      </aside>

      {/* Main area */}
      <section className={styles.mainContent}>
        {/* Topbar */}
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <div className={styles.topbarMenu}>☰</div>

            <div className={styles.searchBox}>
              <span>⌕</span>
              <input
                type="search"
                placeholder="AttendWise administration"
                aria-label="Search"
                disabled
              />
            </div>
          </div>

          <div className={styles.profileArea}>
            <div className={styles.profileAvatar}>
              {user.name?.charAt(0).toUpperCase() || "A"}
            </div>

            <div className={styles.profileText}>
              <strong>{user.name}</strong>
              <span>{isAdmin ? "System Admin" : "Faculty"}</span>
            </div>

            <form action="/api/auth/logout" method="post">
              <button type="submit" className={styles.logoutButton}>
                <span>Logout</span>
                <span aria-hidden="true">↗</span>
              </button>
            </form>
          </div>
        </header>

        {/* Page content */}
        <div className={styles.pageContent}>
          <div className={styles.pageHeading}>
            <div>
              <span className={styles.eyebrow}>ATTENDWISE OVERVIEW</span>
              <h2>Dashboard</h2>
              <p>
                Welcome back, {user.name}. Here's what's happening in your
                institution.
              </p>
            </div>

            <span className={styles.roleBadge}>
              {isAdmin ? "ADMINISTRATOR" : "FACULTY"}
            </span>
          </div>

          {/* Welcome banner */}
          <section className={styles.welcomeBanner}>
            <div className={styles.welcomeContent}>
              <span className={styles.welcomeEyebrow}>
                YOUR WORKSPACE
              </span>
              <h2>Welcome back, {user.name}!</h2>
              <p>
                Manage students, faculty, subjects and attendance from one
                centralized dashboard.
              </p>
            </div>

            <div className={styles.welcomeDecoration}>
              <span>◆</span>
              <span>▤</span>
              <span>✓</span>
            </div>
          </section>

          {/* Statistics */}
          <section className={styles.statsGrid}>
            {stats.map((stat) => (
              <article
                key={stat.label}
                className={`${styles.statCard} ${styles[stat.variant]}`}
              >
                <div className={styles.statTop}>
                  <span className={styles.statIcon}>{stat.icon}</span>
                  <span className={styles.statIndicator}>LIVE DATA</span>
                </div>

                <p className={styles.statLabel}>{stat.label}</p>
                <h3>{stat.value.toLocaleString("en-IN")}</h3>
                <p className={styles.statDescription}>
                  {stat.description}
                </p>
              </article>
            ))}
          </section>

          {/* Management modules */}
          <section className={styles.managementSection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.eyebrow}>QUICK ACCESS</span>
                <h2>Management modules</h2>
                <p>Choose a module to manage your institution.</p>
              </div>

              <span className={styles.moduleCount}>
                {managementItems.length} MODULES
              </span>
            </div>

            <div className={styles.moduleGrid}>
              {managementItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={styles.moduleCard}
                >
                  <div className={styles.moduleTop}>
                    <span className={styles.moduleIcon}>{item.icon}</span>
                    <span className={styles.moduleArrow}>↗</span>
                  </div>

                  <span className={styles.moduleLabel}>{item.label}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>

                  <span className={styles.moduleAction}>
                    Open module <span>→</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Recent activity */}
          <section className={styles.activityPanel}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.eyebrow}>SYSTEM HISTORY</span>
                <h2>Recent activity</h2>
                <p>Latest actions recorded in the audit log.</p>
              </div>

              <Link href="/audit" className={styles.viewAll}>
                View all <span>→</span>
              </Link>
            </div>

            {logs.length === 0 ? (
              <div className={styles.emptyState}>
                <span>◷</span>
                <p>No recent activity has been recorded.</p>
              </div>
            ) : (
              <div className={styles.activityList}>
                {logs.map((log) => (
                  <div key={log.id} className={styles.activityItem}>
                    <div className={styles.activityIcon}>↗</div>

                    <div className={styles.activityDetails}>
                      <strong>{log.actor.name}</strong>
                      <p>
                        {log.action} · {log.entity}
                      </p>
                    </div>

                    <time className={styles.activityTime}>
                      {log.createdAt.toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Kolkata",
                      })}
                    </time>
                  </div>
                ))}
              </div>
            )}
          </section>

          <footer className={styles.footer}>
            <span>AttendWise · {isAdmin ? "Admin Portal" : "Faculty Portal"}</span>
            <span>Attendance Management & Analytics</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
