
"use client";

import { useState } from "react";

interface Props {
  studentId: string;
}

export default function SendAttendanceEmailButton({
  studentId,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState<boolean | null>(null);

  async function handleSendEmail() {
    const confirmed = window.confirm(
      "Are you sure you want to send an attendance warning email to this student?"
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");
    setSuccess(null);

    try {
      const response = await fetch(
        "/api/admin/attendance-shortage-email",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ studentId }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to send email."
        );
      }

      setSuccess(true);
      setMessage(result.message || "Email sent successfully.");
    } catch (error) {
      setSuccess(false);
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleSendEmail}
        disabled={loading}
        className="btn"
      >
        {loading ? "Sending..." : "Send Email"}
      </button>

      {message && (
        <p
          role="status"
          style={{
            marginTop: "6px",
            fontSize: "12px",
            color: success ? "#16a34a" : "#dc2626",
            maxWidth: "220px",
          }}
        >
          {message}
        </p>
      )}
    </div>
  );
}
