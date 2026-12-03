
"use client";

import { useEffect, useState } from "react";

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

        // Start with no status selected.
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

  const unmarkedCount = students.length - presentCount - absentCount - lateCount;

  return (
    <main className="min-h-screen bg-[#0b0d14] px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">

        <header>
          <h1 className="text-3xl font-bold">
            Mark Attendance
          </h1>

          <p className="mt-2 text-slate-400">
            Select a subject and mark attendance for its students.
          </p>
        </header>

        {/* Subject and Date */}
        <section className="grid gap-5 rounded-xl border border-slate-700 bg-slate-900 p-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Select Subject
            </label>

            <select
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setMessage("");
                setError("");
              }}
              disabled={loadingSubjects}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500"
            >
              <option value="">
                {loadingSubjects ? "Loading subjects..." : "Choose subject"}
              </option>

              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.code} - {subject.name} (Semester {subject.semester})
                </option>
              ))}
            </select>

            {!loadingSubjects && subjects.length === 0 && (
              <p className="mt-2 text-sm text-yellow-400">
                No subjects are assigned or available.
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Attendance Date
            </label>

            <input
              type="date"
              value={date}
              max={new Date().toLocaleDateString("en-CA")}
              onChange={(e) => {
                setDate(e.target.value);
                setMessage("");
                setError("");
              }}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500"
            />
          </div>
        </section>

        {/* Messages */}
        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {message && (
          <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300">
            {message}
          </div>
        )}

        {/* Student Roster */}
        {subjectId && (
          <section className="space-y-5 rounded-xl border border-slate-700 bg-slate-900 p-5">

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">
                  Student List
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  {students.length} student(s) found
                </p>
              </div>

              {students.length > 0 && !loadingStudents && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => markAll("PRESENT")}
                    className="rounded-lg bg-green-600/20 px-3 py-2 text-xs font-medium text-green-400 hover:bg-green-600/30"
                  >
                    Mark All Present
                  </button>

                  <button
                    type="button"
                    onClick={() => markAll("ABSENT")}
                    className="rounded-lg bg-red-600/20 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-600/30"
                  >
                    Mark All Absent
                  </button>
                </div>
              )}
            </div>

            {loadingStudents ? (
              <p className="py-8 text-center text-slate-400">
                Loading students...
              </p>
            ) : students.length === 0 ? (
              <p className="py-8 text-center text-slate-400">
                No students found for this subject's semester.
              </p>
            ) : (
              <>
                {/* Summary */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg bg-slate-800 p-3">
                    <p className="text-xs text-slate-400">Total</p>
                    <p className="mt-1 text-xl font-bold">{students.length}</p>
                  </div>

                  <div className="rounded-lg bg-green-500/10 p-3">
                    <p className="text-xs text-green-400">Present</p>
                    <p className="mt-1 text-xl font-bold text-green-400">
                      {presentCount}
                    </p>
                  </div>

                  <div className="rounded-lg bg-red-500/10 p-3">
                    <p className="text-xs text-red-400">Absent</p>
                    <p className="mt-1 text-xl font-bold text-red-400">
                      {absentCount}
                    </p>
                  </div>

                  <div className="rounded-lg bg-yellow-500/10 p-3">
                    <p className="text-xs text-yellow-400">Unmarked</p>
                    <p className="mt-1 text-xl font-bold text-yellow-400">
                      {unmarkedCount}
                    </p>
                  </div>
                </div>

                {/* Attendance Table */}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="border-b border-slate-700 text-slate-400">
                      <tr>
                        <th className="px-4 py-3">Roll No.</th>
                        <th className="px-4 py-3">Student Name</th>
                        <th className="px-4 py-3">Attendance Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {students.map((student) => (
                        <tr
                          key={student.id}
                          className="border-b border-slate-800 hover:bg-slate-800/50"
                        >
                          <td className="px-4 py-4 font-medium">
                            {student.rollNo}
                          </td>

                          <td className="px-4 py-4">
                            {student.name}
                          </td>

                          <td className="px-4 py-4">
                            <select
                              value={attendance[student.id] ?? ""}
                              onChange={(e) =>
                                updateAttendance(
                                  student.id,
                                  e.target.value as AttendanceStatus | ""
                                )
                              }
                              className="w-full max-w-[180px] rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-blue-500"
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
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-700 pt-5">
                  <p className="text-sm text-slate-400">
                    {students.length - unmarkedCount} of {students.length} marked
                  </p>

                  <button
                    type="button"
                    onClick={submitAttendance}
                    disabled={saving || loadingStudents || unmarkedCount > 0}
                    className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? "Saving Attendance..." : "Submit Attendance"}
                  </button>
                </div>
              </>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
