"use client";

import { useState } from "react";
import { Search, Loader2, CheckCircle2, Truck, Package, Clock, ExternalLink, AlertTriangle } from "lucide-react";

interface OrderTrackingData {
  success: boolean;
  orderNumber: string;
  createdAt: string;
  orderStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  fulfilmentStatus: string;
  rawProviderStatus?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  courier?: string | null;
  lastSyncAt?: string | null;
  items: Array<{ id: string; title: string; quantity: number; sku: string }>;
}

const TIMELINE_STAGES = [
  { key: "CONFIRMED", label: "Order Confirmed", icon: CheckCircle2 },
  { key: "PROCESSING", label: "Processing", icon: Clock },
  { key: "IN_PRODUCTION", label: "In Production", icon: Package },
  { key: "READY_TO_SHIP", label: "Ready to Ship", icon: Package },
  { key: "SHIPPED", label: "Shipped", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: CheckCircle2 },
] as const;

function getStageIndex(fulfilmentStatus: string, orderStatus: string): number {
  if (orderStatus === "CANCELLED" || fulfilmentStatus === "CANCELLED") return -1;

  switch (fulfilmentStatus) {
    case "DELIVERED":
      return 5;
    case "SHIPPED":
    case "IN_TRANSIT":
      return 4;
    case "READY_TO_SHIP":
      return 3;
    case "IN_PRODUCTION":
      return 2;
    case "PROCESSING":
    case "SUBMITTED":
    case "QUEUED":
      return 1;
    default:
      return 0; // Order Confirmed
  }
}

