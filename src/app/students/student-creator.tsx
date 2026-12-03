
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function StudentCreator() {
  const router = useRouter();

  const [msg, setMsg] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [createdAccount, setCreatedAccount] = useState<{
    email: string;
    password: string;
  } | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));

    setLoading(true);
    setMsg("");
    setCreatedAccount(null);

    try {
      const response = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        setMsg(result.error || "Failed to create student");
        return;
      }

      setCreatedAccount({
        email: result.email,
        password: result.temporaryPassword,
      });

      setMsg("Student account created successfully!");

      setPassword("");
      form.reset();
      router.refresh();

    } catch {
      setMsg("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <form onSubmit={submit}>
        <h2>Create student</h2>

        <input
          className="input"
          name="name"
          placeholder="Full name"
          required
        />

        <input
          className="input"
          name="email"
          type="email"
          placeholder="Email"
          required
        />

        <input
          className="input"
          name="rollNo"
          placeholder="Roll number"
          required
        />

        <input
          className="input"
          name="department"
          placeholder="Department"
          defaultValue="Computer Science"
          required
        />

        <input
          className="input"
          name="semester"
          type="number"
          min="1"
          max="12"
          defaultValue="1"
          required
        />

        <label>Password (optional)</label>

        <div style={{ display: "flex", gap: "8px" }}>
          <input
            className="input"
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder="Set custom password or leave empty"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            style={{ flex: 1 }}
          />

          <button
            type="button"
            className="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{ margin: "7px 0 14px" }}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        <p className="muted">
          Leave empty to generate a temporary password automatically.
          Minimum 8 characters for a custom password.
        </p>

        <button
          className="button"
          type="submit"
          disabled={loading}
        >
          {loading ? "Creating..." : "Create account"}
        </button>

        {msg && <p>{msg}</p>}
      </form>

      {createdAccount && (
        <div className="card" style={{ borderColor: "#667eea" }}>
          <h3>Student credentials</h3>

          <p>
            <strong>Email:</strong> {createdAccount.email}
          </p>

          <p>
            <strong>Password:</strong>
          </p>

          <code>{createdAccount.password}</code>

          <button
            type="button"
            className="button"
            style={{ display: "block", marginTop: "12px" }}
            onClick={() =>
              navigator.clipboard.writeText(
                `Email: ${createdAccount.email}\nPassword: ${createdAccount.password}`
              )
            }
          >
            Copy credentials
          </button>

          <p className="muted">
            Save these credentials securely. The password cannot be
            retrieved from the database after this screen is closed.
          </p>
        </div>
      )}
    </div>
  );
}
