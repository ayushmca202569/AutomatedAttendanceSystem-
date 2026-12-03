 "use client";
import { useState } from "react";
export default function FacultyCreator() {
  const [message, setMessage] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const response = await fetch("/api/faculty", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    const data = await response.json();
    setMessage(response.ok ? `Created ${data.email}. Temporary password: ${data.temporaryPassword}` : data.error);
    if (response.ok) location.reload();
  }
  return <form className="card" onSubmit={submit}><h2>Create faculty account</h2>
    <input className="input" name="name" placeholder="Full name" required />
    <input className="input" name="email" type="email" placeholder="Email" required />
    <input className="input" name="employeeCode" placeholder="Employee code" required />
    <input className="input" name="department" placeholder="Department" defaultValue="Computer Science" required />
    <button className="button">Create faculty</button>{message && <p>{message}</p>}
  </form>;
}