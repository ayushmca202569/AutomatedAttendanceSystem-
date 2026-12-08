export const dynamic = "force-dynamic";

import Link from "next/link";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Home() {
  const user = await getSession();

  // Redirect authenticated users according to their role
  if (user) {
    redirect(user.role === "STUDENT" ? "/student" : "/dashboard");
  }

  // Redirect unauthenticated users to login
  redirect("/login");
}
