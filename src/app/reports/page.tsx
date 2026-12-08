
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SendAttendanceEmailButton from "@/components/reports/SendAttendanceEmailButton";
export const dynamic = "force-dynamic";
export default async function Reports() {
  const user = await requireRole(["ADMIN", "FACULTY"]);

  const isAdmin = user.role === "ADMIN";

  const students = await prisma.student.findMany({
    include: {
      user: true,
      attendance: true,
    },
  });

  const rows = students.map((student) => {
    const total = student.attendance.length;

    const present = student.attendance.filter(
      (attendance) => attendance.status !== "ABSENT"
    ).length;

    const percentage = total
      ? Math.round((present / total) * 100)
      : 0;

    return {
      ...student,
      total,
      percentage,
    };
  });

  return (
    <main className="shell">
      <a href="/dashboard">← Dashboard</a>

      <h1>Attendance reports & risk insights</h1>

      <p className="muted">
        Risk rule: below 75% attendance is flagged.
        LATE currently counts as attended.
      </p>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Roll no.</th>
              <th>Student</th>
              <th>Classes recorded</th>
              <th>Attendance</th>
              <th>Insight</th>
              {isAdmin && <th>Action</th>}
            </tr>
          </thead>

          <tbody>
            {rows.map((student) => {
              const hasNoRecords = student.total === 0;
              const hasShortage =
                !hasNoRecords && student.percentage < 75;

              return (
                <tr key={student.id}>
                  <td>{student.rollNo}</td>

                  <td>{student.user.name}</td>

                  <td>{student.total}</td>

                  <td>
                    {hasNoRecords
                      ? "No data"
                      : `${student.percentage}%`}
                  </td>

                  <td>
                    <span className="pill">
                      {hasNoRecords
                        ? "No data"
                        : hasShortage
                          ? "Shortage risk"
                          : "On track"}
                    </span>
                  </td>

                  {isAdmin && (
                    <td>
                      {hasShortage ? (
                        <SendAttendanceEmailButton
                          studentId={student.id}
                        />
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
