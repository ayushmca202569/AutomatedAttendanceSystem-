export const dynamic = "force-dynamic";

import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import FacultyCreator from "./faculty-creator";
export default async function FacultyPage() {
  await requireRole(["ADMIN"]);
  const faculty = await prisma.faculty.findMany({ include: { user: true }, orderBy: { employeeCode: "asc" } });
  return <main className="shell"><a href="/dashboard">← Dashboard</a><h1>Faculty management</h1><FacultyCreator />
    <div className="card"><table><thead><tr><th>Employee code</th><th>Name</th><th>Email</th><th>Department</th></tr></thead>
    <tbody>{faculty.map(f => <tr key={f.id}><td>{f.employeeCode}</td><td>{f.user.name}</td><td>{f.user.email}</td><td>{f.department}</td></tr>)}</tbody></table></div>
  </main>;
}