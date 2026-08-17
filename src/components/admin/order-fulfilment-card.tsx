"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Truck, CheckCircle2, AlertCircle, Loader2, ArrowUpRight, RefreshCw, ExternalLink } from "lucide-react";

interface OrderItemInfo {
  id: string;
  title: string;
  sku: string;
  qikinkSku?: string | null;
  quantity: number;
}

interface FulfilmentRecordInfo {
  id: string;
  externalOrderId?: string | null;
  status: string;
  rawProviderStatus?: string | null;
  lastSyncAt?: string | Date | null;
  lastError?: string | null;
  updatedAt?: string | Date | null;
}

interface ShipmentInfo {
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  courier?: string | null;
  status?: string | null;
}

interface OrderFulfilmentCardProps {
  orderId: string;
  orderNumber: string;
  paymentMethod: string;
  paymentStatus: string;
  codStatus: string;
  orderStatus: string;
  items: OrderItemInfo[];
  fulfilmentRecord?: FulfilmentRecordInfo | null;
  shipment?: ShipmentInfo | null;
  providerMode: "mock" | "sandbox" | "live";
}

export function OrderFulfilmentCard({
  orderId,
  paymentMethod,
  paymentStatus,
  codStatus,
  orderStatus,
  items,
  fulfilmentRecord: initialRecord,
  shipment: initialShipment,
  providerMode,
}: OrderFulfilmentCardProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [record, setRecord] = useState<FulfilmentRecordInfo | null | undefined>(initialRecord);
  const [shipment, setShipment] = useState<ShipmentInfo | null | undefined>(initialShipment);
  const [error, setError] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  useEffect(() => { setRecord(initialRecord); }, [initialRecord]);
  useEffect(() => { setShipment(initialShipment); }, [initialShipment]);

  const missingSkuItems = items.filter((i) => !i.qikinkSku);
  const allSkusMapped = missingSkuItems.length === 0;

  let isEligible = true;
  let eligibilityReason = "";

  if (orderStatus === "CANCELLED") {
    isEligible = false;
    eligibilityReason = "Order is cancelled.";
  } else if (record?.externalOrderId || ["QUEUED", "SUBMITTED", "PROCESSING", "IN_PRODUCTION", "READY_TO_SHIP", "SHIPPED", "IN_TRANSIT", "DELIVERED"].includes(record?.status ?? "")) {
    isEligible = false;
    eligibilityReason = record?.externalOrderId
      ? `Already submitted (Qikink Order ID: ${record.externalOrderId}).`
      : "Qikink submission is already active.";
  } else if (paymentMethod === "COD") {
    if (codStatus === "REJECTED") {
      isEligible = false;
      eligibilityReason = "COD order was rejected.";
    } else if (codStatus !== "APPROVED") {
      isEligible = false;
      eligibilityReason = "COD order requires admin approval first.";
    }
  } else if (paymentStatus !== "PAID") {
    isEligible = false;
    eligibilityReason = "Prepaid order payment is not verified.";
  }

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    setSyncMessage(null);

    try {
      const res = await fetch(`/api/admin/orders/${orderId}/fulfil`, {
        method: "POST",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Fulfilment submission failed.");
      }

      setSyncMessage(data.externalOrderId ? `Submitted as Qikink order ${data.externalOrderId}.` : "Submission accepted.");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setError(null);
    setSyncMessage(null);

    try {
      const res = await fetch(`/api/admin/orders/${orderId}/fulfilment/sync`, {
        method: "POST",
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to sync status from Qikink.");
      }

      setRecord((prev) =>
        prev
          ? {
              ...prev,
              status: data.fulfilmentStatus,
              rawProviderStatus: data.rawProviderStatus,
              lastSyncAt: data.lastSyncAt,
              lastError: null,
            }
          : null
      );

      if (data.trackingNumber || data.trackingUrl) {
        setShipment({
          trackingNumber: data.trackingNumber,
          trackingUrl: data.trackingUrl,
          status: data.fulfilmentStatus,
        });
      }

      setSyncMessage(data.changed ? "Status synced and updated successfully!" : "Status synced. No changes found.");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sync failed.");
    } finally {
      setSyncing(false);
    }
  };

  const status = record?.status || (allSkusMapped ? "NOT_SUBMITTED" : "NEEDS_SKU_MAPPING");

  return (
    <div className="form-card" style={{ marginTop: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 className="card-title" style={{ margin: 0, border: "none", padding: 0 }}>
          <Truck className="icon-sm" style={{ display: "inline", marginRight: "8px" }} />
          Qikink {providerMode === "live" ? "Live" : providerMode === "sandbox" ? "Sandbox" : "Mock"} Fulfilment
        </h3>
        <span className={`status-pill ${status.toLowerCase()}`}>
          {status}
        </span>
      </div>

      {/* SKU Mapping Status */}
      <div style={{ marginTop: "12px", background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
        <h4 style={{ margin: "0 0 8px 0", fontSize: "13px", fontWeight: 700, color: "#334155" }}>
          My Products Store SKU Status ({items.length - missingSkuItems.length}/{items.length} Verified)
        </h4>
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          {items.map((item) => (
            <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px" }}>
              <span>
                <strong>{item.title}</strong> <code>({item.sku})</code> × {item.quantity}
              </span>
              {item.qikinkSku ? (
                <span style={{ color: "#166534", fontWeight: 700, display: "flex", alignItems: "center", gap: "4px" }}>
                  <CheckCircle2 className="icon-xs" /> <code>{item.qikinkSku}</code>
                </span>
              ) : (
                <span style={{ color: "#dc2626", fontWeight: 700, display: "flex", alignItems: "center", gap: "4px" }}>
                  <AlertCircle className="icon-xs" /> Missing verified Store SKU
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Fulfilment Record Summary */}
      {record?.externalOrderId && (
        <div className="uploader-alert" style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", flexDirection: "column", alignItems: "flex-start", gap: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <CheckCircle2 className="icon-sm" />
            <strong>Submitted to Qikink (ID: {record.externalOrderId})</strong>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "8px", width: "100%", fontSize: "12px" }}>
            <div>Provider: <b>Qikink</b></div>
            <div>Raw Status: <b>{record.rawProviderStatus || "Submitted"}</b></div>
            <div>Mapped Status: <b>{record.status}</b></div>
            <div>Last Synced: <b>{record.lastSyncAt ? new Date(record.lastSyncAt).toLocaleString() : "Never"}</b></div>
          </div>

          {/* Tracking info if present */}
          {(shipment?.trackingNumber || shipment?.trackingUrl) && (
            <div style={{ borderTop: "1px solid #bbf7d0", paddingTop: "8px", width: "100%", display: "flex", gap: "16px", alignItems: "center", fontSize: "12px" }}>
              {shipment.trackingNumber && (
                <span>Tracking AWB: <b>{shipment.trackingNumber}</b></span>
              )}
              {shipment.trackingUrl && (
                <a
                  href={shipment.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#15803d", fontWeight: 700, display: "flex", alignItems: "center", gap: "4px" }}
                >
                  Track Shipment <ExternalLink className="icon-xs" />
                </a>
              )}
            </div>
          )}

          <div style={{ marginTop: "4px" }}>
            <button
              type="button"
              className="button dark"
              style={{ fontSize: "12px", padding: "6px 12px" }}
              disabled={syncing}
              onClick={handleSync}
            >
              {syncing ? <Loader2 className="spinner" /> : <RefreshCw className="icon-xs" />} Sync Qikink Status
            </button>
          </div>
        </div>
      )}

      {syncMessage && (
        <p style={{ fontSize: "12px", color: "#166534", marginTop: "8px" }}>
          ✓ {syncMessage}
        </p>
      )}

      {(error || record?.lastError) && (
        <div className="uploader-alert error-alert">
          <AlertCircle className="icon-sm" />
          <div>
            <strong>Fulfilment Error Details</strong>
            <p style={{ margin: "2px 0 0 0", fontSize: "12px" }}>{error || record?.lastError}</p>
          </div>
        </div>
      )}

      {/* Submit Action */}
      {!record?.externalOrderId && (
        <div style={{ marginTop: "8px" }}>
          <button
            type="button"
            className="button dark"
            disabled={submitting || !isEligible || !allSkusMapped}
            onClick={handleSubmit}
          >
            {submitting ? (
              <>
                <Loader2 className="spinner" /> Submitting to Qikink...
              </>
            ) : (
              <>
                <ArrowUpRight className="icon-sm" /> {record?.status === "FAILED" ? "Retry Qikink Submission" : "Send to Qikink"}
              </>
            )}
          </button>
          {!isEligible && (
            <p style={{ fontSize: "11px", color: "#94a3b8", marginTop: "6px" }}>
              {eligibilityReason}
            </p>
          )}
          {isEligible && !allSkusMapped && (
            <p style={{ fontSize: "11px", color: "#dc2626", marginTop: "6px" }}>
              Cannot submit: One or more line items are missing a verified Qikink My Products Store SKU.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
