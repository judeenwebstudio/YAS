"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CustomerAccountActions({ customerId, isActive }: { customerId: string; isActive: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function updateAccount() {
    const action = isActive ? "disable" : "enable";
    if (!window.confirm(`${action === "disable" ? "Disable" : "Enable"} this customer account?`)) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/customers/${customerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Unable to update customer account.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update customer account.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="admin-review-actions">
    <button className={`admin-btn ${isActive ? "admin-btn-danger" : "admin-btn-primary"}`} type="button" disabled={busy} onClick={updateAccount}>
      {busy ? "Updating..." : isActive ? "Disable account" : "Enable account"}
    </button>
    {error ? <p className="form-error" role="alert">{error}</p> : null}
  </div>;
}
