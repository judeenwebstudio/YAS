import { db } from "@/lib/db";

export interface ProductPricing {
  regularPrice: number;
  salePrice: number | null;
  effectivePrice: number;
  hasDiscount: boolean;
  discountPercent: number;
  formattedRegularPrice: string;
  formattedEffectivePrice: string;
}

export function resolveProductPricing(
  regularPriceInput: number | string | { toString(): string } | null | undefined,
  salePriceInput?: number | string | { toString(): string } | null | undefined
): ProductPricing {
  const regularPrice = Math.max(0, Number(regularPriceInput?.toString() ?? 0));
  const rawSale = salePriceInput !== undefined && salePriceInput !== null && salePriceInput !== ""
    ? Number(salePriceInput.toString())
    : null;

  const hasDiscount = Boolean(
    rawSale !== null &&
    !isNaN(rawSale) &&
    rawSale > 0 &&
    rawSale < regularPrice
  );

  const salePrice = hasDiscount ? (rawSale as number) : null;
  const effectivePrice = salePrice ?? regularPrice;
  const discountPercent = hasDiscount
    ? Math.round(((regularPrice - salePrice!) / regularPrice) * 100)
    : 0;

  return {
    regularPrice,
    salePrice,
    effectivePrice,
    hasDiscount,
    discountPercent,
    formattedRegularPrice: inr(regularPrice),
    formattedEffectivePrice: inr(effectivePrice),
  };
}

export type DemoProduct = {
  id: string;
  title: string;
  slug: string;
  sku: string;
  price: number;
  salePrice?: number;
  effectivePrice: number;
  hasDiscount: boolean;
  discountPercent: number;
  category: "men" | "women" | "oversized" | string;
  description: string;
  featured?: boolean;
  newArrival?: boolean;
  bestSeller?: boolean;
  image: string;
  images?: string[];
  colours: string[];
  variants?: Array<{
    id: string;
    size: string;
    colour: string;
    sku: string;
    qikinkSku?: string | null;
    stock: number;
    inStock?: boolean;
  }>;
};

export async function getStorefrontProducts(): Promise<DemoProduct[]> {
  try {
    const dbProducts = await db.product.findMany({
      where: { status: "ACTIVE", demoContent: false, category: { isActive: true } },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        category: true,
        variants: true,
      },
      orderBy: { createdAt: "desc" },
    });

    if (dbProducts.length === 0) return [];

    return dbProducts.map((p) => {
      const primaryImg =
        p.images.find((img) => img.isPrimary)?.url ||
        p.images[0]?.url ||
        "/products/product-1.svg";

      const allImgs =
        p.images.length > 0 ? p.images.map((img) => img.url) : [primaryImg];

      const pricing = resolveProductPricing(p.price, p.salePrice);

      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        sku: p.sku,
        price: pricing.regularPrice,
        salePrice: pricing.salePrice ?? undefined,
        effectivePrice: pricing.effectivePrice,
        hasDiscount: pricing.hasDiscount,
        discountPercent: pricing.discountPercent,
        category: p.category?.slug || "uncategorized",
        description: p.description,
        featured: p.featured,
        newArrival: p.newArrival,
        bestSeller: p.bestSeller,
        image: primaryImg,
        images: allImgs,
        colours: ["Black", "Charcoal"],
        variants: p.variants.map((variant) => ({
          id: variant.id,
          size: variant.size,
          colour: variant.colour,
          sku: variant.sku,
          qikinkSku: variant.qikinkSku,
          stock: variant.stock,
          inStock: variant.inStock,
        })),
      };
    });
  } catch {
    return [];
  }
}

export async function getStorefrontProductBySlug(slug: string): Promise<DemoProduct | null> {
  try {
    const p = await db.product.findFirst({
      where: { slug, status: "ACTIVE", category: { isActive: true } },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        category: true,
        variants: true,
      },
    });

    if (!p) return null;

    const primaryImg =
      p.images.find((img) => img.isPrimary)?.url ||
      p.images[0]?.url ||
      "/products/product-1.svg";

    const allImgs =
      p.images.length > 0 ? p.images.map((img) => img.url) : [primaryImg];

    const pricing = resolveProductPricing(p.price, p.salePrice);

    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      sku: p.sku,
      price: pricing.regularPrice,
      salePrice: pricing.salePrice ?? undefined,
      effectivePrice: pricing.effectivePrice,
      hasDiscount: pricing.hasDiscount,
      discountPercent: pricing.discountPercent,
      category: p.category?.slug || "uncategorized",
      description: p.description,
      featured: p.featured,
      newArrival: p.newArrival,
      bestSeller: p.bestSeller,
      image: primaryImg,
      images: allImgs,
      colours: ["Black", "Charcoal"],
      variants: p.variants.map((variant) => ({
        id: variant.id,
        size: variant.size,
        colour: variant.colour,
        sku: variant.sku,
        qikinkSku: variant.qikinkSku,
        stock: variant.stock,
        inStock: variant.inStock,
      })),
    };
  } catch {
    return null;
  }
}

export async function getStorefrontProductsByCategory(category: string): Promise<DemoProduct[]> {
  const normalizedCategory = category.trim().toLowerCase();
  if (!normalizedCategory) return [];
  return (await getStorefrontProducts()).filter(
    (product) => product.category.toLowerCase() === normalizedCategory,
  );
}

export async function searchStorefrontProducts(query: string): Promise<DemoProduct[]> {
  const normalizedQuery = query.trim().toLocaleLowerCase("en-IN");
  if (!normalizedQuery) return [];

  return (await getStorefrontProducts()).filter((product) => [
    product.title,
    product.category,
    product.sku,
    product.description,
    ...(product.variants?.flatMap((variant) => [variant.sku, variant.qikinkSku || ""]) || []),
  ].some((value) => value.toLocaleLowerCase("en-IN").includes(normalizedQuery)));
}

export async function getNewArrivalProducts(): Promise<DemoProduct[]> {
  return (await getStorefrontProducts()).filter((product) => product.newArrival);
}

export async function getBestSellerProducts(): Promise<DemoProduct[]> {
  const products = await getStorefrontProducts();
  if (products.length === 0) return [];

  try {
    const validItems = await db.orderItem.findMany({
      where: {
        product: { status: "ACTIVE", demoContent: false },
        order: {
          status: { in: ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] },
          OR: [
            { paymentStatus: "PAID" },
            { paymentMethod: "COD", codStatus: "APPROVED" },
          ],
        },
      },
      select: { productId: true, quantity: true },
    });
    const soldQuantity = validItems.reduce((totals, item) => {
      totals.set(item.productId, (totals.get(item.productId) || 0) + item.quantity);
      return totals;
    }, new Map<string, number>());
    const ranked = products
      .filter((product) => (soldQuantity.get(product.id) || 0) > 0)
      .sort((a, b) => (soldQuantity.get(b.id) || 0) - (soldQuantity.get(a.id) || 0));
    if (ranked.length > 0) return ranked;
  } catch {
    // Use the existing editorial flag if verified sales cannot be read.
  }

  return products.filter((product) => product.bestSeller);
}

function hasRealProductImage(product: DemoProduct) {
  const image = product.image.trim();
  return Boolean(image) && image !== "/products/product-1.svg";
}

export async function getHomepageEssentialProducts(): Promise<DemoProduct[]> {
  const products = (await getStorefrontProducts()).filter(hasRealProductImage);
  const curated = products.filter((product) => product.bestSeller || product.featured);
  return (curated.length > 0 ? curated : products).slice(0, 4);
}

export const inr = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
