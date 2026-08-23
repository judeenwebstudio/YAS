"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Edit3, Trash2, Plus, ExternalLink, ImageIcon, CheckCircle2, AlertTriangle, X, Loader2, Archive } from "lucide-react";
import { inr } from "@/lib/catalog";

interface ProductItem {
  id: string;
  title: string;
  slug: string;
  sku: string;
  price: number | string;
  salePrice?: number | string | null;
  status: string;
  fulfillmentProvider?: string;
  category?: { name: string } | null;
  images: Array<{
    id: string;
    url: string;
    isPrimary: boolean;
    sortOrder: number;
  }>;
}

export function ProductListTable({ initialProducts, title = "All Products" }: { initialProducts: ProductItem[]; title?: string }) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkLoading, setIsBulkLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "warning" | "error"; text: string } | null>(null);

  // Single Delete Confirmation Modal state
  const [confirmModal, setConfirmModal] = useState<{ id: string; title: string } | null>(null);

  // Bulk Action Confirmation Modal state
  const [bulkConfirmModal, setBulkConfirmModal] = useState<{ action: "archive" | "delete"; count: number } | null>(null);

  // Header checkbox indeterminate state ref
  const headerCheckboxRef = useRef<HTMLInputElement>(null);

  const allSelected = products.length > 0 && products.every((p) => selectedIds.includes(p.id));
  const someSelected = selectedIds.length > 0;
  const isIndeterminate = someSelected && !allSelected;

  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = isIndeterminate;
    }
  }, [isIndeterminate]);

  const handleToggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const executeDelete = async (id: string, title: string) => {
    setDeletingId(id);
    setMessage(null);
    setConfirmModal(null);

    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "DELETE",
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to delete product.");
      }

      if (data.archived) {
        setProducts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status: "ARCHIVED" } : p))
        );
        setMessage({
          type: "warning",
          text: data.message || `Product "${title}" has order history and was safely archived instead of deleted.`,
        });
      } else {
        setProducts((prev) => prev.filter((p) => p.id !== id));
        setMessage({
          type: "success",
          text: data.message || `Deleted "${title}" successfully.`,
        });
      }

      setSelectedIds((prev) => prev.filter((itemId) => itemId !== id));
      router.refresh();
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to delete product";
      setMessage({ type: "error", text: errorMsg });
    } finally {
      setDeletingId(null);
    }
  };

  const executeBulkAction = async (action: "archive" | "delete") => {
    if (selectedIds.length === 0) return;

    setIsBulkLoading(true);
    setMessage(null);
    setBulkConfirmModal(null);

    try {
      const res = await fetch("/api/admin/products/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productIds: selectedIds,
          action,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to execute bulk action.");
      }

      if (action === "archive") {
        const archivedSet = new Set(selectedIds);
        setProducts((prev) =>
          prev.map((p) => (archivedSet.has(p.id) ? { ...p, status: "ARCHIVED" } : p))
        );
        setMessage({
          type: "success",
          text: data.message || `${selectedIds.length} product(s) archived successfully.`,
        });
      } else {
        const summary = data.summary || {};
        const isPartial = summary.archived > 0;
        
        // Refresh products list from server or update state locally
        if (summary.deleted > 0) {
          router.refresh();
        }

        setMessage({
          type: isPartial ? "warning" : "success",
          text: data.message || `Bulk delete processed. Selected: ${selectedIds.length}`,
        });
      }

      setSelectedIds([]);
      router.refresh();
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to process bulk operation";
      setMessage({ type: "error", text: errorMsg });
    } finally {
      setIsBulkLoading(false);
    }
  };

  return (
    <div className="product-table-wrapper">
      <div className="table-top-actions">
        <div>
          <h3>{title} ({products.length})</h3>
          <p>Manage product catalog, pricing, and Cloudinary product image uploads.</p>
        </div>
        <div className="top-buttons">
          <Link className="admin-btn admin-btn-outline" href="/admin/products/import-qikink">
            IMPORT / MAP QIKINK PRODUCT
          </Link>
          <Link className="admin-btn admin-btn-primary" href="/admin/products/new">
            <Plus className="icon-sm" /> + NEW PRODUCT
          </Link>
        </div>
      </div>

      {message && (
        <div
          className="uploader-alert"
          style={{
            background: message.type === "success" ? "#f0fdf4" : message.type === "warning" ? "#fffbeb" : "#fef2f2",
            border: `1px solid ${message.type === "success" ? "#bbf7d0" : message.type === "warning" ? "#fef08a" : "#fecaca"}`,
            color: message.type === "success" ? "#166534" : message.type === "warning" ? "#854d0e" : "#991b1b",
            marginBottom: "16px",
            padding: "12px 16px",
            borderRadius: "6px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {message.type === "success" ? (
              <CheckCircle2 className="icon-sm" />
            ) : (
              <AlertTriangle className="icon-sm" />
            )}
            <span>{message.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage(null)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}
          >
            <X className="icon-xs" />
          </button>
        </div>
      )}

      {/* Bulk Action Toolbar */}
      {selectedIds.length > 0 && (
        <div
          className="bulk-toolbar"
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "10px 16px",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ fontSize: "14px", fontWeight: 600, color: "#334155" }}>
            {selectedIds.length} {selectedIds.length === 1 ? "product" : "products"} selected
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              type="button"
              className="admin-btn admin-btn-outline"
              style={{ fontSize: "13px", padding: "6px 12px", display: "inline-flex", alignItems: "center", gap: "4px" }}
              disabled={isBulkLoading}
              onClick={() => setBulkConfirmModal({ action: "archive", count: selectedIds.length })}
            >
              {isBulkLoading ? <Loader2 className="icon-xs animate-spin" /> : <Archive className="icon-xs" />}
              Archive Selected
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-danger"
              style={{ fontSize: "13px", padding: "6px 12px", display: "inline-flex", alignItems: "center", gap: "4px" }}
              disabled={isBulkLoading}
              onClick={() => setBulkConfirmModal({ action: "delete", count: selectedIds.length })}
            >
              {isBulkLoading ? <Loader2 className="icon-xs animate-spin" /> : <Trash2 className="icon-xs" />}
              Delete Selected
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-outline"
              style={{ fontSize: "13px", padding: "6px 12px", color: "#64748b" }}
              disabled={isBulkLoading}
              onClick={() => setSelectedIds([])}
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}

      {products.length === 0 ? (
        <div className="empty-table">
          <ImageIcon className="icon-lg" />
          <h4>No products found</h4>
          <p>Get started by creating your first product with Cloudinary image uploads.</p>
          <Link href="/admin/products/new" className="admin-btn admin-btn-primary" style={{ marginTop: "12px" }}>
            + Create New Product
          </Link>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: "40px", textAlign: "center" }}>
                  <input
                    type="checkbox"
                    ref={headerCheckboxRef}
                    checked={allSelected}
                    onChange={handleToggleSelectAll}
                    aria-label="Select all visible products"
                    style={{ cursor: "pointer", width: "16px", height: "16px" }}
                  />
                </th>
                <th style={{ width: "64px" }}>IMAGE</th>
                <th>PRODUCT TITLE</th>
                <th>SKU</th>
                <th>CATEGORY</th>
                <th>PRICE</th>
                <th>STATUS</th>
                <th style={{ textAlign: "right" }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const primaryImage =
                  p.images.find((img) => img.isPrimary)?.url ||
                  p.images[0]?.url ||
                  "/products/product-1.svg";

                const displayPrice = Number(p.price);
                const displaySalePrice = p.salePrice ? Number(p.salePrice) : null;
                const isSelected = selectedIds.includes(p.id);

                return (
                  <tr key={p.id} style={{ background: isSelected ? "#f8fafc" : undefined }}>
                    <td style={{ textAlign: "center" }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelectOne(p.id)}
                        aria-label={`Select ${p.title}`}
                        style={{ cursor: "pointer", width: "16px", height: "16px" }}
                      />
                    </td>
                    <td>
                      <div className="table-thumb">
                        <Image
                          src={primaryImage}
                          alt={p.title}
                          fill
                          unoptimized
                          sizes="48px"
                          style={{ objectFit: "cover" }}
                        />
                        {p.images.length > 1 && (
                          <span className="count-badge">+{p.images.length - 1}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="table-product-info">
                        <strong>{p.title}</strong>
                        <small>{p.slug}</small>
                      </div>
                    </td>
                    <td>
                      <code className="sku-code">{p.sku}</code>
                    </td>
                    <td>
                      <span className="cat-name">{p.category?.name || "Streetwear"}</span>
                    </td>
                    <td>
                      <div className="table-price">
                        <strong>{inr(displaySalePrice ?? displayPrice)}</strong>
                        {displaySalePrice && <del>{inr(displayPrice)}</del>}
                      </div>
                    </td>
                    <td>
                      <span className={`status-pill ${p.status.toLowerCase()}`}>
                        {p.status}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link
                          href={`/admin/products/edit/${p.id}`}
                          className="action-btn edit-btn"
                          title="Edit Product & Images"
                        >
                          <Edit3 className="icon-xs" /> Edit
                        </Link>
                        <Link
                          href={`/product/${p.slug}`}
                          target="_blank"
                          className="action-btn view-btn"
                          title="View on storefront"
                        >
                          <ExternalLink className="icon-xs" /> View
                        </Link>
                        <button
                          type="button"
                          className="action-btn delete-btn"
                          title="Delete or Archive Product"
                          disabled={deletingId === p.id || isBulkLoading}
                          onClick={() => setConfirmModal({ id: p.id, title: p.title })}
                        >
                          {deletingId === p.id ? (
                            <Loader2 className="icon-xs animate-spin" />
                          ) : (
                            <Trash2 className="icon-xs" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Single Delete Confirmation Modal */}
      {confirmModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              maxWidth: "480px",
              width: "100%",
              padding: "24px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
              <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "#fef2f2", color: "#dc2626", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <AlertTriangle style={{ width: "20px", height: "20px" }} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "#0f172a" }}>Delete product?</h3>
                <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>Confirm product deletion or archival</p>
              </div>
            </div>

            <p style={{ fontSize: "14px", color: "#334155", lineHeight: "1.5", marginBottom: "20px" }}>
              Are you sure you want to delete <strong>&quot;{confirmModal.title}&quot;</strong>?
              <br />
              <br />
              • If this product has <strong>no customer order history</strong>, it will be permanently deleted along with its variants and images.
              <br />
              • If this product has <strong>existing customer orders</strong>, it will automatically be <strong>archived</strong> to preserve order records.
            </p>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
              <button
                type="button"
                className="admin-btn admin-btn-outline"
                onClick={() => setConfirmModal(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-danger"
                onClick={() => executeDelete(confirmModal.id, confirmModal.title)}
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Action Confirmation Modal */}
      {bulkConfirmModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              maxWidth: "480px",
              width: "100%",
              padding: "24px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
              <div
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "50%",
                  background: bulkConfirmModal.action === "archive" ? "#fffbeb" : "#fef2f2",
                  color: bulkConfirmModal.action === "archive" ? "#d97706" : "#dc2626",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {bulkConfirmModal.action === "archive" ? (
                  <Archive style={{ width: "20px", height: "20px" }} />
                ) : (
                  <AlertTriangle style={{ width: "20px", height: "20px" }} />
                )}
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "#0f172a" }}>
                  {bulkConfirmModal.action === "archive"
                    ? `Archive ${bulkConfirmModal.count} selected product(s)?`
                    : `Delete ${bulkConfirmModal.count} selected product(s)?`}
                </h3>
                <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                  Confirm bulk catalog operation
                </p>
              </div>
            </div>

            <p style={{ fontSize: "14px", color: "#334155", lineHeight: "1.5", marginBottom: "20px" }}>
              {bulkConfirmModal.action === "archive" ? (
                <>
                  Selected products will be set to <strong>ARCHIVED</strong>. They will be hidden from storefront listings, while stock quantities, order history, and Qikink mappings remain intact.
                </>
              ) : (
                <>
                  Are you sure you want to delete these <strong>{bulkConfirmModal.count}</strong> selected products?
                  <br />
                  <br />
                  • Products with <strong>no order or inventory history</strong> will be permanently deleted.
                  <br />
                  • Products with <strong>existing orders or inventory adjustments</strong> will automatically be <strong>archived</strong> to preserve records.
                </>
              )}
            </p>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
              <button
                type="button"
                className="admin-btn admin-btn-outline"
                disabled={isBulkLoading}
                onClick={() => setBulkConfirmModal(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={bulkConfirmModal.action === "archive" ? "admin-btn admin-btn-primary" : "admin-btn admin-btn-danger"}
                disabled={isBulkLoading}
                onClick={() => executeBulkAction(bulkConfirmModal.action)}
              >
                {isBulkLoading && <Loader2 className="icon-xs animate-spin" style={{ marginRight: "6px" }} />}
                {bulkConfirmModal.action === "archive" ? "Confirm Archive" : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

