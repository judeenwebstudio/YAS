"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart } from "lucide-react";
import { DemoProduct, inr } from "@/lib/catalog";

export function ProductGrid({ products, emptyMessage = "No products found." }: { products: DemoProduct[]; emptyMessage?: string }) {
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  useEffect(() => {
    fetch("/api/auth/customer/session").then((r) => r.json()).then((data) => {
      if (Array.isArray(data.wishlistProductIds)) setWishlist(Object.fromEntries(data.wishlistProductIds.map((id: string) => [id, true])));
    }).catch(() => {});
  }, []);

  const toggleWishlist = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const removing = Boolean(wishlist[id]);
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
    const body = new FormData(); body.set("productId", id); body.set("action", removing ? "remove" : "add");
    const response = await fetch("/api/account/wishlist", { method: "POST", body });
    if (response.status === 401) { window.location.href = "/login?next=/account/wishlist"; return; }
    if (!response.ok) setWishlist((prev) => ({ ...prev, [id]: removing }));
  };

  if (products.length === 0) {
    return (
      <div className="catalog-empty" role="status">
        <h2>No products found</h2>
        <p>{emptyMessage}</p>
        <Link className="button dark" href="/shop">Explore all products</Link>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {products.map((p) => {
        const isWishlisted = !!wishlist[p.id];
        const currentPrice = p.salePrice ?? p.price;
        const discountPercent = p.salePrice
          ? Math.round(((p.price - p.salePrice) / p.price) * 100)
          : 0;

        const displayImage = failedImages[p.id] || !p.image
          ? "/products/product-1.svg"
          : p.image;

        return (
          <article className="product-card" key={p.id}>
            <div className="product-image-wrap">
              <Link href={`/product/${p.slug}`} className="product-image">
                <Image
                  src={displayImage}
                  alt={`${p.title} — YAS streetwear`}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  onError={() => {
                    setFailedImages((prev) => ({ ...prev, [p.id]: true }));
                  }}
                />
              </Link>

              {p.newArrival ? (
                <span className="product-badge badge-new">NEW</span>
              ) : (
                <span className="product-badge badge-brand">YAS</span>
              )}

              <button
                type="button"
                className={`product-card-wishlist ${isWishlisted ? "active" : ""}`}
                aria-label={
                  isWishlisted
                    ? `Remove ${p.title} from wishlist`
                    : `Add ${p.title} to wishlist`
                }
                onClick={(e) => toggleWishlist(p.id, e)}
              >
                <Heart
                  className="heart-icon"
                  fill={isWishlisted ? "#e53935" : "none"}
                  stroke={isWishlisted ? "#e53935" : "currentColor"}
                />
              </button>
            </div>

            <Link href={`/product/${p.slug}`} className="product-card-info">
              <h3 className="product-card-title">{p.title}</h3>

              <div className="product-card-meta">
                <span className="product-card-colours">
                  <span className="colour-dots" aria-hidden="true">
                    <span className="dot dot-black" />
                    {p.colours.length > 1 && <span className="dot dot-light" />}
                  </span>
                  {p.colours.length} {p.colours.length === 1 ? "colour" : "colours"}
                </span>
              </div>

              <div className="product-card-price">
                <strong className="current-price">{inr(currentPrice)}</strong>
                {p.salePrice && (
                  <>
                    <del className="original-price">{inr(p.price)}</del>
                    <span className="discount-badge">{discountPercent}% OFF</span>
                  </>
                )}
              </div>
            </Link>
          </article>
        );
      })}
    </div>
  );
}
