
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function Audit() {
  await requireRole(["ADMIN"]);

  const logs = await prisma.auditLog.findMany({
    take: 100,
    orderBy: {
      createdAt: "desc",
    },
    include: {
      actor: true,
    },
  });

  return (
    <main className="shell">
      <a href="/dashboard">← Dashboard</a>

      <h1>Audit log</h1>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Details</th>
            </tr>
          </thead>

          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td>{log.createdAt.toLocaleString()}</td>
                <td>{log.actor.name}</td>
                <td>{log.action}</td>
                <td>{log.entity}</td>
                <td>{JSON.stringify(log.details)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
