"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CodReviewActions({ orderId, codStatus, disabled }: { orderId: string; codStatus: string; disabled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const review = async (action: "APPROVED" | "REJECTED") => {
    if (action === "REJECTED" && !window.confirm("Reject this COD order and restore its reserved stock? This is only allowed before Qikink submission.")) return;
    setBusy(true); setError("");
    const response = await fetch(`/api/admin/orders/${orderId}/cod`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, reason: action === "REJECTED" ? "COD rejected by admin" : undefined }),
    });
    const data = await response.json();
    if (!response.ok) setError(data.error ?? "COD review failed");
    else router.refresh();
    setBusy(false);
  };

  return <div className="admin-review-actions">
    <p>COD review: <span className={`status-pill ${codStatus.toLowerCase()}`}>{codStatus}</span></p>
    {codStatus === "PENDING_REVIEW" && !disabled && <div><button className="admin-btn admin-btn-primary" disabled={busy} onClick={() => void review("APPROVED")}>Approve COD</button><button className="admin-btn admin-btn-danger" disabled={busy} onClick={() => void review("REJECTED")}>Reject COD & Restore Stock</button></div>}
    {error && <p className="checkout-error">{error}</p>}
  </div>;
}
