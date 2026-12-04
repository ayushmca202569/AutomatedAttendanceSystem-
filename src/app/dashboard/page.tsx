import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import "./dashboard.css";

function Icon({ name }: { name: "dashboard" | "users" | "attendance" | "subjects" | "reports" | "settings" | "faculty" | "calendar" | "audit" | "logout" | "arrow" | "bell" | "trend" }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  const paths: Record<string, React.ReactNode> = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    attendance: <><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 10h18M8 15l2.5 2.5L16 12" /></>,
    subjects: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" /><path d="M4 5.5v16M8 7h8M8 11h8" /></>,
    reports: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 6-7" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.8Z" /></>,
    faculty: <><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M9 9h.01M15 9h.01" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18M8 14h2M14 14h2M8 17h2" /></>,
    audit: <><path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    trend: <><path d="M3 17 9 11l4 4 8-9" /><path d="M15 6h6v6" /></>,
  };

  return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}>{paths[name]}</svg>;
}

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" as const, active: true },
  { label: "Student accounts", href: "/students", icon: "users" as const },
  { label: "Faculty", href: "/faculty", icon: "faculty" as const },
  { label: "Attendance", href: "/attendance", icon: "attendance" as const },
  { label: "Subjects", href: "/subjects", icon: "subjects" as const },
  { label: "Timetable", href: "/timetable", icon: "calendar" as const },
  { label: "Reports & risk", href: "/reports", icon: "reports" as const },
  { label: "Audit logs", href: "/audit", icon: "audit" as const },
];

const management = [
  { title: "Student accounts", description: "Create student users and temporary passwords.", href: "/students", icon: "users" as const, tone: "cyan" },
  { title: "Faculty management", description: "Create faculty accounts and manage staff records.", href: "/faculty", icon: "faculty" as const, tone: "violet" },
  { title: "Subjects & faculty", description: "Manage your course catalogue and assignments.", href: "/subjects", icon: "subjects" as const, tone: "green" },
  { title: "Timetable", description: "Edit the weekly lecture schedule.", href: "/timetable", icon: "calendar" as const, tone: "orange" },
  { title: "Mark attendance", description: "Record and correct daily attendance.", href: "/attendance", icon: "attendance" as const, tone: "pink" },
  { title: "Reports & risk", description: "Review attendance percentages and shortage alerts.", href: "/reports", icon: "reports" as const, tone: "blue" },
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

  const stats = [
    { label: "Students", value: students, note: "Registered student accounts", icon: "users" as const, tone: "purple" },
    { label: "Subjects", value: subjects, note: "Available course catalogue", icon: "subjects" as const, tone: "blue" },
    { label: "Attendance records", value: attendance, note: "Recorded attendance entries", icon: "attendance" as const, tone: "green" },
  ];

  return (
    <div className="aw-admin">
      <aside className="aw-sidebar">
        <Link href="/dashboard" className="aw-brand">
          <span className="aw-brand-mark"><span>✦</span></span>
          <span className="aw-brand-name">AttendWise<small>Admin Portal</small></span>
        </Link>

        <div className="aw-nav-label">WORKSPACE</div>
        <nav className="aw-nav">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className={"aw-nav-link" + (item.active ? " is-active" : "")}>
              <Icon name={item.icon} /><span>{item.label}</span>
              {item.active && <span className="aw-nav-indicator" />}
            </Link>
          ))}
        </nav>

        <div className="aw-sidebar-promo">
          <div className="aw-promo-icon"><Icon name="trend" /></div>
          <strong>AttendWise</strong>
          <p>Smart attendance.<br />Better management.</p>
          <div className="aw-promo-wave" />
        </div>

        <form action="/api/auth/logout" method="post" className="aw-logout-form">
          <button className="aw-logout"><Icon name="logout" /> <span>Logout</span></button>
        </form>
      </aside>

      <div className="aw-admin-main">
        <header className="aw-topbar">
          <div className="aw-topbar-left">
            <span className="aw-mobile-brand">AttendWise</span>
            <span className="aw-topbar-context">Admin workspace</span>
          </div>
          <div className="aw-topbar-right">
            <span className="aw-live"><i /> System overview</span>
            <span className="aw-topbar-divider" />
            <span className="aw-avatar">{(user.name || "A").slice(0, 1).toUpperCase()}</span>
            <span className="aw-user-name">{user.name}<small>System Admin</small></span>
            <form action="/api/auth/logout" method="post" className="aw-top-logout">
              <button type="submit">Logout</button>
            </form>
          </div>
        </header>

        <main className="aw-content">
          <section className="aw-hero">
            <div className="aw-hero-copy">
              <div className="aw-breadcrumb">AttendWise <span>/</span> Admin</div>
              <p className="aw-eyebrow">YOUR CONTROL CENTRE</p>
              <h1>Dashboard</h1>
              <p className="aw-hero-description">A clear view of your attendance system and daily operations.</p>
            </div>
            <div className="aw-hero-status"><i /> Overview</div>
            <div className="aw-hero-orb aw-orb-one" />
            <div className="aw-hero-orb aw-orb-two" />
            <div className="aw-hero-grid" />
          </section>

          <section className="aw-stats-grid" aria-label="System statistics">
            {stats.map((stat) => (
              <article className="aw-stat-card" key={stat.label}>
                <div className={"aw-stat-icon " + stat.tone}><Icon name={stat.icon} /></div>
                <div className="aw-stat-copy">
                  <p>{stat.label}</p>
                  <strong>{stat.value.toLocaleString("en-IN")}</strong>
                  <small>{stat.note}</small>
                </div>
                <div className={"aw-stat-decoration " + stat.tone} />
              </article>
            ))}
          </section>

          <section className="aw-section">
            <div className="aw-section-heading">
              <div><p className="aw-section-kicker">QUICK ACCESS</p><h2>Manage your campus</h2><p>Everything you need to keep the system running smoothly.</p></div>
            </div>
            <div className="aw-management-grid">
              {management.map((item) => (
                <Link href={item.href} className="aw-management-card" key={item.href}>
                  <span className={"aw-management-icon " + item.tone}><Icon name={item.icon} /></span>
                  <span className="aw-management-copy"><strong>{item.title}</strong><small>{item.description}</small></span>
                  <span className="aw-management-arrow"><Icon name="arrow" /></span>
                </Link>
              ))}
            </div>
          </section>

          <section className="aw-activity-card">
            <div className="aw-activity-heading">
              <div className="aw-activity-title-icon"><Icon name="audit" /></div>
              <div><h2>Recent activity</h2><p>Keep track of the latest changes across your workspace.</p></div>
              <Link href="/audit" className="aw-view-all">View audit logs <Icon name="arrow" /></Link>
            </div>
            {logs.length === 0 ? (
              <div className="aw-empty-activity">No activity has been recorded yet.</div>
            ) : (
              <div className="aw-table-wrap">
                <table className="aw-activity-table">
                  <thead><tr><th>Date & time</th><th>Action</th><th>Performed by</th><th>Details</th></tr></thead>
                  <tbody>
                    {logs.map((log) => (
                      <tr key={log.id}>
                        <td className="aw-date-cell">{log.createdAt.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                        <td><span className="aw-action-pill">{log.action}</span></td>
                        <td>{log.actor.name}</td>
                        <td>{log.entity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <footer className="aw-footer"><span>© {new Date().getFullYear()} AttendWise</span><span>Smart attendance. Better management.</span></footer>
        </main>
      </div>
    </div>
  );
}