export function CustomerOrderTracker() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phoneOrEmail, setPhoneOrEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<OrderTrackingData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !phoneOrEmail.trim()) return;

    setLoading(true);
    setError(null);
    setData(null);

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          phoneOrEmail: phoneOrEmail.trim(),
        }),
      });

      const resData = await res.json();
      if (!res.ok || !resData.success) {
        throw new Error(resData.error || "Order not found.");
      }

      setData(resData);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to track order.");
    } finally {
      setLoading(false);
    }
  };

  const activeStageIndex = data ? getStageIndex(data.fulfilmentStatus, data.orderStatus) : 0;
  const isCancelled = data?.orderStatus === "CANCELLED" || data?.fulfilmentStatus === "CANCELLED";
  const isRto = data?.fulfilmentStatus === "RTO" || data?.fulfilmentStatus === "RETURNED";

  return (
    <div style={{ maxWidth: "720px", margin: "24px auto" }}>
      <form onSubmit={handleTrack} className="form" style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 200px" }}>
          <input
            type="text"
            placeholder="YAS order number"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            required
            style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
          />
        </div>
        <div style={{ flex: "1 1 200px" }}>
          <input
            type="text"
            placeholder="Phone number or email"
            value={phoneOrEmail}
            onChange={(e) => setPhoneOrEmail(e.target.value)}
            required
            style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
          />
        </div>
        <button type="submit" className="button dark" disabled={loading} style={{ height: "46px" }}>
          {loading ? <Loader2 className="spinner" /> : <Search className="icon-sm" />} Track order
        </button>
      </form>

      {error && (
        <div className="uploader-alert error-alert" style={{ marginTop: "20px" }}>
          <AlertTriangle className="icon-sm" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <div className="admin-panel" style={{ marginTop: "24px", padding: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", borderBottom: "1px solid #e2e8f0", paddingBottom: "16px" }}>
            <div>
              <span className="eyebrow" style={{ fontSize: "11px", letterSpacing: "1px" }}>YAS ORDER TRACKING</span>
              <h2 style={{ margin: "4px 0 0 0", fontSize: "24px", fontWeight: 800 }}>Order #{data.orderNumber}</h2>
            </div>
            <span className={`status-pill ${data.fulfilmentStatus.toLowerCase()}`}>
              {isCancelled ? "CANCELLED" : isRto ? "RETURNED" : data.fulfilmentStatus}
            </span>
          </div>

          {/* Special Status Alerts */}
          {isCancelled && (
            <div className="uploader-alert error-alert" style={{ marginTop: "16px" }}>
              <AlertTriangle className="icon-sm" />
              <span>This order has been cancelled.</span>
            </div>
          )}

          {isRto && (
            <div className="uploader-alert error-alert" style={{ marginTop: "16px" }}>
              <AlertTriangle className="icon-sm" />
              <span>Order has been marked for Return to Origin (RTO).</span>
            </div>
          )}

          {/* Timeline */}
          {!isCancelled && !isRto && (
            <div style={{ margin: "28px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", position: "relative" }}>
                {/* Connecting Line */}
                <div
                  style={{
                    position: "absolute",
                    top: "16px",
                    left: "24px",
                    right: "24px",
                    height: "3px",
                    background: "#e2e8f0",
                    zIndex: 1,
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${(activeStageIndex / (TIMELINE_STAGES.length - 1)) * 100}%`,
                      background: "var(--blue, #2563eb)",
                      transition: "width 0.4s ease",
                    }}
                  />
                </div>

                {TIMELINE_STAGES.map((stage, index) => {
                  const isCompleted = index <= activeStageIndex;
                  const isCurrent = index === activeStageIndex;
                  const StageIcon = stage.icon;

                  return (
                    <div
                      key={stage.key}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        zIndex: 2,
                        flex: 1,
                        textAlign: "center",
                      }}
                    >
                      <div
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "50%",
                          background: isCompleted ? "var(--blue, #2563eb)" : "#ffffff",
                          border: `3px solid ${isCompleted ? "var(--blue, #2563eb)" : "#cbd5e1"}`,
                          color: isCompleted ? "#ffffff" : "#94a3b8",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 700,
                          fontSize: "14px",
                          boxShadow: isCurrent ? "0 0 0 4px rgba(37, 99, 235, 0.2)" : "none",
                        }}
                      >
                        <StageIcon style={{ width: "18px", height: "18px" }} />
                      </div>
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: isCurrent ? 800 : isCompleted ? 600 : 400,
                          color: isCompleted ? "#0f172a" : "#94a3b8",
                          marginTop: "8px",
                        }}
                      >
                        {stage.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tracking Details & AWB */}
          {(data.trackingNumber || data.trackingUrl) && (
            <div style={{ marginTop: "24px", background: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
              <div>
                {data.trackingNumber && (
                  <p style={{ margin: 0, fontSize: "14px", fontWeight: 700, color: "#1e293b" }}>
                    Tracking Number: <code style={{ background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }}>{data.trackingNumber}</code>
                  </p>
                )}
                {data.courier && <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#475569" }}>Courier: <strong>{data.courier}</strong></p>}
                {data.lastSyncAt && (
                  <p style={{ margin: "4px 0 0 0", fontSize: "11px", color: "#64748b" }}>
                    Last status sync: {new Date(data.lastSyncAt).toLocaleString()}
                  </p>
                )}
              </div>

              {data.trackingUrl && (
                <a
                  href={data.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="button dark"
                  style={{ display: "inline-flex", alignItems: "center", gap: "6px", textDecoration: "none" }}
                >
                  Track Shipment <ExternalLink className="icon-xs" />
                </a>
              )}
            </div>
          )}

          {/* Order Items */}
          <div style={{ marginTop: "20px" }}>
            <h4 style={{ fontSize: "14px", fontWeight: 700, margin: "0 0 10px 0", color: "#334155" }}>
              Items in this Order ({data.items.length})
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {data.items.map((item) => (
                <div key={item.id} style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", padding: "8px 0", borderBottom: "1px dashed #e2e8f0" }}>
                  <span><strong>{item.title}</strong> × {item.quantity}</span>
                  <span style={{ color: "#64748b" }}><code>{item.sku}</code></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
