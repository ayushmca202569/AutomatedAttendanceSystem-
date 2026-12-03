import Link from "next/link";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
export default async function Home() {
  const user = await getSession();
  if (user) redirect(user.role === "STUDENT" ? "/student" : "/dashboard");
  return <main className="shell"><div className="card"><h1>AttendWise</h1><p className="muted">Attendance management, reporting and student risk insights.</p><Link className="button" href="/login">Sign in</Link></div></main>;
}