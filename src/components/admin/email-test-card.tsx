"use client";

import { useState } from "react";
import { Mail, CheckCircle2, AlertCircle, Loader2, Send } from "lucide-react";

export function EmailTestCard({ defaultRecipient = "" }: { defaultRecipient?: string }) {
  const [recipient, setRecipient] = useState(defaultRecipient);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    recipient?: string;
    messageId?: string;
    message?: string;
    error?: string;
  } | null>(null);

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipient || !recipient.includes("@")) {
      setResult({
        success: false,
        error: "Please enter a valid recipient email address.",
      });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/admin/email/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ recipient: recipient.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        setResult({
          success: false,
          error: data.error || `HTTP ${res.status}: Failed to send test email`,
        });
      } else {
        setResult(data);
      }
    } catch (err: unknown) {
      setResult({
        success: false,
        error: err instanceof Error ? err.message : "Network error: Failed to dispatch test email",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-content-card">
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
        <Mail style={{ width: "32px", height: "32px", color: "var(--blue, #2563eb)", flexShrink: 0 }} />
        <div>
          <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>Send Test Email</h2>
          <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
            Test production-ready Resend transactional email integration and view safe message IDs.
          </p>
        </div>
      </div>

      <form onSubmit={handleSendTestEmail} style={{ display: "flex", flexDirection: "column", gap: "16px", maxWidth: "480px" }}>
        <div>
          <label htmlFor="test-email-recipient" style={{ display: "block", fontSize: "11px", fontWeight: 800, marginBottom: "8px", color: "#475569", letterSpacing: "0.06em", textTransform: "uppercase" }}>
            RECIPIENT EMAIL ADDRESS
          </label>
          <input
            id="test-email-recipient"
            type="email"
            placeholder="e.g. admin@example.com or customer@example.com"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            disabled={loading}
            required
            style={{
              width: "100%",
              padding: "12px 16px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#0f172a",
              fontSize: "14px",
            }}
          />
        </div>

        <div>
          <button
            type="submit"
            className="admin-btn admin-btn-primary"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="spinner" style={{ width: "16px", height: "16px" }} />
                Sending Test Email...
              </>
            ) : (
              <>
                <Send style={{ width: "16px", height: "16px" }} />
                Send Test Email
              </>
            )}
          </button>
        </div>
      </form>

      {result && (
        <div
          className={`uploader-alert ${result.success ? "" : "error-alert"}`}
          style={{
            marginTop: "20px",
            background: result.success ? "#f0fdf4" : "#fef2f2",
            borderColor: result.success ? "#bbf7d0" : "#fecaca",
            color: result.success ? "#166534" : "#dc2626",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "8px",
            padding: "16px 20px",
            borderRadius: "8px",
            border: "1px solid",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {result.success ? <CheckCircle2 style={{ width: "18px", height: "18px" }} /> : <AlertCircle style={{ width: "18px", height: "18px" }} />}
            <strong style={{ fontSize: "14px" }}>{result.success ? "Test Email Dispatched Successfully" : "Email Dispatch Failed"}</strong>
          </div>
          <p style={{ margin: 0, fontSize: "13px" }}>
            {result.success
              ? `Test email sent to ${result.recipient || recipient}.`
              : result.error}
          </p>
          {result.success && result.messageId && (
            <div style={{ fontSize: "12px", color: "#15803d", display: "flex", gap: "12px", marginTop: "4px" }}>
              <span>Resend Provider Message ID: <b style={{ fontFamily: "monospace" }}>{result.messageId}</b></span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
