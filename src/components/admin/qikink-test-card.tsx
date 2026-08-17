"use client";

import { useState } from "react";
import { Truck, CheckCircle2, AlertCircle, Loader2, ShieldCheck } from "lucide-react";

export function QikinkTestCard() {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message?: string;
    mode?: string;
    clientId?: string;
    tokenState?: string;
    remainingValiditySeconds?: number;
    error?: string;
  } | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setResult(null);

    try {
      const res = await fetch("/api/admin/qikink/test", {
        method: "POST",
      });

      const data = await res.json();
      setResult(data);
    } catch (err: unknown) {
      setResult({
        success: false,
        error: err instanceof Error ? err.message : "Failed to execute Qikink test.",
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="admin-panel" style={{ marginTop: "24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
        <Truck style={{ width: "32px", height: "32px", color: "var(--blue)" }} />
        <div>
          <h3 style={{ margin: 0, fontSize: "20px", fontWeight: 800 }}>Qikink Sandbox Fulfilment</h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
            Verify official OAuth token authentication with Qikink Sandbox server.
          </p>
        </div>
      </div>

      <div style={{ display: "flex", gap: "12px", alignItems: "center", marginTop: "16px" }}>
        <button
          type="button"
          className="button dark"
          disabled={testing}
          onClick={handleTest}
        >
          {testing ? (
            <>
              <Loader2 className="spinner" /> Testing Sandbox Connection...
            </>
          ) : (
            <>
              <ShieldCheck className="icon-sm" /> Test Qikink Sandbox Connection
            </>
          )}
        </button>
      </div>

      {result && (
        <div
          className={`uploader-alert ${result.success ? "" : "error-alert"}`}
          style={{
            marginTop: "16px",
            background: result.success ? "#f0fdf4" : "#fef2f2",
            borderColor: result.success ? "#bbf7d0" : "#fecaca",
            color: result.success ? "#166534" : "#dc2626",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "8px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {result.success ? <CheckCircle2 className="icon-sm" /> : <AlertCircle className="icon-sm" />}
            <strong>{result.success ? "Connection Verified Successfully" : "Authentication Failed"}</strong>
          </div>
          <p style={{ margin: 0, fontSize: "13px" }}>
            {result.message || result.error}
          </p>
          {result.success && (
            <div style={{ fontSize: "11px", color: "#15803d", display: "flex", gap: "16px", marginTop: "4px" }}>
              <span>Mode: <b>{result.mode}</b></span>
              <span>Client ID: <b>{result.clientId}</b></span>
              <span>Token Status: <b>{result.tokenState}</b></span>
              {typeof result.remainingValiditySeconds === "number" && (
                <span>Cache Expiry: <b>{result.remainingValiditySeconds}s</b></span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
