import { beforeEach, describe, expect, it, vi } from "vitest";

const { productFindMany, orderItemFindMany } = vi.hoisted(() => ({
  productFindMany: vi.fn(),
  orderItemFindMany: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    product: { findMany: productFindMany },
    orderItem: { findMany: orderItemFindMany },
  },
}));

import {
  getBestSellerProducts,
  getNewArrivalProducts,
  getStorefrontProducts,
  getStorefrontProductsByCategory,
  searchStorefrontProducts,
} from "@/lib/catalog";

function product(overrides: Record<string, unknown> = {}) {
  return {
    id: "raglan",
    title: "Unisex Oversized Raglan",
    slug: "unisex-oversized-raglan",
    sku: "YAS-RAGLAN",
    description: "Premium oversized streetwear",
    price: 799,
    salePrice: null,
    featured: true,
    newArrival: true,
    bestSeller: false,
    images: [{ url: "/raglan.webp", isPrimary: true, sortOrder: 0 }],
    category: { slug: "men" },
    variants: [{ id: "v1", size: "M", colour: "Black", sku: "YAS-RAGLAN-M", qikinkSku: "STORE-M", stock: 4, inStock: true }],
    ...overrides,
  };
}

describe("storefront catalogue discovery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    orderItemFindMany.mockResolvedValue([]);
  });

  it("requests active products only and preserves newest-first ordering", async () => {
    productFindMany.mockResolvedValue([]);
    await getStorefrontProducts();
    expect(productFindMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: "ACTIVE", demoContent: false, category: { isActive: true } },
      orderBy: { createdAt: "desc" },
    }));
  });

  it("does not fall back to another category when a category is empty", async () => {
    productFindMany.mockResolvedValue([product()]);
    await expect(getStorefrontProductsByCategory("women")).resolves.toEqual([]);
    await expect(getStorefrontProductsByCategory("men")).resolves.toHaveLength(1);
  });

  it("searches case-insensitively and returns no unrelated fallback", async () => {
    productFindMany.mockResolvedValue([product()]);
    await expect(searchStorefrontProducts("  UNISEX OVERSIZED  ")).resolves.toHaveLength(1);
    await expect(searchStorefrontProducts("store-m")).resolves.toHaveLength(1);
    await expect(searchStorefrontProducts("not-a-product")).resolves.toEqual([]);
    await expect(searchStorefrontProducts("   ")).resolves.toEqual([]);
  });

  it("returns flagged new arrivals in the database newest-first order", async () => {
    productFindMany.mockResolvedValue([
      product({ id: "new", newArrival: true }),
      product({ id: "old", newArrival: false }),
    ]);
    const products = await getNewArrivalProducts();
    expect(products.map(({ id }) => id)).toEqual(["new"]);
  });

  it("ranks best sellers by quantities from valid sales", async () => {
    productFindMany.mockResolvedValue([
      product({ id: "one" }),
      product({ id: "two", slug: "two", sku: "YAS-TWO" }),
    ]);
    orderItemFindMany.mockResolvedValue([
      { productId: "one", quantity: 1 },
      { productId: "two", quantity: 3 },
      { productId: "one", quantity: 1 },
    ]);
    const products = await getBestSellerProducts();
    expect(products.map(({ id }) => id)).toEqual(["two", "one"]);
    expect(orderItemFindMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ product: { status: "ACTIVE", demoContent: false } }),
    }));
  });
});
