"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Zap, Heart } from "lucide-react";
import { inr, resolveProductPricing } from "@/lib/catalog";

interface Variant {
  id: string;
  size: string;
  colour: string;
  sku: string;
  qikinkSku?: string | null;
  stock: number;
  inStock?: boolean;
}

export function ProductActions({
  productId,
  title,
  price,
  salePrice,
  variants,
}: {
  productId: string;
  title: string;
  price: number;
  salePrice?: number | null;
  variants: Variant[];
}) {
  const router = useRouter();
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [selectionError, setSelectionError] = useState("");

  const pricing = resolveProductPricing(price, salePrice);

  const buyNow = () => {
    if (!selectedVariant || selectedVariant.stock < quantity) {
      setSelectionError("Select an available size and colour before continuing.");
      return;
    }
    const query = new URLSearchParams({
      productId,
      variantId: selectedVariant.id,
      sku: selectedVariant.sku,
      size: selectedVariant.size,
      colour: selectedVariant.colour,
      quantity: String(quantity),
    });
    router.push(`/checkout?${query.toString()}`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: "12px" }}>
        <span style={{ fontSize: "24px", fontWeight: 700 }}>
          {pricing.formattedEffectivePrice}
        </span>
        {pricing.hasDiscount && (
          <del style={{ color: "#94a3b8", fontSize: "16px" }}>{pricing.formattedRegularPrice}</del>
        )}
      </div>

      {variants.length > 0 && (
        <div>
          <label style={{ fontSize: "14px", fontWeight: 600, display: "block", marginBottom: "8px" }}>
            Select Size &amp; Colour
          </label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {variants.map((v) => {
              const isSelected = selectedVariant?.id === v.id;
              const isAvailable = (v.inStock ?? true) && v.stock > 0;

              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={!isAvailable}
                  onClick={() => { setSelectedVariant(v); setQuantity(1); setSelectionError(""); }}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    border: isSelected ? "2px solid #000000" : "1px solid #cbd5e1",
                    background: isSelected ? "#000000" : "#ffffff",
                    color: isSelected ? "#ffffff" : isAvailable ? "#0f172a" : "#94a3b8",
                    cursor: isAvailable ? "pointer" : "not-allowed",
                    opacity: isAvailable ? 1 : 0.5,
                  }}
                >
                  {v.size} {v.colour ? `(${v.colour})` : ""}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <span style={{ fontSize: "14px", fontWeight: 600, display: "block", marginBottom: "8px" }}>Quantity</span>
        <div className="quantity-selector" aria-label="Quantity selector">
          <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus /></button>
          <output aria-live="polite">{quantity}</output>
          <button type="button" aria-label="Increase quantity" disabled={!selectedVariant || quantity >= Math.min(10, selectedVariant.stock)} onClick={() => setQuantity((value) => Math.min(10, selectedVariant?.stock ?? 1, value + 1))}><Plus /></button>
        </div>
      </div>

      {selectionError && <p role="alert" className="checkout-error">{selectionError}</p>}

      <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
        <button
          type="button"
          className="button dark"
          style={{ flex: 1, padding: "14px" }}
          onClick={buyNow}
        >
          <Zap style={{ width: "18px", height: "18px", marginRight: "8px" }} /> Buy Now
        </button>
        <button
          type="button"
          className="button outline"
          style={{ padding: "14px" }}
        >
          <Heart style={{ width: "18px", height: "18px" }} />
        </button>
      </div>
    </div>
  );
}
