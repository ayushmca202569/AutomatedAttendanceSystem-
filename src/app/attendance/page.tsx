
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./Attendance.module.css";
export const dynamic = "force-dynamic";
type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE";

type Subject = {
  id: string;
  code: string;
  name: string;
  semester: number;
};

type Student = {
  id: string;
  rollNo: string;
  name: string;
};

type AttendanceApiResponse = {
  subjects?: Subject[];
  students?: Student[];
  message?: string;
};

const navigationItems = [
  { label: "Dashboard", href: "/dashboard", icon: "⌂" },
  { label: "Students", href: "/students", icon: "♟" },
  { label: "Faculty", href: "/faculty", icon: "♟" },
  { label: "Subjects", href: "/subjects", icon: "▤" },
  { label: "Timetable", href: "/timetable", icon: "▦" },
  { label: "Attendance", href: "/attendance", icon: "✓" },
  { label: "Reports", href: "/reports", icon: "▥" },
  { label: "Audit logs", href: "/audit", icon: "◷" },
];

export default function AttendancePage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  const [subjectId, setSubjectId] = useState("");
  const [date, setDate] = useState(
    new Date().toLocaleDateString("en-CA")
  );

  const [attendance, setAttendance] = useState<
    Record<string, AttendanceStatus | "">
  >({});

  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load subjects when the page opens.
  useEffect(() => {
    async function loadSubjects() {
      try {
        const response = await fetch("/api/attendance", {
          cache: "no-store",
        });

        const result: AttendanceApiResponse = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to load subjects.");
        }

        setSubjects(result.subjects ?? []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoadingSubjects(false);
      }
    }

    loadSubjects();
  }, []);

  // Load students whenever the selected subject changes.
  useEffect(() => {
    if (!subjectId) {
      setStudents([]);
      setAttendance({});
      return;
    }

    const controller = new AbortController();

    async function loadStudents() {
      setLoadingStudents(true);
      setError("");
      setMessage("");

      try {
        const response = await fetch(
          `/api/attendance?subjectId=${encodeURIComponent(subjectId)}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result: AttendanceApiResponse = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to load students.");
        }

        const loadedStudents = result.students ?? [];

        setStudents(loadedStudents);

        const initialAttendance: Record<string, AttendanceStatus | ""> = {};

        loadedStudents.forEach((student) => {
          initialAttendance[student.id] = "";
        });

        setAttendance(initialAttendance);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error ? err.message : "Failed to load students."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingStudents(false);
        }
      }
    }

    loadStudents();

    return () => controller.abort();
  }, [subjectId]);

  function updateAttendance(
    studentId: string,
    status: AttendanceStatus | ""
  ) {
    setAttendance((previous) => ({
      ...previous,
      [studentId]: status,
    }));
  }

  function markAll(status: AttendanceStatus) {
    const updated: Record<string, AttendanceStatus | ""> = {};

    students.forEach((student) => {
      updated[student.id] = status;
    });

    setAttendance(updated);
  }

  async function submitAttendance() {
    setError("");
    setMessage("");

    if (!subjectId) {
      setError("Please select a subject.");
      return;
    }

    if (!date) {
      setError("Please select an attendance date.");
      return;
    }

    if (students.length === 0) {
      setError("No students available for this subject.");
      return;
    }

    const unmarkedStudents = students.filter(
      (student) => !attendance[student.id]
    );

    if (unmarkedStudents.length > 0) {
      setError(
        `Please mark attendance for all students. ${unmarkedStudents.length} student(s) are still unmarked.`
      );
      return;
    }

    const records = students.map((student) => ({
      studentId: student.id,
      status: attendance[student.id] as AttendanceStatus,
    }));

    setSaving(true);

    try {
      const response = await fetch("/api/attendance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subjectId,
          date,
          records,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to save attendance.");
      }

      setMessage(
        `${result.message} ${result.savedCount} record(s) saved.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save attendance."
      );
    } finally {
      setSaving(false);
    }
  }

  const presentCount = Object.values(attendance).filter(
    (status) => status === "PRESENT"
  ).length;

  const absentCount = Object.values(attendance).filter(
    (status) => status === "ABSENT"
  ).length;

  const lateCount = Object.values(attendance).filter(
    (status) => status === "LATE"
  ).length;

  const unmarkedCount =
    students.length - presentCount - absentCount - lateCount;

  const selectedSubject = subjects.find(
    (subject) => subject.id === subjectId
  );

  return (
    <main className={styles.dashboard}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <Link href="/dashboard" className={styles.brand}>
          <div className={styles.brandLogo}>◆</div>

          <div>
            <h1>AttendWise</h1>
            <p>Admin Portal</p>
          </div>
        </Link>

        <div className={styles.navigation}>
          <p className={styles.navCaption}>WORKSPACE</p>

          {navigationItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.navItem} ${
                item.href === "/attendance" ? styles.activeNav : ""
              }`}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </div>

        <div className={styles.sidebarTip}>
          <div className={styles.tipIcon}>✦</div>
          <h3>Track every lecture!</h3>
          <p>
            Keep attendance records accurate and help students stay on track
            with their academic progress.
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
            <div className={styles.profileAvatar}>A</div>

            <div className={styles.profileText}>
              <strong>Attendance Workspace</strong>
              <span>Admin Portal</span>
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
              <span className={styles.eyebrow}>ATTENDWISE MANAGEMENT</span>
              <h2>Mark Attendance</h2>
              <p>
                Record and manage daily student attendance for each subject.
              </p>
            </div>

            <Link href="/dashboard" className={styles.backButton}>
              <span>←</span>
              Back to Dashboard
            </Link>
          </div>

          {/* Intro banner */}
          <section className={styles.welcomeBanner}>
            <div className={styles.welcomeContent}>
              <span className={styles.welcomeEyebrow}>
                ATTENDANCE MANAGEMENT
              </span>
              <h2>Record today's attendance</h2>
              <p>
                Select a subject, choose the attendance date and update each
                student's attendance status.
              </p>
            </div>

            <div className={styles.welcomeDecoration}>
              <span>✓</span>
              <span>▤</span>
              <span>◷</span>
            </div>
          </section>

          {/* Subject and date selection */}
          <section className={styles.selectionPanel}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.eyebrow}>SESSION DETAILS</span>
                <h2>Attendance information</h2>
                <p>Select the subject and date for this attendance session.</p>
              </div>
            </div>

            <div className={styles.selectionGrid}>
              <div className={styles.formGroup}>
                <label htmlFor="subject">Select Subject</label>

                <select
                  id="subject"
                  value={subjectId}
                  onChange={(e) => {
                    setSubjectId(e.target.value);
                    setMessage("");
                    setError("");
                  }}
                  disabled={loadingSubjects}
                  className={styles.formControl}
                >
                  <option value="">
                    {loadingSubjects ? "Loading subjects..." : "Choose subject"}
                  </option>

                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.code} - {subject.name} (Semester{" "}
                      {subject.semester})
                    </option>
                  ))}
                </select>

                {!loadingSubjects && subjects.length === 0 && (
                  <p className={styles.warningText}>
                    No subjects are assigned or available.
                  </p>
                )}
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="attendanceDate">Attendance Date</label>

                <input
                  id="attendanceDate"
                  type="date"
                  value={date}
                  max={new Date().toLocaleDateString("en-CA")}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setMessage("");
                    setError("");
                  }}
                  className={styles.formControl}
                />
              </div>
            </div>
          </section>

          {/* Messages */}
          {error && (
            <div className={styles.errorMessage}>
              <span>!</span>
              {error}
            </div>
          )}

          {message && (
            <div className={styles.successMessage}>
              <span>✓</span>
              {message}
            </div>
          )}

          {/* Student roster */}
          {subjectId && (
            <section className={styles.rosterPanel}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.eyebrow}>STUDENT RECORDS</span>
                  <h2>Student Attendance</h2>
                  <p>
                    {selectedSubject
                      ? `${selectedSubject.code} · ${selectedSubject.name}`
                      : "Selected subject"}{" "}
                    · {students.length} student(s) found
                  </p>
                </div>

                {students.length > 0 && !loadingStudents && (
                  <div className={styles.bulkActions}>
                    <button
                      type="button"
                      onClick={() => markAll("PRESENT")}
                      className={styles.markPresentButton}
                    >
                      Mark All Present
                    </button>

                    <button
                      type="button"
                      onClick={() => markAll("ABSENT")}
                      className={styles.markAbsentButton}
                    >
                      Mark All Absent
                    </button>
                  </div>
                )}
              </div>

              {loadingStudents ? (
                <div className={styles.emptyState}>
                  <div className={styles.loader} />
                  <p>Loading students...</p>
                </div>
              ) : students.length === 0 ? (
                <div className={styles.emptyState}>
                  <span className={styles.emptyIcon}>▤</span>
                  <h3>No students found</h3>
                  <p>
                    No students were found for this subject's semester.
                  </p>
                </div>
              ) : (
                <>
                  {/* Summary */}
                  <div className={styles.statsGrid}>
                    <article className={`${styles.statCard} ${styles.total}`}>
                      <span className={styles.statLabel}>Total Students</span>
                      <strong>{students.length}</strong>
                      <span className={styles.statDescription}>
                        Enrolled students
                      </span>
                    </article>

                    <article
                      className={`${styles.statCard} ${styles.present}`}
                    >
                      <span className={styles.statLabel}>Present</span>
                      <strong>{presentCount}</strong>
                      <span className={styles.statDescription}>
                        Marked present
                      </span>
                    </article>

                    <article
                      className={`${styles.statCard} ${styles.absent}`}
                    >
                      <span className={styles.statLabel}>Absent</span>
                      <strong>{absentCount}</strong>
                      <span className={styles.statDescription}>
                        Marked absent
                      </span>
                    </article>

                    <article className={`${styles.statCard} ${styles.late}`}>
                      <span className={styles.statLabel}>Late</span>
                      <strong>{lateCount}</strong>
                      <span className={styles.statDescription}>
                        Marked late
                      </span>
                    </article>

                    <article
                      className={`${styles.statCard} ${styles.unmarked}`}
                    >
                      <span className={styles.statLabel}>Unmarked</span>
                      <strong>{unmarkedCount}</strong>
                      <span className={styles.statDescription}>
                        Awaiting status
                      </span>
                    </article>
                  </div>

                  {/* Attendance table */}
                  <div className={styles.tableWrapper}>
                    <table className={styles.attendanceTable}>
                      <thead>
                        <tr>
                          <th>Roll No.</th>
                          <th>Student Name</th>
                          <th>Attendance Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {students.map((student) => (
                          <tr key={student.id}>
                            <td className={styles.rollNumber}>
                              {student.rollNo}
                            </td>

                            <td>{student.name}</td>

                            <td>
                              <select
                                value={attendance[student.id] ?? ""}
                                onChange={(e) =>
                                  updateAttendance(
                                    student.id,
                                    e.target.value as AttendanceStatus | ""
                                  )
                                }
                                className={`${styles.statusSelect} ${
                                  attendance[student.id]
                                    ? styles[
                                        attendance[
                                          student.id
                                        ]!.toLowerCase() as
                                          | "present"
                                          | "absent"
                                          | "late"
                                      ]
                                    : ""
                                }`}
                              >
                                <option value="">Select status</option>
                                <option value="PRESENT">Present</option>
                                <option value="ABSENT">Absent</option>
                                <option value="LATE">Late</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Submit */}
                  <div className={styles.submitSection}>
                    <div>
                      <strong>
                        {students.length - unmarkedCount} of {students.length}{" "}
                        marked
                      </strong>
                      <p>
                        {unmarkedCount > 0
                          ? `${unmarkedCount} student(s) still need an attendance status.`
                          : "All students have been marked."}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={submitAttendance}
                      disabled={
                        saving || loadingStudents || unmarkedCount > 0
                      }
                      className={styles.submitButton}
                    >
                      {saving ? "Saving Attendance..." : "Submit Attendance"}
                      <span>→</span>
                    </button>
                  </div>
                </>
              )}
            </section>
          )}

          {!subjectId && !loadingSubjects && (
            <section className={styles.emptySelection}>
              <span>▤</span>
              <h3>Select a subject to get started</h3>
              <p>
                Choose a subject above to load its students and mark their
                attendance.
              </p>
            </section>
          )}

          <footer className={styles.footer}>
            <span>AttendWise · Admin Portal</span>
            <span>Attendance Management & Analytics</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
