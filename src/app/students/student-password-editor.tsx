
"use client";

import { useState } from "react";

export default function StudentPasswordEditor({
  studentId,
}: {
  studentId: string;
}) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function updatePassword(e: React.FormEvent) {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/students/${studentId}/password`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ password }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error);
        return;
      }

      setMessage("Password updated successfully!");
      setPassword("");
    } catch {
      setMessage("Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        className="button"
        type="button"
        onClick={() => {
          setOpen(!open);
          setMessage("");
        }}
      >
        {open ? "Cancel" : "Edit Password"}
      </button>

      {open && (
        <form
          onSubmit={updatePassword}
          className="card"
          style={{ marginTop: "10px", minWidth: "220px" }}
        >
          <input
            className="input"
            type="password"
            placeholder="Enter new password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button
            className="button"
            type="submit"
            disabled={loading}
          >
            {loading ? "Updating..." : "Update Password"}
          </button>

          {message && <p>{message}</p>}
        </form>
      )}
    </div>
  );
}
