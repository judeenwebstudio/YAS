"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ProductImageUploader, UploadedImage } from "./product-image-uploader";
import { ArrowLeft, Save, Loader2, AlertCircle, CheckCircle2, Sparkles, Plus, Trash2, Info } from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface VariantRow {
  size: string;
  colour: string;
  sku: string;
  qikinkSku: string;
  qikinkProductSku?: string;
  costPrice: number;
  sellingPrice: number;
  active: boolean;
}

interface QikinkProductMappingFormProps {
  categories?: Category[];
}

export function QikinkProductMappingForm({ categories = [] }: QikinkProductMappingFormProps) {
  const router = useRouter();

  const menCategory = categories.find((c) => c.name.toLowerCase() === "men" || c.name.toLowerCase().includes("men"))?.id ?? categories[0]?.id ?? "";

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState(menCategory);
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("799");
  const [salePrice, setSalePrice] = useState("1299");
  const [colour, setColour] = useState("Olive Green off white");
  const [qikinkProductId, setQikinkProductId] = useState("");
  const [designSku, setDesignSku] = useState("p2");
  const [status, setStatus] = useState<"DRAFT" | "ACTIVE">("DRAFT");
  const [images, setImages] = useState<UploadedImage[]>([]);

  const [variants, setVariants] = useState<VariantRow[]>([
    { size: "XS", colour: "Olive Green off white", sku: "BXJ-UOsRgHs-OgOw-XS", qikinkProductSku: "UOsRgHs-OgOw-XS", qikinkSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCU", costPrice: 378, sellingPrice: 799, active: true },
    { size: "S", colour: "Olive Green off white", sku: "BXJ-UOsRgHs-OgOw-S", qikinkProductSku: "UOsRgHs-OgOw-S", qikinkSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCf", costPrice: 378, sellingPrice: 799, active: true },
    { size: "M", colour: "Olive Green off white", sku: "BXJ-UOsRgHs-OgOw-M", qikinkProductSku: "UOsRgHs-OgOw-M", qikinkSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCY", costPrice: 378, sellingPrice: 799, active: true },
    { size: "L", colour: "Olive Green off white", sku: "BXJ-UOsRgHs-OgOw-L", qikinkProductSku: "UOsRgHs-OgOw-L", qikinkSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCZ", costPrice: 378, sellingPrice: 799, active: true },
    { size: "XL", colour: "Olive Green off white", sku: "BXJ-UOsRgHs-OgOw-XL", qikinkProductSku: "UOsRgHs-OgOw-XL", qikinkSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCa", costPrice: 378, sellingPrice: 799, active: true },
    { size: "XXL", colour: "Olive Green off white", sku: "BXJ-UOsRgHs-OgOw-XXL", qikinkProductSku: "UOsRgHs-OgOw-XXL", qikinkSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCb", costPrice: 378, sellingPrice: 799, active: true },
  ]);

  const [saving, setSaving] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  const handlePrefillSample = () => {
    setTitle("Unisex Oversized Raglan");
    setSlug("unisex-oversized-raglan");
    setDescription("Premium 100% heavy cotton unisex oversized raglan streetwear T-Shirt with high-density print.");
    setPrice("799");
    setSalePrice("1299");
    setColour("Olive Green off white");
    setDesignSku("p2");
    setQikinkProductId("");
    if (menCategory) setCategoryId(menCategory);
    setValidationErrors([]);

    setVariants([
      { size: "XS", colour: "Olive Green off white", sku: "BXJ-UOsRgHs-OgOw-XS", qikinkProductSku: "UOsRgHs-OgOw-XS", qikinkSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCU", costPrice: 378, sellingPrice: 799, active: true },
      { size: "S", colour: "Olive Green off white", sku: "BXJ-UOsRgHs-OgOw-S", qikinkProductSku: "UOsRgHs-OgOw-S", qikinkSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCf", costPrice: 378, sellingPrice: 799, active: true },
      { size: "M", colour: "Olive Green off white", sku: "BXJ-UOsRgHs-OgOw-M", qikinkProductSku: "UOsRgHs-OgOw-M", qikinkSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCY", costPrice: 378, sellingPrice: 799, active: true },
      { size: "L", colour: "Olive Green off white", sku: "BXJ-UOsRgHs-OgOw-L", qikinkProductSku: "UOsRgHs-OgOw-L", qikinkSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCZ", costPrice: 378, sellingPrice: 799, active: true },
      { size: "XL", colour: "Olive Green off white", sku: "BXJ-UOsRgHs-OgOw-XL", qikinkProductSku: "UOsRgHs-OgOw-XL", qikinkSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCa", costPrice: 378, sellingPrice: 799, active: true },
      { size: "XXL", colour: "Olive Green off white", sku: "BXJ-UOsRgHs-OgOw-XXL", qikinkProductSku: "UOsRgHs-OgOw-XXL", qikinkSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCb", costPrice: 378, sellingPrice: 799, active: true },
    ]);
  };

  const handleVariantChange = (index: number, field: keyof VariantRow, value: string | number | boolean) => {
    setVariants((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddVariant = () => {
    const defaultSize = "M";
    setVariants((prev) => [
      ...prev,
      {
        size: defaultSize,
        colour: colour || "Default",
        sku: `BXJ-${qikinkProductId || "PROD"}-${defaultSize}-${Date.now().toString().slice(-4)}`,
        qikinkProductSku: `${qikinkProductId || "PROD"}-${defaultSize}`,
        qikinkSku: "",
        costPrice: 378,
        sellingPrice: Number(price) || 799,
        active: true,
      },
    ]);
  };

  const handleRemoveVariant = (index: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = (): { errors: string[]; blocking: boolean } => {
    const errors: string[] = [];

    if (!title.trim()) {
      errors.push("Product Title is required");
    }

    const currentSlug = slug.trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!currentSlug) {
      errors.push("Slug is required");
    }

    if (!categoryId) {
      errors.push("Category is required");
    }

    if (!qikinkProductId.trim()) {
      errors.push("Qikink Product ID is required before final save");
    }

    const validImages = images.filter((img) => !img.uploading && !img.error);

    // Rule: Publish requires at least 1 image, Draft allows 0 images with notice
    if (status === "ACTIVE" && validImages.length === 0) {
      errors.push("At least one uploaded product image is required to publish product immediately to storefront.");
    }

    const activeVariants = variants.filter((v) => v.active);
    if (activeVariants.length === 0) {
      errors.push("At least one active variant is required");
    }

    const missingSkus = activeVariants.filter((v) => !v.qikinkSku.trim()).map((v) => v.size);
    if (missingSkus.length > 0) {
      errors.push(`Variant size(s) [${missingSkus.join(", ")}] require a Qikink SKU for fulfilment`);
    }

    return { errors, blocking: errors.length > 0 };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(null);

    const { errors, blocking } = validateForm();

    if (blocking) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors([]);
    setSaving(true);

    const generatedSlug = slug.trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const activeVariants = variants.filter((v) => v.active);
    const validImages = images.filter((img) => !img.uploading && !img.error);

    try {
      const qikinkIdStr = String(qikinkProductId).trim();
      const payload = {
        title: title.trim(),
        slug: generatedSlug,
        sku: `BXJ-${qikinkIdStr || "PROD"}-${Date.now().toString().slice(-4)}`,
        hsnCode: "6109",
        gstRate: 5,
        categoryId,
        description: description.trim() || `Design SKU: ${designSku}. Colour: ${colour}. Qikink Product ID: ${qikinkIdStr}.`,
        price: Number(price),
        salePrice: salePrice ? Number(salePrice) : undefined,
        status,
        fabric: "240 GSM heavy cotton",
        printMethod: "High-Density DTF / Screen",
        careInstructions: "Machine wash cold inside out, dry in shade.",
        images: validImages.map((img, idx) => ({
          url: img.url,
          publicId: img.publicId,
          width: img.width,
          height: img.height,
          alt: img.alt || title,
          sortOrder: idx,
          isPrimary: img.isPrimary,
        })),
        variants: activeVariants.map((v) => ({
          size: v.size,
          colour: v.colour || colour,
          sku: v.sku.trim() || `BXJ-${v.qikinkSku.trim()}`,
          qikinkSku: v.qikinkSku.trim(),
          qikinkProductSku: v.qikinkProductSku?.trim() || null,
          stock: 100,
          inStock: true,
        })),
      };

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to map Qikink product.");
      }

      setSuccess(`Product "${data.title}" mapped and saved successfully with ${activeVariants.length} Qikink variants!`);
      setTimeout(() => {
        router.push("/admin/products");
        router.refresh();
      }, 1500);
    } catch (err: unknown) {
      setValidationErrors([err instanceof Error ? err.message : "An error occurred while mapping the product."]);
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    height: "42px",
    padding: "10px 14px",
    borderRadius: "6px",
    border: "1px solid #cbd5e1",
    background: "#ffffff",
    color: "#0f172a",
    fontSize: "14px",
    boxSizing: "border-box",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "13px",
    fontWeight: 600,
    color: "#0f172a",
    marginBottom: "6px",
  };

  const validUploadedCount = images.filter((img) => !img.uploading && !img.error).length;

  return (
    <div className="product-form-container" style={{ maxWidth: "1100px", margin: "0 auto", paddingBottom: "40px" }}>
      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <Link href="/admin/products" style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#64748b", textDecoration: "none", fontSize: "13px", fontWeight: 600, marginBottom: "8px" }}>
            <ArrowLeft style={{ width: "16px", height: "16px" }} /> Back to Products
          </Link>
          <h2 style={{ margin: "4px 0 0 0", fontSize: "24px", fontWeight: 800, color: "#0f172a" }}>Import / Map Qikink Product</h2>
          <p style={{ margin: "4px 0 0 0", color: "#64748b", fontSize: "14px" }}>
            Map official Qikink print-on-demand catalogue SKUs directly to YAS variants.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrefillSample}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 16px",
            borderRadius: "6px",
            border: "1px solid #cbd5e1",
            background: "#ffffff",
            color: "#0f172a",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
            boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
          }}
        >
          <Sparkles style={{ width: "16px", height: "16px", color: "#2563eb" }} /> PREFILL SAMPLE (UNISEX OVERSIZED RAGLAN)
        </button>
      </div>

      {/* Recommended Image Banner for Drafts */}
      {status === "DRAFT" && validUploadedCount === 0 && (
        <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", padding: "12px 18px", borderRadius: "8px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "10px", color: "#1e40af", fontSize: "13px" }}>
          <Info style={{ width: "18px", height: "18px", flexShrink: 0 }} />
          <span>Product image is recommended before publishing. Draft save is permitted without images.</span>
        </div>
      )}

      {/* Validation Message Alerts */}
      {validationErrors.length > 0 && (
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", padding: "16px 20px", borderRadius: "8px", marginBottom: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#dc2626", fontWeight: 700, marginBottom: "8px" }}>
            <AlertCircle style={{ width: "18px", height: "18px" }} />
            <span>Please resolve the following before saving:</span>
          </div>
          <ul style={{ margin: 0, paddingLeft: "24px", color: "#b91c1c", fontSize: "13px", lineHeight: "1.6" }}>
            {validationErrors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {success && (
        <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", padding: "16px 20px", borderRadius: "8px", marginBottom: "24px", display: "flex", alignItems: "center", gap: "10px" }}>
          <CheckCircle2 style={{ width: "20px", height: "20px" }} />
          <span style={{ fontSize: "14px", fontWeight: 600 }}>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* Section: Qikink Product Details */}
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
          <h3 style={{ margin: "0 0 20px 0", fontSize: "18px", fontWeight: 700, color: "#0f172a", borderBottom: "1px solid #f1f5f9", paddingBottom: "12px" }}>
            Qikink Product Details
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {/* Row 1: Product Title & YAS Slug */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "18px" }}>
              <div>
                <label htmlFor="product-title" style={labelStyle}>Product Title *</label>
                <input
                  id="product-title"
                  type="text"
                  placeholder="e.g. Unisex Oversized Raglan"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!slug) {
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
                    }
                  }}
                  style={inputStyle}
                />
              </div>

              <div>
                <label htmlFor="product-slug" style={labelStyle}>YAS Slug *</label>
                <input
                  id="product-slug"
                  type="text"
                  placeholder="e.g. unisex-oversized-raglan"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Row 2: Category & Colour */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "18px" }}>
              <div>
                <label htmlFor="product-category" style={labelStyle}>Category *</label>
                <select
                  id="product-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  style={inputStyle}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="product-colour" style={labelStyle}>Colour</label>
                <input
                  id="product-colour"
                  type="text"
                  placeholder="e.g. Olive Green off white"
                  value={colour}
                  onChange={(e) => setColour(e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Row 3: Selling Price & Compare-at Price */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "18px" }}>
              <div>
                <label htmlFor="product-price" style={labelStyle}>Selling Price (₹) *</label>
                <input
                  id="product-price"
                  type="number"
                  step="0.01"
                  placeholder="799"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label htmlFor="product-sale-price" style={labelStyle}>Compare-at Price (₹)</label>
                <input
                  id="product-sale-price"
                  type="number"
                  step="0.01"
                  placeholder="1299"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Row 4: Qikink Product ID & Design SKU */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "18px" }}>
              <div>
                <label htmlFor="qikink-product-id" style={labelStyle}>Qikink Product ID *</label>
                <input
                  id="qikink-product-id"
                  type="text"
                  placeholder="e.g. 64623108"
                  value={qikinkProductId}
                  onChange={(e) => setQikinkProductId(e.target.value)}
                  style={inputStyle}
                />
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "5px" }}>
                  Enter the numeric Product ID shown in Qikink → Products → My Products.
                </div>
              </div>

              <div>
                <label htmlFor="design-sku" style={labelStyle}>Design SKU</label>
                <input
                  id="design-sku"
                  type="text"
                  placeholder="e.g. p2"
                  value={designSku}
                  onChange={(e) => setDesignSku(e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Product Description Textarea */}
            <div>
              <label htmlFor="product-description" style={labelStyle}>Product Description</label>
              <textarea
                id="product-description"
                rows={4}
                placeholder="Detailed description of fit, fabric, and artwork..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0f172a",
                  fontSize: "14px",
                  boxSizing: "border-box",
                  fontFamily: "inherit",
                }}
              />
            </div>
          </div>
        </div>

        {/* Cloudinary Images Section */}
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
          <h3 style={{ margin: "0 0 8px 0", fontSize: "18px", fontWeight: 700, color: "#0f172a" }}>Product Images & Mockups</h3>
          <p style={{ color: "#64748b", fontSize: "13px", margin: "0 0 16px 0" }}>
            Upload real Cloudinary product images. Select a primary image to display on storefront product cards.
          </p>
          <ProductImageUploader images={images} onChange={setImages} />
        </div>

        {/* Variants & Qikink Product SKUs Table */}
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "#0f172a" }}>Variants & Qikink Product SKUs</h3>
              <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
                Each variant&apos;s <code style={{ color: "#2563eb", background: "#eff6ff", padding: "2px 6px", borderRadius: "4px" }}>qikinkSku</code> is the main identifier sent to Qikink for order fulfilment.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddVariant}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#0f172a",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              <Plus style={{ width: "16px", height: "16px" }} /> Add Variant Row
            </button>
          </div>

          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ width: "80px" }}>Size</th>
                  <th>Colour</th>
                  <th>YAS SKU</th>
                  <th>Qikink Store SKU (Required for Fulfilment)</th>
                  <th style={{ width: "100px" }}>Cost (₹)</th>
                  <th style={{ width: "120px" }}>Selling (₹)</th>
                  <th style={{ width: "80px", textAlign: "center" }}>Active</th>
                  <th style={{ width: "60px", textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((v, idx) => (
                  <tr key={idx}>
                    <td>
                      <input
                        type="text"
                        value={v.size}
                        onChange={(e) => handleVariantChange(idx, "size", e.target.value)}
                        style={{ padding: "6px 8px", width: "100%", borderRadius: "4px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={v.colour}
                        onChange={(e) => handleVariantChange(idx, "colour", e.target.value)}
                        style={{ padding: "6px 8px", width: "100%", borderRadius: "4px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={v.sku}
                        onChange={(e) => handleVariantChange(idx, "sku", e.target.value)}
                        style={{ padding: "6px 8px", width: "100%", borderRadius: "4px", border: "1px solid #cbd5e1", fontSize: "13px", boxSizing: "border-box" }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={v.qikinkSku}
                        onChange={(e) => handleVariantChange(idx, "qikinkSku", e.target.value)}
                        placeholder="e.g. UOsRgHs-OgOw-M"
                        style={{
                          padding: "6px 8px",
                          width: "100%",
                          borderRadius: "4px",
                          border: v.qikinkSku ? "1px solid #2563eb" : "1px solid #ef4444",
                          background: v.qikinkSku ? "#f0f7ff" : "#fef2f2",
                          fontWeight: 700,
                          fontSize: "13px",
                          boxSizing: "border-box",
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        value={v.costPrice}
                        onChange={(e) => handleVariantChange(idx, "costPrice", Number(e.target.value))}
                        style={{ padding: "6px 8px", width: "100%", borderRadius: "4px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        value={v.sellingPrice}
                        onChange={(e) => handleVariantChange(idx, "sellingPrice", Number(e.target.value))}
                        style={{ padding: "6px 8px", width: "100%", borderRadius: "4px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                      />
                    </td>
                    <td align="center">
                      <input
                        type="checkbox"
                        checked={v.active}
                        onChange={(e) => handleVariantChange(idx, "active", e.target.checked)}
                        style={{ width: "18px", height: "18px", cursor: "pointer" }}
                      />
                    </td>
                    <td align="center">
                      <button
                        type="button"
                        onClick={() => handleRemoveVariant(idx)}
                        style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer" }}
                        title="Remove Variant"
                      >
                        <Trash2 style={{ width: "16px", height: "16px" }} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Controls & Save Button */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "8px" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontSize: "14px", fontWeight: 600, color: "#0f172a" }}>
            <input
              type="checkbox"
              checked={status === "ACTIVE"}
              onChange={(e) => setStatus(e.target.checked ? "ACTIVE" : "DRAFT")}
              style={{ width: "18px", height: "18px", cursor: "pointer" }}
            />
            <span>Publish Product to Storefront Immediately (Status: {status})</span>
          </label>

          <div style={{ display: "flex", gap: "12px" }}>
            <Link href="/admin/products" className="button outline">
              Cancel
            </Link>
            <button type="submit" className="button dark" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="spinner" /> Saving & Mapping...
                </>
              ) : (
                <>
                  <Save className="icon-sm" /> Save & Map Product
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
