export const dynamic = "force-dynamic";


import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import StudentCreator from "./student-creator";
import StudentPasswordEditor from "./student-password-editor";

export default async function Students() {
  // Only admin can access student management
  await requireRole(["ADMIN"]);

  // Fetch all students with their user details
  const students = await prisma.student.findMany({
    include: {
      user: true,
    },
    orderBy: {
      rollNo: "asc",
    },
  });

  return (
    <main className="shell">

      {/* Navigation */}
      <a href="/dashboard">← Dashboard</a>

      <h1>Student Management</h1>

      {/* Create Student Form */}
      <StudentCreator />

      {/* Student List */}
      <div className="card">

        <h2>Registered Students</h2>

        <table>
          <thead>
            <tr>
              <th>Roll No.</th>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>Semester</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {students.length > 0 ? (
              students.map((student) => (
                <tr key={student.id}>

                  <td>{student.rollNo}</td>

                  <td>{student.user.name}</td>

                  <td>{student.user.email}</td>

                  <td>{student.department}</td>

                  <td>{student.semester}</td>

                  <td>
                    <StudentPasswordEditor
                      studentId={student.id}
                    />
                  </td>

                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6}>
                  No students registered yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>

      </div>

    </main>
  );
}
