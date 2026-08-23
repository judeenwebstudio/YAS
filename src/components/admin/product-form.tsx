"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ProductImageUploader, UploadedImage } from "./product-image-uploader";
import { ArrowLeft, Save, Loader2, AlertCircle, CheckCircle2, Layers } from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface ProductFormProps {
  initialData?: {
    id: string;
    title: string;
    slug: string;
    sku: string;
    price: number | string;
    salePrice?: number | string | null;
    description: string;
    categoryId: string;
    hsnCode?: string;
    gstRate?: number | string;
    status?: string;
    featured?: boolean;
    newArrival?: boolean;
    bestSeller?: boolean;
    fabric?: string;
    printMethod?: string;
    careInstructions?: string;
    fulfillmentProvider?: "QIKINK" | "GETPRINTX" | "MANUAL";
    qikinkProductId?: string | null;
    qikinkDesignSku?: string | null;
    getprintxProductId?: string | null;
    getprintxDesignSku?: string | null;
    images?: Array<{
      id: string;
      url: string;
      publicId?: string | null;
      width?: number | null;
      height?: number | null;
      alt?: string;
      sortOrder: number;
      isPrimary: boolean;
    }>;
  };
  categories?: Category[];
}

export function ProductForm({ initialData, categories = [] }: ProductFormProps) {
  const router = useRouter();
  const isEditing = Boolean(initialData?.id);

  const [title, setTitle] = useState(initialData?.title ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [sku, setSku] = useState(initialData?.sku ?? "");
  const [price, setPrice] = useState(initialData?.price ? String(initialData.price) : "");
  const [salePrice, setSalePrice] = useState(
    initialData?.salePrice ? String(initialData.salePrice) : ""
  );
  const [categoryId, setCategoryId] = useState(initialData?.categoryId ?? (categories[0]?.id || ""));
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [hsnCode, setHsnCode] = useState(initialData?.hsnCode ?? "6109");
  const [gstRate, setGstRate] = useState(
    initialData?.gstRate ? String(initialData.gstRate) : "5"
  );
  const [status, setStatus] = useState(initialData?.status ?? "ACTIVE");
  const [featured, setFeatured] = useState(initialData?.featured ?? false);
  const [newArrival, setNewArrival] = useState(initialData?.newArrival ?? false);
  const [bestSeller, setBestSeller] = useState(initialData?.bestSeller ?? false);

  // Fulfilment Provider & Print Specs
  const [fulfillmentProvider, setFulfillmentProvider] = useState<"QIKINK" | "GETPRINTX" | "MANUAL">(
    initialData?.fulfillmentProvider ?? "QIKINK"
  );
  const [fabric, setFabric] = useState(initialData?.fabric ?? "100% Combed Cotton");
  const [printMethod, setPrintMethod] = useState(initialData?.printMethod ?? "DTF Print");
  const [careInstructions, setCareInstructions] = useState(
    initialData?.careInstructions ?? "Machine wash cold inside out"
  );
  const qikinkProductId = initialData?.qikinkProductId ?? "";
  const qikinkDesignSku = initialData?.qikinkDesignSku ?? "";
  const [getprintxProductId, setGetprintxProductId] = useState(initialData?.getprintxProductId ?? "");
  const [getprintxDesignSku, setGetprintxDesignSku] = useState(initialData?.getprintxDesignSku ?? "");

  const [images, setImages] = useState<UploadedImage[]>(
    initialData?.images?.map((img) => ({
      id: img.id,
      url: img.url,
      publicId: img.publicId ?? undefined,
      width: img.width ?? undefined,
      height: img.height ?? undefined,
      alt: img.alt,
      sortOrder: img.sortOrder,
      isPrimary: img.isPrimary,
    })) ?? []
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Auto-generate slug from title if creating a new product
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEditing && (!slug || slug === title.toLowerCase().replace(/[^a-z0-9]+/g, "-"))) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[’']/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Check if any image is currently uploading
    const stillUploading = images.some((img) => img.uploading);
    if (stillUploading) {
      setError("Please wait for all image uploads to complete before saving.");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        title,
        slug,
        sku,
        price: Number(price),
        salePrice: salePrice ? Number(salePrice) : undefined,
        categoryId: categoryId || (categories[0]?.id || "cat-men"),
        description: description || `${title} — premium 240 GSM cotton streetwear with signature YAS aesthetic.`,
        hsnCode,
        gstRate: Number(gstRate),
        status,
        featured,
        newArrival,
        bestSeller,
        fulfillmentProvider,
        getprintxProductId: getprintxProductId.trim() || undefined,
        getprintxDesignSku: getprintxDesignSku.trim() || undefined,
        fabric,
        printMethod,
        careInstructions,
        images: images.map((img, idx) => ({
          id: img.id,
          url: img.url,
          publicId: img.publicId,
          width: img.width,
          height: img.height,
          alt: img.alt || title,
          sortOrder: img.sortOrder ?? idx,
          isPrimary: img.isPrimary,
        })),
      };

      const url = isEditing
        ? `/api/admin/products/${initialData?.id}`
        : "/api/admin/products";

      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to save product.");
      }

      setSuccess(isEditing ? "Product updated successfully!" : "Product created successfully!");
      
      setTimeout(() => {
        router.push("/admin/products");
        router.refresh();
      }, 1000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="admin-product-form" onSubmit={handleSubmit}>
      {/* Top Header Bar */}
      <div className="admin-top" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", flexWrap: "wrap", marginBottom: "28px" }}>
        <div>
          <span className="eyebrow">ADMIN CATALOG</span>
          <h1 style={{ margin: "4px 0 0 0" }}>{isEditing ? "Edit Product" : "New Product"}</h1>
        </div>
        <div className="top-buttons" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Link href="/admin/products" className="admin-btn admin-btn-outline">
            <ArrowLeft className="icon-xs" /> Back to Products
          </Link>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="icon-xs animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Save className="icon-xs" /> {isEditing ? "Update Product" : "Create Product"}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Alert Banners */}
      {error && (
        <div className="uploader-alert error">
          <AlertCircle className="icon-sm" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="uploader-alert" style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534" }}>
          <CheckCircle2 className="icon-sm" />
          <span>{success}</span>
        </div>
      )}

      {/* Responsive Form Grid Layout */}
      <div className="form-grid">
        {/* Main Column */}
        <div className="form-main">
          {/* Card 1: Basic Information */}
          <div className="form-card">
            <h3 className="card-title">Basic Information</h3>

            <div className="input-group">
              <label htmlFor="prod-title">Product Title *</label>
              <input
                id="prod-title"
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Look Deeper Graphic T-Shirt"
                required
              />
            </div>

            <div className="input-row">
              <div className="input-group">
                <label htmlFor="prod-slug">URL Slug *</label>
                <input
                  id="prod-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. look-deeper-graphic-tee"
                  required
                />
              </div>

              <div className="input-group">
                <label htmlFor="prod-sku">SKU Code *</label>
                <input
                  id="prod-sku"
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g. BXJ-TEE-001"
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="prod-desc">Product Description</label>
              <textarea
                id="prod-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                placeholder="Describe fabric details, print quality, fit, and styling recommendations..."
              />
            </div>
          </div>

          {/* Card 2: Product Images */}
          <ProductImageUploader images={images} onChange={setImages} />

          {/* Card 3: Pricing & Taxation */}
          <div className="form-card">
            <h3 className="card-title">Pricing & Taxation</h3>
            <div className="input-row">
              <div className="input-group">
                <label htmlFor="prod-price">Regular Price (₹) *</label>
                <input
                  id="prod-price"
                  type="number"
                  step="1"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="999"
                  required
                />
              </div>

              <div className="input-group">
                <label htmlFor="prod-sale-price">Sale Price (₹)</label>
                <input
                  id="prod-sale-price"
                  type="number"
                  step="1"
                  min="0"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  placeholder="799"
                />
              </div>
            </div>

            <div className="input-row">
              <div className="input-group">
                <label htmlFor="prod-hsn">HSN Code</label>
                <input
                  id="prod-hsn"
                  type="text"
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  placeholder="6109"
                />
              </div>

              <div className="input-group">
                <label htmlFor="prod-gst">GST Rate (%)</label>
                <input
                  id="prod-gst"
                  type="number"
                  step="0.5"
                  value={gstRate}
                  onChange={(e) => setGstRate(e.target.value)}
                  placeholder="5"
                />
              </div>
            </div>
          </div>

          {/* Card 4: Fulfilment Provider & Print Specifications */}
          <div className="form-card">
            <h3 className="card-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Layers className="icon-sm" style={{ color: "#2563eb" }} /> Fulfilment Provider & Print Specifications
            </h3>

            <div className="input-group" style={{ marginBottom: "20px" }}>
              <label htmlFor="prod-fulfillment-provider" style={{ fontWeight: 600, color: "#1e293b" }}>Fulfilment Provider</label>
              <select
                id="prod-fulfillment-provider"
                value={fulfillmentProvider}
                onChange={(e) => setFulfillmentProvider(e.target.value as "QIKINK" | "GETPRINTX" | "MANUAL")}
                className="admin-select"
                style={{ padding: "10px 14px", fontSize: "14px", borderRadius: "8px", border: "1px solid #cbd5e1", width: "100%" }}
              >
                <option value="QIKINK">Qikink (POD Auto-Fulfilment)</option>
                <option value="GETPRINTX">GetPrintX (POD Alternate Provider)</option>
                <option value="MANUAL">Manual / In-House Fulfilment</option>
              </select>
            </div>

            <div className="input-row">
              <div className="input-group">
                <label htmlFor="prod-fabric">Fabric / GSM</label>
                <input
                  id="prod-fabric"
                  type="text"
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                  placeholder="e.g. 240 GSM Heavyweight Cotton"
                />
              </div>

              <div className="input-group">
                <label htmlFor="prod-print-method">Print Method</label>
                <input
                  id="prod-print-method"
                  type="text"
                  value={printMethod}
                  onChange={(e) => setPrintMethod(e.target.value)}
                  placeholder="e.g. DTF Print / Screen Print"
                />
              </div>
            </div>

            {fulfillmentProvider === "QIKINK" && (
              <div className="input-row">
                <div className="input-group">
                  <label htmlFor="prod-qikink-id">Qikink Product ID</label>
                  <input
                    id="prod-qikink-id"
                    type="text"
                    value={qikinkProductId || "Not Mapped"}
                    disabled
                    style={{ background: "#f8fafc", color: "#64748b", cursor: "not-allowed" }}
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="prod-design-sku">Design SKU</label>
                  <input
                    id="prod-design-sku"
                    type="text"
                    value={qikinkDesignSku || "Not Mapped"}
                    disabled
                    style={{ background: "#f8fafc", color: "#64748b", cursor: "not-allowed" }}
                  />
                </div>
              </div>
            )}

            {fulfillmentProvider === "GETPRINTX" && (
              <div className="input-row">
                <div className="input-group">
                  <label htmlFor="prod-getprintx-id">GetPrintX Product ID</label>
                  <input
                    id="prod-getprintx-id"
                    type="text"
                    value={getprintxProductId}
                    onChange={(e) => setGetprintxProductId(e.target.value)}
                    placeholder="e.g. GPX-PROD-102"
                    style={{ background: "#fff" }}
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="prod-getprintx-design">GetPrintX Design SKU</label>
                  <input
                    id="prod-getprintx-design"
                    type="text"
                    value={getprintxDesignSku}
                    onChange={(e) => setGetprintxDesignSku(e.target.value)}
                    placeholder="e.g. GPX-DSGN-OVR"
                    style={{ background: "#fff" }}
                  />
                </div>
              </div>
            )}

            <div className="input-group">
              <label htmlFor="prod-care">Care Instructions</label>
              <input
                id="prod-care"
                type="text"
                value={careInstructions}
                onChange={(e) => setCareInstructions(e.target.value)}
                placeholder="e.g. Cold wash inside out, do not iron directly on print"
              />
            </div>
          </div>
        </div>

        {/* Sidebar Column */}
        <div className="form-sidebar">
          {/* Card 1: Organization */}
          <div className="form-card">
            <h3 className="card-title">Organization</h3>

            <div className="input-group">
              <label htmlFor="prod-category">Category</label>
              <select
                id="prod-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {categories.length > 0 ? (
                  categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="cat-men">Men</option>
                    <option value="cat-women">Women</option>
                    <option value="cat-oversized">Oversized T-Shirts</option>
                  </>
                )}
              </select>
            </div>

            <div className="input-group">
              <label htmlFor="prod-status">Catalog Status</label>
              <select
                id="prod-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="ACTIVE">Active (Live in Store)</option>
                <option value="DRAFT">Draft (Hidden)</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
          </div>

          {/* Card 2: Badges & Merchandising */}
          <div className="form-card">
            <h3 className="card-title">Badges & Merchandising</h3>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
              />
              Featured Product
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={newArrival}
                onChange={(e) => setNewArrival(e.target.checked)}
              />
              New Arrival
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={bestSeller}
                onChange={(e) => setBestSeller(e.target.checked)}
              />
              Best Seller
            </label>
          </div>
        </div>
      </div>

      {/* Bottom Action Footer */}
      <div className="form-footer">
        <Link href="/admin/products" className="admin-btn admin-btn-outline">
          <ArrowLeft className="icon-xs" /> Cancel & Back
        </Link>
        <button type="submit" className="admin-btn admin-btn-primary" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="icon-xs animate-spin" /> Saving...
            </>
          ) : (
            <>
              <Save className="icon-xs" /> {isEditing ? "Update Product" : "Create Product"}
            </>
          )}
        </button>
      </div>
    </form>
  );
}

