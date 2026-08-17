import { describe, expect, it, vi } from "vitest";

const getProduct = vi.hoisted(() => vi.fn());
vi.mock("@/lib/catalog", () => ({ getStorefrontProductBySlug: getProduct, getStorefrontProducts: vi.fn(), inr: vi.fn() }));
vi.mock("@/components/product-grid", () => ({ ProductGrid: () => null }));
vi.mock("@/components/product-actions", () => ({ ProductActions: () => null }));
vi.mock("@/components/product-gallery", () => ({ ProductGallery: () => null }));

import { generateMetadata } from "@/app/product/[slug]/page";

describe("product metadata", () => {
  it("uses the active product title, description, image and canonical route", async () => {
    getProduct.mockResolvedValue({ title: "Unisex Oversized Raglan", slug: "unisex-oversized-raglan", description: "Premium raglan streetwear.", image: "https://res.cloudinary.com/yas/raglan.webp" });
    const metadata = await generateMetadata({ params: Promise.resolve({ slug: "unisex-oversized-raglan" }) });
    expect(metadata.title).toBe("Unisex Oversized Raglan");
    expect(metadata.description).toBe("Premium raglan streetwear.");
    expect(metadata.alternates).toEqual({ canonical: "/product/unisex-oversized-raglan" });
    expect(metadata.openGraph?.images).toEqual([{ url: "https://res.cloudinary.com/yas/raglan.webp", alt: "Unisex Oversized Raglan" }]);
  });
});
